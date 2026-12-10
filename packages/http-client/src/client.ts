import {
  DEFAULT_TIMEOUT_MS,
  HTTP_ERROR_KIND,
  HTTP_METHOD,
  IDEMPOTENT_METHODS,
  RETRYABLE_STATUS,
  type HttpMethod,
} from './constants';
import { HttpError, isHttpError, toHttpError } from './errors';
import type {
  HttpClient,
  HttpClientConfig,
  HttpResponse,
  RequestContext,
  RequestOptions,
  RequestOptionsWithBody,
  RetryPolicy,
} from './types';
import { buildUrl } from './url';

interface RequestOrigin {
  method: HttpMethod;
  url: string;
}

/**
 * Crea un cliente HTTP configurado para un servicio.
 *
 * No depende de ningún framework: usa `fetch` nativo y devuelve promesas.
 * React, Vue o Angular lo consumen mediante adaptadores finos, así que esta
 * lógica se escribe y se prueba una sola vez.
 *
 * @example
 * const api = createHttpClient({
 *   baseUrl: 'https://api.bank.test/v1',
 *   headers: { 'X-Channel': 'web' },
 * });
 * const { data } = await api.get<Account[]>('/accounts');
 */
export function createHttpClient(config: HttpClientConfig): HttpClient {
  // El `fetch` global se busca en cada petición y no al crear el cliente.
  // Así se respetan los polyfills, las herramientas de monitoreo o los mocks
  // que lo reemplacen después. Llamarlo como `globalThis.fetch(...)` evita
  // además el error "Illegal invocation" de algunos navegadores.
  const fetchImpl: typeof fetch = config.fetch ?? ((input, init) => globalThis.fetch(input, init));

  /**
   * Punto central de manejo de errores. Notifica a `onError` y relanza.
   * Las cancelaciones se omiten porque son intencionales, no fallas, y
   * solo meterían ruido en la telemetría.
   *
   * Si `onError` lanza (por ejemplo, la herramienta de telemetría está caída),
   * su excepción no reemplaza al `HttpError`: quien llamó sigue recibiendo el
   * error real de la petición. La falla del reporte se entrega a
   * `reportError` cuando el entorno lo ofrece (navegadores), para que siga
   * siendo visible en consola sin romper el flujo.
   */
  function fail(error: HttpError): never {
    if (error.kind !== HTTP_ERROR_KIND.ABORTED) {
      try {
        config.onError?.(error);
      } catch (reporterError) {
        globalThis.reportError?.(reporterError);
      }
    }
    throw error;
  }

  async function send<TData>(
    origin: RequestOrigin,
    options: RequestOptionsWithBody,
  ): Promise<HttpResponse<TData>> {
    const headers = mergeHeaders(config.headers, options.headers);
    let context: RequestContext = {
      ...origin,
      headers,
      body: serializeBody(options.body, headers),
    };

    for (const intercept of config.interceptors?.request ?? []) {
      context = await intercept(context);
    }

    const timeoutMs = options.timeoutMs ?? config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    let response = await transport(
      () =>
        fetchImpl(context.url, {
          method: context.method,
          headers: context.headers,
          body: context.body ?? null,
          signal: withTimeout(options.signal, timeoutMs),
        }),
      origin,
      options.signal,
    );

    for (const intercept of config.interceptors?.response ?? []) {
      response = await intercept(response, context);
    }

    const text = await transport(() => readText(response), origin, options.signal);
    const data = parseBody(text, response, origin);

    if (!response.ok) {
      throw new HttpError({
        kind: HTTP_ERROR_KIND.HTTP,
        message: `Request failed with status ${response.status}`,
        status: response.status,
        body: data,
        ...origin,
      });
    }

    return { data: data as TData, status: response.status, headers: response.headers };
  }

  /**
   * Ejecuta la petición con reintentos. Solo reintenta métodos idempotentes y
   * fallas temporales (red, timeout, 5xx de gateway, 429). Una cancelación
   * del usuario corta el ciclo de inmediato.
   */
  async function request<TData>(
    method: HttpMethod,
    path: string,
    options: RequestOptionsWithBody = {},
  ): Promise<HttpResponse<TData>> {
    const origin: RequestOrigin = {
      method,
      url: buildUrl(config.baseUrl, path, options.params, options.query),
    };
    const retry = IDEMPOTENT_METHODS.has(method) ? (options.retry ?? config.retry) : undefined;
    const maxAttempts = 1 + (retry?.attempts ?? 0);

    for (let attempt = 1; ; attempt++) {
      try {
        return await send<TData>(origin, options);
      } catch (error) {
        // Lo que no es `HttpError` no vino de la red: es un error de
        // programación del consumidor (un interceptor que lanza, un body que
        // no se puede serializar). Se deja pasar tal cual: reintentarlo no lo
        // arregla y reportarlo como falla del servicio confundiría la telemetría.
        if (!isHttpError(error)) throw error;
        const httpError = error;
        if (!retry || attempt >= maxAttempts || !isRetryable(httpError)) {
          fail(httpError);
        }
        await wait(backoffDelay(retry, attempt), options.signal).catch((abortError: unknown) =>
          fail(classifyError(abortError, origin, options.signal)),
        );
      }
    }
  }

  return {
    get: (path, options) => request(HTTP_METHOD.GET, path, options),
    post: (path, body, options) => request(HTTP_METHOD.POST, path, { ...options, body }),
    put: (path, body, options) => request(HTTP_METHOD.PUT, path, { ...options, body }),
    delete: (path, options) => request(HTTP_METHOD.DELETE, path, options),
    request,
    extend: (overrides) => createHttpClient(mergeConfig(config, overrides)),
  };
}

/**
 * Combina dos grupos de encabezados; ante la misma clave gana `extra`.
 *
 * Se hace con `Headers` y no con spread de objetos porque los nombres HTTP
 * no distinguen mayúsculas. Con `{ ...a, ...b }`, `Authorization` y
 * `authorization` quedarían como dos claves y `fetch` enviaría ambos valores
 * unidos por coma (por ejemplo `Bearer viejo, Bearer nuevo`).
 */
function combineHeaders(
  base: RequestOptions['headers'],
  extra: RequestOptions['headers'],
): Headers {
  const headers = new Headers(base);
  new Headers(extra).forEach((value, key) => {
    headers.set(key, value);
  });
  return headers;
}

/** Encabezados finales de una petición: globales + propios + `Accept` por defecto. */
function mergeHeaders(base: RequestOptions['headers'], extra: RequestOptions['headers']): Headers {
  const headers = combineHeaders(base, extra);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  return headers;
}

/**
 * Convierte el cuerpo a algo que `fetch` entienda. Los objetos se envían
 * como JSON; FormData, Blob, strings y similares pasan tal cual para no
 * romper subidas de archivos.
 */
function serializeBody(body: unknown, headers: Headers): BodyInit | undefined {
  if (body === undefined) return undefined;
  if (isNativeBody(body)) return body;
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return JSON.stringify(body);
}

function isNativeBody(body: unknown): body is BodyInit {
  return (
    typeof body === 'string' ||
    body instanceof FormData ||
    body instanceof Blob ||
    body instanceof URLSearchParams ||
    body instanceof ArrayBuffer ||
    ArrayBuffer.isView(body)
  );
}

/**
 * Ejecuta un paso de entrada/salida (el `fetch` o la lectura del cuerpo) y
 * traduce su falla a `HttpError`: red, timeout o cancelación. Solo estos
 * pasos se clasifican así; un error en el código del consumidor no es una
 * falla del servicio y no debe parecerlo.
 */
async function transport<T>(
  step: () => Promise<T>,
  origin: RequestOrigin,
  signal: AbortSignal | undefined,
): Promise<T> {
  try {
    return await step();
  } catch (cause) {
    throw classifyError(cause, origin, signal);
  }
}

/** Une la señal del consumidor con un timeout; la que dispare primero aborta. */
function withTimeout(signal: AbortSignal | undefined, timeoutMs: number): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

async function readText(response: Response): Promise<string> {
  return response.status === 204 ? '' : response.text();
}

/**
 * Interpreta el cuerpo según el `Content-Type`. Un JSON inválido en una
 * respuesta exitosa es un error (`parse`). En una respuesta de error se
 * conserva el texto crudo, porque igual sirve para diagnosticar.
 */
function parseBody(text: string, response: Response, origin: RequestOrigin): unknown {
  if (!text) return undefined;
  const isJson = response.headers.get('Content-Type')?.includes('json') ?? false;
  if (!isJson) return text;
  try {
    return JSON.parse(text);
  } catch (cause) {
    if (!response.ok) return text;
    throw new HttpError({
      kind: HTTP_ERROR_KIND.PARSE,
      message: 'The response body is not valid JSON',
      status: response.status,
      body: text,
      cause,
      ...origin,
    });
  }
}

/**
 * Si quien llamó canceló la petición, el error es `aborted` sin importar
 * el motivo. `abort(reason)` acepta cualquier valor y `fetch` rechaza con
 * ese mismo valor, así que mirar solo el nombre del error lo confundiría
 * con una falla de red y se reportaría a `onError` por error.
 */
function classifyError(
  error: unknown,
  origin: RequestOrigin,
  signal: AbortSignal | undefined,
): HttpError {
  if (signal?.aborted && !isHttpError(error)) {
    return new HttpError({
      kind: HTTP_ERROR_KIND.ABORTED,
      message: 'The request was aborted',
      cause: error,
      ...origin,
    });
  }
  return toHttpError(error, origin);
}

function isRetryable(error: HttpError): boolean {
  if (error.kind === HTTP_ERROR_KIND.NETWORK || error.kind === HTTP_ERROR_KIND.TIMEOUT) {
    return true;
  }
  return error.kind === HTTP_ERROR_KIND.HTTP && RETRYABLE_STATUS.has(error.status ?? 0);
}

/** Backoff exponencial: delay, 2×delay, 4×delay... */
function backoffDelay(retry: RetryPolicy, attempt: number): number {
  return retry.delayMs * 2 ** (attempt - 1);
}

/** Espera `ms` milisegundos; si la señal se aborta, rechaza enseguida. */
function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

/**
 * Hereda la configuración y aplica los cambios. Los encabezados se combinan
 * y los interceptores se acumulan, así un cliente derivado no pierde, por
 * ejemplo, el interceptor de autenticación del padre.
 */
function mergeConfig(
  base: HttpClientConfig,
  overrides: Partial<HttpClientConfig>,
): HttpClientConfig {
  return {
    ...base,
    ...overrides,
    headers: Object.fromEntries(combineHeaders(base.headers, overrides.headers)),
    interceptors: {
      request: [...(base.interceptors?.request ?? []), ...(overrides.interceptors?.request ?? [])],
      response: [
        ...(base.interceptors?.response ?? []),
        ...(overrides.interceptors?.response ?? []),
      ],
    },
  };
}

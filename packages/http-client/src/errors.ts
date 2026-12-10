import { HTTP_ERROR_KIND, type HttpErrorKind, type HttpMethod } from './constants';

export interface HttpErrorDetails {
  kind: HttpErrorKind;
  message: string;
  status?: number;
  body?: unknown;
  method?: HttpMethod;
  url?: string;
  cause?: unknown;
}

/**
 * Único tipo de error con el que falla una petición.
 *
 * `fetch` falla de formas muy distintas: rechaza con `TypeError` si no hay
 * red, con `DOMException` si se aborta y no rechaza nada ante un 500. Aquí
 * cada caso se normaliza en una sola clase con un `kind`, para que los
 * consumidores tengan un solo `catch` y un solo `switch`.
 *
 * La excepción son los errores de programación del consumidor: un parámetro
 * de ruta faltante, un interceptor que lanza o un cuerpo que no se puede
 * serializar. Salen tal cual (no como `HttpError`), no se reintentan y no
 * pasan por `onError`, porque no describen al servicio.
 */
export class HttpError extends Error {
  override readonly name = 'HttpError';
  readonly kind: HttpErrorKind;
  readonly status: number | undefined;
  readonly body: unknown;
  readonly method: HttpMethod | undefined;
  readonly url: string | undefined;

  constructor(details: HttpErrorDetails) {
    super(details.message, { cause: details.cause });
    this.kind = details.kind;
    this.status = details.status;
    this.body = details.body;
    this.method = details.method;
    this.url = details.url;
  }
}

/**
 * Type guard para usar en los `catch`, donde el error llega como `unknown`.
 * Revisa `instanceof` y también la forma del objeto, por si conviven dos
 * copias del paquete en el mismo bundle.
 */
export function isHttpError(value: unknown): value is HttpError {
  if (value instanceof HttpError) return true;
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { name?: unknown }).name === 'HttpError' &&
    'kind' in value
  );
}

interface ErrorOrigin {
  method?: HttpMethod;
  url?: string;
}

/**
 * Traduce cualquier excepción a un `HttpError`.
 *
 * Los errores de abort se distinguen por su `name`: `TimeoutError` lo emite
 * `AbortSignal.timeout()` y `AbortError` una cancelación manual. Un
 * `TypeError` lanzado por `fetch` significa que la petición no llegó al servidor.
 */
export function toHttpError(error: unknown, origin: ErrorOrigin = {}): HttpError {
  if (isHttpError(error)) return error;

  const name = error instanceof Error || error instanceof DOMException ? error.name : undefined;

  if (name === 'TimeoutError') {
    return new HttpError({
      kind: HTTP_ERROR_KIND.TIMEOUT,
      message: 'The request timed out',
      cause: error,
      ...origin,
    });
  }

  if (name === 'AbortError') {
    return new HttpError({
      kind: HTTP_ERROR_KIND.ABORTED,
      message: 'The request was aborted',
      cause: error,
      ...origin,
    });
  }

  return new HttpError({
    kind: HTTP_ERROR_KIND.NETWORK,
    message: error instanceof Error ? error.message : 'Network request failed',
    cause: error,
    ...origin,
  });
}

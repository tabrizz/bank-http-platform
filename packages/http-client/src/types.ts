import type { HttpMethod } from './constants';
import type { HttpError } from './errors';

/** Encabezados como objeto plano; es lo más cómodo de escribir en la configuración. */
export type HeadersRecord = Record<string, string>;

/** Valores aceptados en el query string. `null` y `undefined` se omiten. */
export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryValue>;

/** Valores para reemplazar segmentos `:nombre` de la ruta. */
export type PathParams = Record<string, string | number>;

/** Política de reintentos. Solo aplica a métodos idempotentes. */
export interface RetryPolicy {
  /** Reintentos adicionales después del primer intento. */
  attempts: number;
  /** Espera base en milisegundos; se duplica en cada reintento. */
  delayMs: number;
}

/** Opciones que se pueden pasar en cada llamada. */
export interface RequestOptions {
  headers?: HeadersRecord;
  query?: QueryParams;
  params?: PathParams;
  signal?: AbortSignal;
  timeoutMs?: number;
  retry?: RetryPolicy;
}

/** Opciones de una llamada que además envía un cuerpo (POST y PUT). */
export interface RequestOptionsWithBody extends RequestOptions {
  body?: unknown;
}

/** Información de la petición que reciben los interceptores. */
export interface RequestContext {
  method: HttpMethod;
  url: string;
  headers: Headers;
  body: BodyInit | undefined;
}

/**
 * Permite modificar la petición antes de enviarla; por ejemplo,
 * para agregar un token de autenticación o un id de correlación.
 */
export type RequestInterceptor = (
  context: RequestContext,
) => RequestContext | Promise<RequestContext>;

/** Permite inspeccionar o transformar la respuesta cruda antes de procesarla. */
export type ResponseInterceptor = (
  response: Response,
  context: RequestContext,
) => Response | Promise<Response>;

export interface Interceptors {
  request?: RequestInterceptor[];
  response?: ResponseInterceptor[];
}

/** Configuración de una instancia del cliente. */
export interface HttpClientConfig {
  /** URL base del servicio, por ejemplo `https://api.bank.test/v1`. */
  baseUrl: string;
  /** Encabezados que se envían en todas las peticiones. */
  headers?: HeadersRecord;
  timeoutMs?: number;
  retry?: RetryPolicy;
  interceptors?: Interceptors;
  /**
   * Punto único de manejo de errores. Se llama una vez por cada error,
   * ideal para telemetría o para cerrar la sesión ante un 401.
   */
  onError?: (error: HttpError) => void;
  /** Implementación de `fetch` a usar. Útil en tests o en SSR. */
  fetch?: typeof fetch;
}

/** Respuesta tipada que devuelve el cliente. */
export interface HttpResponse<TData> {
  data: TData;
  status: number;
  headers: Headers;
}

/** API pública del cliente. */
export interface HttpClient {
  get<TData>(path: string, options?: RequestOptions): Promise<HttpResponse<TData>>;
  post<TData, TBody = unknown>(
    path: string,
    body?: TBody,
    options?: RequestOptions,
  ): Promise<HttpResponse<TData>>;
  put<TData, TBody = unknown>(
    path: string,
    body?: TBody,
    options?: RequestOptions,
  ): Promise<HttpResponse<TData>>;
  delete<TData = undefined>(path: string, options?: RequestOptions): Promise<HttpResponse<TData>>;
  request<TData>(
    method: HttpMethod,
    path: string,
    options?: RequestOptionsWithBody,
  ): Promise<HttpResponse<TData>>;
  /** Crea un cliente nuevo que hereda esta configuración y la sobrescribe parcialmente. */
  extend(overrides: Partial<HttpClientConfig>): HttpClient;
}

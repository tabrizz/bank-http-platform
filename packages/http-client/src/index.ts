// API pública del paquete. Lo que no se exporta acá es un detalle interno
// y puede cambiar sin que sea un cambio de versión mayor.
export { createHttpClient } from './client';
export { HttpError, isHttpError, toHttpError } from './errors';
export {
  DEFAULT_TIMEOUT_MS,
  HTTP_ERROR_KIND,
  HTTP_METHOD,
  type HttpErrorKind,
  type HttpMethod,
} from './constants';
export type { HttpErrorDetails } from './errors';
export type {
  HeadersRecord,
  HttpClient,
  HttpClientConfig,
  HttpResponse,
  Interceptors,
  PathParams,
  QueryParams,
  QueryValue,
  RequestContext,
  RequestInterceptor,
  RequestOptions,
  RequestOptionsWithBody,
  ResponseInterceptor,
  RetryPolicy,
} from './types';

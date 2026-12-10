// API pública del paquete. Lo que no se exporta acá es un detalle interno
// y puede cambiar sin que sea un cambio de versión mayor.
export { createHttpClient } from './client';
export { createRequestStore } from './request-store';
export { HttpError, isHttpError, toHttpError } from './errors';
export {
  DEFAULT_TIMEOUT_MS,
  HTTP_ERROR_KIND,
  HTTP_METHOD,
  REQUEST_STATUS,
  type HttpErrorKind,
  type HttpMethod,
  type RequestStatus,
} from './constants';
export type { HttpErrorDetails } from './errors';
export type {
  RequestExecutor,
  RequestState,
  RequestStore,
  RequestStoreOptions,
} from './request-store';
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

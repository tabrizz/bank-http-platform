// Cada constante es un objeto `as const` y su tipo se deriva de él.
// Así el valor existe en tiempo de ejecución (sirve para comparar y para el
// autocompletado) y el tipo nunca se desincroniza de la lista real.

/** Métodos HTTP que soporta el cliente. */
export const HTTP_METHOD = {
  GET: 'GET',
  POST: 'POST',
  PUT: 'PUT',
  DELETE: 'DELETE',
} as const;

export type HttpMethod = (typeof HTTP_METHOD)[keyof typeof HTTP_METHOD];

/**
 * Categorías de error. La UI decide qué mostrar según la categoría,
 * sin tener que inspeccionar excepciones nativas de `fetch`.
 */
export const HTTP_ERROR_KIND = {
  /** El servidor respondió con un status fuera del rango 2xx. */
  HTTP: 'http',
  /** No hubo respuesta: sin conexión, DNS, CORS bloqueado, etc. */
  NETWORK: 'network',
  /** Se superó el tiempo máximo configurado. */
  TIMEOUT: 'timeout',
  /** La petición se canceló a propósito (por el usuario o por una petición más nueva). */
  ABORTED: 'aborted',
  /** Hubo respuesta 2xx, pero el cuerpo no se pudo interpretar. */
  PARSE: 'parse',
} as const;

export type HttpErrorKind = (typeof HTTP_ERROR_KIND)[keyof typeof HTTP_ERROR_KIND];

/** Estados por los que pasa una petición gestionada por un `RequestStore`. */
export const REQUEST_STATUS = {
  IDLE: 'idle',
  LOADING: 'loading',
  SUCCESS: 'success',
  ERROR: 'error',
} as const;

export type RequestStatus = (typeof REQUEST_STATUS)[keyof typeof REQUEST_STATUS];

/** Tiempo máximo por defecto antes de abortar una petición. */
export const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * Métodos que se pueden reintentar sin riesgo. Repetir un GET, PUT o DELETE
 * deja el servidor en el mismo estado; repetir un POST podría, por ejemplo,
 * registrar dos veces el mismo movimiento.
 */
export const IDEMPOTENT_METHODS: ReadonlySet<HttpMethod> = new Set([
  HTTP_METHOD.GET,
  HTTP_METHOD.PUT,
  HTTP_METHOD.DELETE,
]);

/** Status que indican un fallo temporal del servidor y justifican reintentar. */
export const RETRYABLE_STATUS: ReadonlySet<number> = new Set([408, 429, 502, 503, 504]);

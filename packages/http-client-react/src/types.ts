import type { HttpError, RequestState, RequestStatus } from '@fe-platform/http-client';

/**
 * Estado de una petición más banderas derivadas. Las banderas evitan que
 * cada componente compare `status` contra strings por su cuenta.
 */
export interface RequestFlags<TData> {
  status: RequestStatus;
  data: TData | undefined;
  error: HttpError | undefined;
  isIdle: boolean;
  isLoading: boolean;
  isSuccess: boolean;
  isError: boolean;
}

export interface QueryOptions<TData> {
  /** Con `false` la consulta no se ejecuta sola; sirve para esperar un dato previo. Por defecto `true`. */
  enabled?: boolean;
  /** Dato inicial; la consulta arranca en `success` con este valor. */
  initialData?: TData;
}

export interface QueryResult<TData> extends RequestFlags<TData> {
  /** Vuelve a ejecutar la consulta con los argumentos actuales. Nunca rechaza. */
  refetch: () => Promise<RequestState<TData>>;
  /** Cancela la petición en curso, si existe. */
  abort: () => void;
}

export interface MutationResult<TData, TVariables> extends RequestFlags<TData> {
  /** Ejecuta la mutación. Nunca rechaza: el error queda en el estado que devuelve. */
  mutate: (variables: TVariables) => Promise<RequestState<TData>>;
  /** Cancela la petición en curso y vuelve a `idle`. */
  reset: () => void;
  /** Cancela la petición en curso, si existe. */
  abort: () => void;
}

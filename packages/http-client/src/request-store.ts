import { HTTP_ERROR_KIND, REQUEST_STATUS, type RequestStatus } from './constants';
import { toHttpError, type HttpError } from './errors';

/** Foto del estado de una petición en un momento dado. */
export interface RequestState<TData> {
  status: RequestStatus;
  data: TData | undefined;
  error: HttpError | undefined;
}

/**
 * Función que ejecuta la petición real. Recibe la señal de cancelación
 * como primer argumento para que el store pueda abortar peticiones viejas.
 */
export type RequestExecutor<TData, TArgs extends unknown[]> = (
  signal: AbortSignal,
  ...args: TArgs
) => Promise<TData>;

export interface RequestStoreOptions<TData> {
  /** Dato inicial, por ejemplo uno que llegó desde el servidor. */
  initialData?: TData;
}

/**
 * Contenedor observable del ciclo de vida de una petición.
 *
 * Sigue el contrato `subscribe` / `getState` que esperan tanto
 * `useSyncExternalStore` en React como un `shallowRef` en Vue. Por eso los
 * adaptadores solo tienen que conectar este store a la reactividad de cada
 * framework, sin repetir lógica.
 */
export interface RequestStore<TData, TArgs extends unknown[] = []> {
  /** Devuelve el estado actual. La referencia solo cambia cuando cambia el estado. */
  getState(): RequestState<TData>;
  /** Registra un listener y devuelve la función para desuscribirlo. */
  subscribe(listener: () => void): () => void;
  /**
   * Lanza la petición. Nunca rechaza: el resultado, éxito o error, queda en
   * el estado que devuelve. Así la UI no tiene que envolver cada llamada en
   * try/catch ni quedan promesas rechazadas sin manejar.
   */
  execute(...args: TArgs): Promise<RequestState<TData>>;
  /** Cancela la petición en curso, si existe. */
  abort(): void;
  /** Cancela y vuelve al estado inicial. */
  reset(): void;
}

/**
 * Crea un store que gestiona los estados `idle → loading → success | error`.
 *
 * Decisiones importantes:
 * - **Gana la última petición.** Si se llama a `execute` antes de que
 *   termine la anterior, esa se aborta y su resultado se descarta. Evita la
 *   condición de carrera clásica de una búsqueda que responde desordenada.
 * - **Se conserva el dato previo mientras recarga.** La UI puede mostrar
 *   la lista anterior con un indicador, en vez de vaciar la pantalla.
 *   Excepción: si el último resultado fue un error, el dato anterior ya no
 *   se considera vigente y la nueva carga arranca sin él (ver `execute`).
 * - **Cancelar no es un error.** Una petición abortada no pasa a `error`.
 */
export function createRequestStore<TData, TArgs extends unknown[] = []>(
  executor: RequestExecutor<TData, TArgs>,
  options: RequestStoreOptions<TData> = {},
): RequestStore<TData, TArgs> {
  const initialState: RequestState<TData> = {
    status: options.initialData === undefined ? REQUEST_STATUS.IDLE : REQUEST_STATUS.SUCCESS,
    data: options.initialData,
    error: undefined,
  };

  let state = initialState;
  let controller: AbortController | undefined;
  const listeners = new Set<() => void>();

  function setState(next: RequestState<TData>): void {
    state = next;
    for (const listener of listeners) listener();
  }

  function cancelInFlight(): void {
    controller?.abort();
    controller = undefined;
  }

  /**
   * Cancelación pública. Si había una carga en curso, el estado vuelve a
   * lo último que se conocía; si no, se quedaría en `loading` para siempre.
   */
  function abort(): void {
    if (!controller) return;
    cancelInFlight();
    setState({
      status: state.data === undefined ? REQUEST_STATUS.IDLE : REQUEST_STATUS.SUCCESS,
      data: state.data,
      error: undefined,
    });
  }

  async function execute(...args: TArgs): Promise<RequestState<TData>> {
    cancelInFlight();
    const current = new AbortController();
    controller = current;
    // Después de un error, el dato previo quedó desactualizado: la UI ya le
    // mostró a la persona que la consulta falló. Si se arrastrara a `loading`,
    // un "Reintentar" haría reaparecer por un instante una lista vieja antes del
    // nuevo resultado. Por eso solo se conserva si lo último fue un éxito.
    const previousData = state.status === REQUEST_STATUS.ERROR ? undefined : state.data;
    setState({ status: REQUEST_STATUS.LOADING, data: previousData, error: undefined });

    try {
      const data = await executor(current.signal, ...args);
      if (controller === current) {
        setState({ status: REQUEST_STATUS.SUCCESS, data, error: undefined });
      }
    } catch (cause) {
      const error = toHttpError(cause);
      const isStale = controller !== current || error.kind === HTTP_ERROR_KIND.ABORTED;
      if (!isStale) {
        setState({ status: REQUEST_STATUS.ERROR, data: state.data, error });
      }
    } finally {
      if (controller === current) controller = undefined;
    }

    return state;
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    execute,
    abort,
    reset() {
      cancelInFlight();
      setState(initialState);
    },
  };
}

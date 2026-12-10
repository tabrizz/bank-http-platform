import { createRequestStore, type RequestState } from '@fe-platform/http-client';
import { computed, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { useRequestStore, type RequestStateRefs } from './use-request-store';

/** Opciones de `useQuery`. */
export interface QueryOptions<TData> {
  /** Mientras sea `false` no se ejecuta nada. Admite valor, ref o getter. */
  enabled?: MaybeRefOrGetter<boolean>;
  /** Dato inicial; con él la consulta arranca en `success`. */
  initialData?: TData;
}

/** Resultado de `useQuery`. */
export interface QueryResult<TData> extends RequestStateRefs<TData> {
  /** Vuelve a ejecutar con los argumentos actuales. Nunca rechaza. */
  refetch: () => Promise<RequestState<TData>>;
  /** Cancela la petición en curso. */
  abort: () => void;
}

/**
 * Ejecuta una consulta al montar y cada vez que cambian sus argumentos.
 *
 * `args` y `enabled` aceptan un valor fijo, un ref o un getter, así quien
 * lo usa no tiene que envolver nada para que sea reactivo.
 *
 * Para detectar cambios en `args` se compara su versión serializada con
 * `JSON.stringify`. Un arreglo nuevo con el mismo contenido no dispara otra
 * petición, que es lo que se espera de una consulta. La contraparte es que
 * los argumentos deben ser serializables (strings, números, objetos planos).
 *
 * @example
 * const accountId = ref('ACC-1');
 * const { data, isLoading } = useQuery(
 *   (signal, id: string) => client.get<Account>(`/accounts/${id}`, { signal }).then((r) => r.data),
 *   () => [accountId.value],
 * );
 */
export function useQuery<TData, TArgs extends unknown[] = []>(
  fetcher: (signal: AbortSignal, ...args: TArgs) => Promise<TData>,
  args?: MaybeRefOrGetter<TArgs>,
  options: QueryOptions<TData> = {},
): QueryResult<TData> {
  const store = createRequestStore<TData, TArgs>(
    fetcher,
    options.initialData === undefined ? {} : { initialData: options.initialData },
  );
  const state = useRequestStore(store);

  // Sin `args`, la consulta no recibe argumentos: `TArgs` es `[]` por defecto.
  const resolveArgs = (): TArgs =>
    args === undefined ? ([] as unknown[] as TArgs) : toValue(args);
  const argsKey = computed(() => JSON.stringify(resolveArgs()));
  const enabled = computed(() => toValue(options.enabled ?? true));

  // El watch se detiene solo cuando se cierra el scope del componente.
  watch(
    [argsKey, enabled],
    ([, isEnabled]) => {
      // Si la consulta se deshabilita a mitad de camino, se cancela lo que
      // estaba en curso. Así se comporta igual que el adaptador de React,
      // donde el cleanup del efecto hace lo mismo.
      if (isEnabled) void store.execute(...resolveArgs());
      else store.abort();
    },
    { immediate: true },
  );

  return {
    ...state,
    // Una llamada explícita se respeta aunque `enabled` sea `false`.
    refetch: () => store.execute(...resolveArgs()),
    abort: () => {
      store.abort();
    },
  };
}

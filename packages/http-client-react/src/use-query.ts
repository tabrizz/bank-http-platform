import type { RequestExecutor } from '@fe-platform/http-client';
import { useEffect, useRef, useState } from 'react';
import { createLatestExecutorStore } from './latest-executor-store';
import type { QueryOptions, QueryResult } from './types';
import { useRequestStore } from './use-request-store';

/**
 * Ejecuta una lectura al montar el componente y cada vez que cambian `args`.
 *
 * El hook no decide nada sobre carga ni errores: crea un `RequestStore` del
 * núcleo por instancia y lo conecta a React. Por eso "gana la última
 * petición", "se conserva el dato mientras recarga" y "abortar no es error"
 * se comportan igual que en Vue o en JavaScript sin framework.
 *
 * `args` se compara por su `JSON.stringify`. Así un array nuevo con los
 * mismos valores en cada render no dispara otra petición. La contracara es
 * que los argumentos deben ser serializables (strings, números, objetos
 * planos); una función o un `Date` dentro de `args` no se comparan bien.
 *
 * @param fetcher Función que hace la petición. Recibe la señal de cancelación
 * y luego los `args`. Puede ser un closure nuevo en cada render: siempre se
 * usa el más reciente.
 * @param args Argumentos de la consulta; un cambio en ellos vuelve a ejecutarla.
 * @param options `enabled` para posponer la ejecución e `initialData` para arrancar con un dato.
 */
export function useQuery<TData, TArgs extends unknown[] = []>(
  fetcher: RequestExecutor<TData, TArgs>,
  args: TArgs,
  options: QueryOptions<TData> = {},
): QueryResult<TData> {
  const enabled = options.enabled !== false;
  const argsKey = JSON.stringify(args);

  // Un store por instancia del componente. Se crea una sola vez y después
  // solo se le actualiza el fetcher, para no perder su estado en cada render.
  const [{ store, setExecutor }] = useState(() =>
    createLatestExecutorStore(
      fetcher,
      options.initialData === undefined ? {} : { initialData: options.initialData },
    ),
  );

  // `refetch` y el efecto de abajo leen los args desde acá, así no hace falta
  // poner el array en las dependencias (cambia de identidad en cada render).
  const argsRef = useRef(args);
  useEffect(() => {
    setExecutor(fetcher);
    argsRef.current = args;
  });

  useEffect(() => {
    if (!enabled) return;
    void store.execute(...argsRef.current);
    // Se cancela si cambian los args, si se deshabilita o al desmontar. En
    // StrictMode el primer montaje también pasa por acá, y el store descarta
    // esa respuesta. Un `refetch` manual con `enabled: false` no pasa por este
    // efecto; a ese lo cancela `useRequestStore` al desmontar.
    return () => store.abort();
  }, [store, argsKey, enabled]);

  const state = useRequestStore(store);

  return {
    ...state,
    refetch: () => store.execute(...argsRef.current),
    abort: store.abort,
  };
}

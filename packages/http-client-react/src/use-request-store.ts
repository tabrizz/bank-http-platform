import { REQUEST_STATUS, type RequestStore } from '@fe-platform/http-client';
import { useSyncExternalStore } from 'react';
import type { RequestFlags } from './types';

/**
 * Suscribe el componente a un `RequestStore` del núcleo y devuelve su estado
 * con las banderas derivadas.
 *
 * Es el único punto del adaptador que toca la reactividad de React. Toda la
 * lógica de carga, errores y carreras vive en el store; acá solo se conecta
 * `subscribe` / `getState` con `useSyncExternalStore`, que además evita el
 * "tearing" en el renderizado concurrente. El mismo `getState` sirve como
 * snapshot de servidor porque el store no depende del navegador.
 */
export function useRequestStore<TData, TArgs extends unknown[]>(
  store: RequestStore<TData, TArgs>,
): RequestFlags<TData> {
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);

  return {
    status: state.status,
    data: state.data,
    error: state.error,
    isIdle: state.status === REQUEST_STATUS.IDLE,
    isLoading: state.status === REQUEST_STATUS.LOADING,
    isSuccess: state.status === REQUEST_STATUS.SUCCESS,
    isError: state.status === REQUEST_STATUS.ERROR,
  };
}

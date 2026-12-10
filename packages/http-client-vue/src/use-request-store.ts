import {
  REQUEST_STATUS,
  type HttpError,
  type RequestState,
  type RequestStatus,
  type RequestStore,
} from '@fe-platform/http-client';
import { computed, getCurrentScope, onScopeDispose, shallowRef, type ComputedRef } from 'vue';

/** Estado de una petición expuesto como refs de solo lectura. */
export interface RequestStateRefs<TData> {
  status: ComputedRef<RequestStatus>;
  data: ComputedRef<TData | undefined>;
  error: ComputedRef<HttpError | undefined>;
  isIdle: ComputedRef<boolean>;
  isLoading: ComputedRef<boolean>;
  isSuccess: ComputedRef<boolean>;
  isError: ComputedRef<boolean>;
}

/**
 * Conecta un `RequestStore` del core con la reactividad de Vue.
 *
 * Es el único puente entre ambos mundos y no agrega lógica propia: los
 * estados, la cancelación y la regla de "gana la última petición" ya viven
 * en el store. Aquí solo se copia cada estado nuevo a un `shallowRef`.
 *
 * Se usa `shallowRef` y no `ref` porque el store entrega un objeto nuevo en
 * cada cambio y los datos del servidor se reemplazan completos. Hacerlos
 * profundamente reactivos solo costaría rendimiento (Vue envolvería cada
 * elemento de una lista en un proxy) sin aportar nada.
 *
 * Al cerrarse el effect scope (por ejemplo, al desmontar el componente) se
 * cancela la desuscripción y la petición en curso, para no gastar red ni
 * escribir en un componente que ya no existe.
 */
export function useRequestStore<TData, TArgs extends unknown[]>(
  store: RequestStore<TData, TArgs>,
): RequestStateRefs<TData> {
  const state = shallowRef<RequestState<TData>>(store.getState());
  const unsubscribe = store.subscribe(() => {
    state.value = store.getState();
  });

  // Fuera de un scope no hay ciclo de vida que observar; quien llame se
  // encarga de cancelar. Así el composable también sirve en un store de
  // Pinia o en un test sin componente.
  if (getCurrentScope()) {
    onScopeDispose(() => {
      unsubscribe();
      store.abort();
    });
  }

  const status = computed(() => state.value.status);

  return {
    status,
    data: computed(() => state.value.data),
    error: computed(() => state.value.error),
    isIdle: computed(() => status.value === REQUEST_STATUS.IDLE),
    isLoading: computed(() => status.value === REQUEST_STATUS.LOADING),
    isSuccess: computed(() => status.value === REQUEST_STATUS.SUCCESS),
    isError: computed(() => status.value === REQUEST_STATUS.ERROR),
  };
}

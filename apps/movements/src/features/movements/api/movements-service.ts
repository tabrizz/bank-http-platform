import type { HttpClient } from '@fe-platform/http-client';
import { useHttpClient } from '@fe-platform/http-client-vue';
import type { AccountOption, Movement, NewMovement } from '../types';

/**
 * Operaciones remotas de la feature. Todas reciben el `AbortSignal` primero
 * porque es la firma que esperan `useQuery` y `useMutation`: así se pasan
 * directo, sin envolverlas en otra función.
 */
export interface MovementsService {
  listAccounts(signal: AbortSignal): Promise<AccountOption[]>;
  listMovements(signal: AbortSignal, accountId?: string): Promise<Movement[]>;
  getMovement(signal: AbortSignal, movementId: string): Promise<Movement>;
  createMovement(signal: AbortSignal, input: NewMovement): Promise<Movement>;
}

/**
 * Arma el servicio sobre un cliente HTTP. Los componentes nunca escriben
 * rutas ni encabezados; si cambia un endpoint, se cambia solo acá.
 */
export function createMovementsService(client: HttpClient): MovementsService {
  return {
    listAccounts: (signal) =>
      client.get<AccountOption[]>('/accounts', { signal }).then((response) => response.data),
    listMovements: (signal, accountId) =>
      client
        .get<Movement[]>('/movements', { signal, query: { accountId } })
        .then((response) => response.data),
    getMovement: (signal, movementId) =>
      client
        .get<Movement>('/movements/:movementId', { signal, params: { movementId } })
        .then((response) => response.data),
    createMovement: (signal, input) =>
      client
        .post<Movement, NewMovement>('/movements', input, { signal })
        .then((response) => response.data),
  };
}

/** Versión para componentes: toma el cliente que instaló el plugin. */
export function useMovementsService(): MovementsService {
  return createMovementsService(useHttpClient());
}

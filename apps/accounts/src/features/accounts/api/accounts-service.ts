import type { HttpClient } from '@fe-platform/http-client';
import { useHttpClient } from '@fe-platform/http-client-react';
import type { Account } from '../types';

/**
 * Operaciones de la API de cuentas que usa esta feature.
 *
 * Reciben la señal primero para encajar directo como `fetcher` de
 * `useQuery`, que la pasa en esa posición. Así el hook puede cancelar
 * la petición al desmontar o cuando cambia la cuenta seleccionada.
 */
export interface AccountsService {
  listAccounts(signal: AbortSignal): Promise<Account[]>;
  getAccount(signal: AbortSignal, accountId: string): Promise<Account>;
}

/**
 * Crea el servicio sobre un cliente ya configurado. No conoce la URL base
 * ni los encabezados: eso lo decide la raíz de composición de la app.
 */
export function createAccountsService(client: HttpClient): AccountsService {
  return {
    async listAccounts(signal) {
      const response = await client.get<Account[]>('/accounts', { signal });
      return response.data;
    },
    async getAccount(signal, accountId) {
      const response = await client.get<Account>('/accounts/:accountId', {
        params: { accountId },
        signal,
      });
      return response.data;
    },
  };
}

/** Devuelve el servicio de cuentas conectado al cliente del `HttpClientProvider`. */
export function useAccountsService(): AccountsService {
  return createAccountsService(useHttpClient());
}

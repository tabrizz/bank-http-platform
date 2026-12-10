// Única puerta de entrada a la feature; el resto de la app no importa sus archivos internos.
export { AccountsContainer } from './containers/AccountsContainer';
export { createAccountsService, type AccountsService } from './api/accounts-service';
export type { Account } from './types';

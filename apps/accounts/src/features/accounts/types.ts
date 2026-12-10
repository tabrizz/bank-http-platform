// Tipos de dominio de la feature. Se declaran acá, no se importan del mock:
// un equipo consumidor real solo conoce el contrato publicado por el backend.

export const ACCOUNT_TYPE = {
  SAVINGS: 'savings',
  CHECKING: 'checking',
} as const;

export type AccountType = (typeof ACCOUNT_TYPE)[keyof typeof ACCOUNT_TYPE];

export const CURRENCY = {
  PEN: 'PEN',
  USD: 'USD',
} as const;

export type Currency = (typeof CURRENCY)[keyof typeof CURRENCY];

/** Cuenta tal como la devuelve `GET /accounts` y `GET /accounts/:id`. */
export interface Account {
  id: string;
  number: string;
  alias: string;
  type: AccountType;
  currency: Currency;
  balance: number;
  holder: string;
  /** Fecha de apertura en formato ISO 8601. */
  openedAt: string;
}

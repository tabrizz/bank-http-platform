// Contrato de la API simulada. Representa lo que devolvería el backend real;
// cada consumidor declara sus propios tipos de dominio, como haría un
// equipo independiente frente a un servicio de otro equipo.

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

export const MOVEMENT_TYPE = {
  CREDIT: 'credit',
  DEBIT: 'debit',
} as const;

export type MovementType = (typeof MOVEMENT_TYPE)[keyof typeof MOVEMENT_TYPE];

export interface Account {
  id: string;
  number: string;
  alias: string;
  type: AccountType;
  currency: Currency;
  balance: number;
  holder: string;
  openedAt: string;
}

export interface Movement {
  id: string;
  accountId: string;
  type: MovementType;
  amount: number;
  currency: Currency;
  description: string;
  date: string;
}

/** Cuerpo esperado al registrar un movimiento. */
export interface CreateMovementInput {
  accountId: string;
  type: MovementType;
  amount: number;
  description: string;
}

/** Forma de los errores que devuelve la API, al estilo de un backend real. */
export interface ApiErrorBody {
  code: string;
  message: string;
  fields?: Record<string, string>;
}

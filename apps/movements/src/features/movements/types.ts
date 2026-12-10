// Tipos de dominio de esta feature. Se declaran acá y no se importan del
// mock: un equipo consumidor real no depende del código del backend, solo
// de su contrato. Si la API cambia, este archivo es el único punto a ajustar.

export const MOVEMENT_TYPE = {
  CREDIT: 'credit',
  DEBIT: 'debit',
} as const;

export type MovementType = (typeof MOVEMENT_TYPE)[keyof typeof MOVEMENT_TYPE];

/** Movimiento tal como lo devuelve `GET /movements`. */
export interface Movement {
  id: string;
  accountId: string;
  type: MovementType;
  amount: number;
  currency: string;
  description: string;
  date: string;
}

/** Datos de cuenta que esta feature necesita: el filtro y el selector del formulario. */
export interface AccountOption {
  id: string;
  alias: string;
  number: string;
  currency: string;
  balance: number;
}

/** Cuerpo de `POST /movements`. */
export interface NewMovement {
  accountId: string;
  type: MovementType;
  amount: number;
  description: string;
}

/** Mensajes de error indexados por nombre de campo. */
export type FieldErrors = Partial<Record<keyof NewMovement, string>>;

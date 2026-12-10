import { ACCOUNTS, MOVEMENTS } from './fixtures';
import {
  MOVEMENT_TYPE,
  type Account,
  type ApiErrorBody,
  type CreateMovementInput,
  type Movement,
} from './types';

const MAX_DESCRIPTION_LENGTH = 80;

export type CreateMovementResult =
  { ok: true; movement: Movement } | { ok: false; status: 404 | 422; error: ApiErrorBody };

export interface MockDb {
  listAccounts(): Account[];
  findAccount(id: string): Account | undefined;
  /** Devuelve los movimientos del más reciente al más antiguo. */
  listMovements(accountId?: string): Movement[];
  findMovement(id: string): Movement | undefined;
  createMovement(input: unknown): CreateMovementResult;
  /** Vuelve a los datos iniciales. Los tests lo llaman entre casos. */
  reset(): void;
}

/**
 * Base de datos en memoria. Se copian los fixtures para que registrar un
 * movimiento no altere los datos originales y `reset()` funcione.
 */
export function createMockDb(): MockDb {
  let accounts: Account[] = [];
  let movements: Movement[] = [];
  let sequence = 0;

  function reset(): void {
    accounts = ACCOUNTS.map((account) => ({ ...account }));
    movements = MOVEMENTS.map((movement) => ({ ...movement }));
    sequence = movements.length;
  }

  function createMovement(input: unknown): CreateMovementResult {
    const fields = validateMovement(input);
    if (fields) {
      return {
        ok: false,
        status: 422,
        error: { code: 'VALIDATION_ERROR', message: 'Revisa los datos del movimiento.', fields },
      };
    }

    const data = input as CreateMovementInput;
    const account = accounts.find((item) => item.id === data.accountId);
    if (!account) {
      return {
        ok: false,
        status: 404,
        error: { code: 'ACCOUNT_NOT_FOUND', message: 'La cuenta no existe.' },
      };
    }

    if (data.type === MOVEMENT_TYPE.DEBIT && data.amount > account.balance) {
      return {
        ok: false,
        status: 422,
        error: {
          code: 'INSUFFICIENT_FUNDS',
          message: 'El saldo de la cuenta no alcanza para este cargo.',
          fields: { amount: 'Saldo insuficiente.' },
        },
      };
    }

    sequence += 1;
    const movement: Movement = {
      id: `MOV-${String(sequence).padStart(3, '0')}`,
      accountId: account.id,
      type: data.type,
      amount: roundMoney(data.amount),
      currency: account.currency,
      description: data.description.trim(),
      date: new Date().toISOString(),
    };
    movements.push(movement);
    const sign = data.type === MOVEMENT_TYPE.CREDIT ? 1 : -1;
    account.balance = roundMoney(account.balance + sign * movement.amount);
    return { ok: true, movement };
  }

  reset();

  return {
    listAccounts: () => accounts.map((account) => ({ ...account })),
    findAccount: (id) => {
      const account = accounts.find((item) => item.id === id);
      return account && { ...account };
    },
    listMovements: (accountId) =>
      movements
        .filter((movement) => !accountId || movement.accountId === accountId)
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((movement) => ({ ...movement })),
    findMovement: (id) => {
      const movement = movements.find((item) => item.id === id);
      return movement && { ...movement };
    },
    createMovement,
    reset,
  };
}

/**
 * Valida el cuerpo como lo haría el backend. Devuelve un mensaje por campo
 * para que el formulario pueda marcar exactamente qué corregir.
 */
function validateMovement(input: unknown): Record<string, string> | undefined {
  const value = (typeof input === 'object' && input !== null ? input : {}) as Record<
    string,
    unknown
  >;
  const fields: Record<string, string> = {};

  if (typeof value['accountId'] !== 'string' || !value['accountId']) {
    fields['accountId'] = 'Selecciona una cuenta.';
  }
  if (value['type'] !== MOVEMENT_TYPE.CREDIT && value['type'] !== MOVEMENT_TYPE.DEBIT) {
    fields['type'] = 'Elige abono o cargo.';
  }
  const amount = value['amount'];
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    fields['amount'] = 'El monto debe ser mayor a cero.';
  }
  const description = value['description'];
  if (typeof description !== 'string' || !description.trim()) {
    fields['description'] = 'Ingresa una descripción.';
  } else if (description.trim().length > MAX_DESCRIPTION_LENGTH) {
    fields['description'] = `Máximo ${MAX_DESCRIPTION_LENGTH} caracteres.`;
  }

  return Object.keys(fields).length > 0 ? fields : undefined;
}

/** Redondea a dos decimales para evitar arrastrar errores de coma flotante. */
function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

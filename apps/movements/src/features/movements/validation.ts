import { MOVEMENT_TYPE, type FieldErrors, type MovementType } from './types';

export const MAX_DESCRIPTION_LENGTH = 80;

/** Valores del formulario tal como los escribe la persona (el monto aún es texto). */
export interface MovementDraft {
  accountId: string;
  type: MovementType | '';
  amount: string;
  description: string;
}

/**
 * Replica las reglas del backend para dar respuesta inmediata, sin esperar
 * un viaje al servidor. No reemplaza la validación del servidor: él sigue
 * siendo la fuente de verdad (por ejemplo, para el saldo insuficiente).
 */
export function validateMovementDraft(draft: MovementDraft): FieldErrors {
  const errors: FieldErrors = {};
  if (!draft.accountId) errors.accountId = 'Selecciona una cuenta.';
  if (draft.type !== MOVEMENT_TYPE.CREDIT && draft.type !== MOVEMENT_TYPE.DEBIT) {
    errors.type = 'Elige abono o cargo.';
  }
  const amountError = validateAmount(draft.amount);
  if (amountError) errors.amount = amountError;
  const description = draft.description.trim();
  if (!description) errors.description = 'Ingresa una descripción.';
  else if (description.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `Máximo ${MAX_DESCRIPTION_LENGTH} caracteres.`;
  }
  return errors;
}

/** Dígitos con un punto decimal opcional. Sin signo, exponente ni separador de miles. */
const AMOUNT_PATTERN = /^\d+(?:\.\d+)?$/;
const MAX_DECIMALS = 2;

/**
 * Valida el monto escrito como texto y explica el problema concreto.
 *
 * `Number()` solo no alcanza: acepta `1e3` y descarta `12,50` (coma decimal,
 * habitual al escribir montos) con el mismo mensaje que un cero. Cada caso
 * tiene su texto para que la persona sepa qué corregir. Los montos de dinero
 * se limitan a dos decimales, igual que los muestra la app.
 */
function validateAmount(raw: string): string | undefined {
  const value = raw.trim();
  if (value === '') return 'Ingresa un monto.';
  if (value.includes(',')) return 'Usa punto para los decimales, por ejemplo 12.50.';
  if (!AMOUNT_PATTERN.test(value)) return 'Ingresa un monto válido, por ejemplo 150.00.';
  const decimals = value.split('.')[1] ?? '';
  if (decimals.length > MAX_DECIMALS) return 'Usa como máximo dos decimales.';
  if (Number(value) <= 0) return 'El monto debe ser mayor a cero.';
  return undefined;
}

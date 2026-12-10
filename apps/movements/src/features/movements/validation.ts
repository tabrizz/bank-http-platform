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
  const amount = Number(draft.amount);
  if (draft.amount.trim() === '' || !Number.isFinite(amount) || amount <= 0) {
    errors.amount = 'El monto debe ser mayor a cero.';
  }
  const description = draft.description.trim();
  if (!description) errors.description = 'Ingresa una descripción.';
  else if (description.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `Máximo ${MAX_DESCRIPTION_LENGTH} caracteres.`;
  }
  return errors;
}

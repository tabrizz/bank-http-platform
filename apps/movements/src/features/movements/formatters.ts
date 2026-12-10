import { MOVEMENT_TYPE, type MovementType } from './types';

const LOCALE = 'es-PE';

const TYPE_LABELS: Record<MovementType, string> = {
  [MOVEMENT_TYPE.CREDIT]: 'Abono',
  [MOVEMENT_TYPE.DEBIT]: 'Cargo',
};

/** Etiqueta visible del tipo de movimiento. */
export function formatMovementType(type: MovementType): string {
  return TYPE_LABELS[type];
}

/**
 * Monto con signo y moneda: `+S/ 3,500.00` para un abono y `-S/ 120.50`
 * para un cargo. El signo explícito ayuda a leer la lista sin depender
 * solo del color, que no todas las personas distinguen.
 */
export function formatSignedAmount(amount: number, currency: string, type: MovementType): string {
  const signed = type === MOVEMENT_TYPE.DEBIT ? -amount : amount;
  return new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency,
    signDisplay: 'always',
  }).format(signed);
}

/** Monto sin signo, para saldos. */
export function formatAmount(amount: number, currency: string): string {
  return new Intl.NumberFormat(LOCALE, { style: 'currency', currency }).format(amount);
}

/**
 * Fecha y hora legibles. La zona horaria es opcional para que las pruebas
 * den el mismo resultado en cualquier máquina; en la app se usa la local.
 */
export function formatDateTime(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat(LOCALE, {
    dateStyle: 'medium',
    timeStyle: 'short',
    ...(timeZone === undefined ? {} : { timeZone }),
  }).format(new Date(iso));
}

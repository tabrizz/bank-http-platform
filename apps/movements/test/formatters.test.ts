import { describe, expect, it } from 'vitest';
import {
  formatAmount,
  formatDateTime,
  formatMovementType,
  formatSignedAmount,
} from '../src/features/movements/formatters';
import { validateMovementDraft } from '../src/features/movements/validation';

// Intl separa símbolo y número con un espacio duro; se normaliza para comparar.
const normalize = (value: string) => value.replaceAll(/\s/g, ' ');

describe('formatters', () => {
  it('formats credits with a plus sign and debits with a minus sign', () => {
    expect(normalize(formatSignedAmount(3500, 'PEN', 'credit'))).toBe('+S/ 3,500.00');
    expect(normalize(formatSignedAmount(120.5, 'PEN', 'debit'))).toBe('-S/ 120.50');
  });

  it('formats a balance without sign', () => {
    expect(normalize(formatAmount(1200, 'PEN'))).toBe('S/ 1,200.00');
  });

  it('labels movement types in Spanish', () => {
    expect(formatMovementType('credit')).toBe('Abono');
    expect(formatMovementType('debit')).toBe('Cargo');
  });

  it('formats dates in the es-PE locale', () => {
    expect(normalize(formatDateTime('2026-12-05T18:45:00.000Z', 'UTC'))).toBe(
      '5 dic. 2026, 6:45 p. m.',
    );
  });
});

describe('validateMovementDraft', () => {
  const valid = {
    accountId: 'ACC-001',
    type: 'credit',
    amount: '10',
    description: 'Pago',
  } as const;

  it('accepts a valid draft', () => {
    expect(validateMovementDraft({ ...valid })).toEqual({});
  });

  it('mirrors the backend rules for every field', () => {
    expect(
      validateMovementDraft({ accountId: '', type: '', amount: '0', description: '   ' }),
    ).toEqual({
      accountId: 'Selecciona una cuenta.',
      type: 'Elige abono o cargo.',
      amount: 'El monto debe ser mayor a cero.',
      description: 'Ingresa una descripción.',
    });
  });

  it('rejects an empty amount and a description over 80 characters', () => {
    expect(validateMovementDraft({ ...valid, amount: '', description: 'x'.repeat(81) })).toEqual({
      amount: 'Ingresa un monto.',
      description: 'Máximo 80 caracteres.',
    });
  });

  it.each([
    ['12,50', 'Usa punto para los decimales, por ejemplo 12.50.'],
    ['abc', 'Ingresa un monto válido, por ejemplo 150.00.'],
    ['1e3', 'Ingresa un monto válido, por ejemplo 150.00.'],
    ['-5', 'Ingresa un monto válido, por ejemplo 150.00.'],
    ['1.239', 'Usa como máximo dos decimales.'],
    ['0.00', 'El monto debe ser mayor a cero.'],
  ])('explains why the amount %s is invalid', (amount, message) => {
    expect(validateMovementDraft({ ...valid, amount })).toEqual({ amount: message });
  });

  it.each(['150', '150.5', '150.50', ' 25.00 '])('accepts the amount %s', (amount) => {
    expect(validateMovementDraft({ ...valid, amount })).toEqual({});
  });
});

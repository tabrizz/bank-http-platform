import { describe, expect, it } from 'vitest';
import {
  formatAccountType,
  formatCurrency,
  formatDate,
  maskAccountNumber,
} from '../src/features/accounts/formatters';

describe('formatCurrency', () => {
  it('formats soles with the local symbol and thousands separator', () => {
    expect(formatCurrency(4850.75, 'PEN')).toMatch(/^S\/\s4,850\.75$/);
  });

  it('formats dollars with two decimals', () => {
    expect(formatCurrency(1200, 'USD')).toMatch(/^USD\s1,200\.00$/);
  });
});

describe('formatAccountType', () => {
  it('labels each account type in Spanish', () => {
    expect(formatAccountType('savings')).toBe('Cuenta de ahorros');
    expect(formatAccountType('checking')).toBe('Cuenta corriente');
  });
});

describe('maskAccountNumber', () => {
  it('keeps only the last four digits', () => {
    expect(maskAccountNumber('191-0000001-0-01')).toBe('•••• 1001');
  });

  it('does not pad numbers shorter than four digits', () => {
    expect(maskAccountNumber('12')).toBe('•••• 12');
  });
});

describe('formatDate', () => {
  it('formats an ISO date as a long Spanish date in UTC', () => {
    expect(formatDate('2021-03-15T00:00:00.000Z')).toBe('15 de marzo de 2021');
  });
});

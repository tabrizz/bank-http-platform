import type { Account, Movement } from './types';

// Datos ficticios. Ningún número de cuenta ni titular corresponde a una
// persona real; el PDF permite explícitamente usar datos simulados.

export const ACCOUNTS: readonly Account[] = [
  {
    id: 'ACC-001',
    number: '191-0000001-0-01',
    alias: 'Cuenta sueldo',
    type: 'savings',
    currency: 'PEN',
    balance: 4850.75,
    holder: 'Cliente Demo',
    openedAt: '2021-03-15T00:00:00.000Z',
  },
  {
    id: 'ACC-002',
    number: '191-0000002-1-02',
    alias: 'Ahorro dólares',
    type: 'savings',
    currency: 'USD',
    balance: 1200,
    holder: 'Cliente Demo',
    openedAt: '2022-07-01T00:00:00.000Z',
  },
  {
    id: 'ACC-003',
    number: '193-0000003-0-03',
    alias: 'Cuenta corriente negocio',
    type: 'checking',
    currency: 'PEN',
    balance: 15320.4,
    holder: 'Cliente Demo',
    openedAt: '2020-11-20T00:00:00.000Z',
  },
];

export const MOVEMENTS: readonly Movement[] = [
  {
    id: 'MOV-001',
    accountId: 'ACC-001',
    type: 'credit',
    amount: 3500,
    currency: 'PEN',
    description: 'Abono de sueldo',
    date: '2026-11-30T09:00:00.000Z',
  },
  {
    id: 'MOV-002',
    accountId: 'ACC-001',
    type: 'debit',
    amount: 120.5,
    currency: 'PEN',
    description: 'Pago de servicios - luz',
    date: '2026-12-02T15:20:00.000Z',
  },
  {
    id: 'MOV-003',
    accountId: 'ACC-001',
    type: 'debit',
    amount: 89.9,
    currency: 'PEN',
    description: 'Compra en supermercado',
    date: '2026-12-05T18:45:00.000Z',
  },
  {
    id: 'MOV-004',
    accountId: 'ACC-002',
    type: 'credit',
    amount: 200,
    currency: 'USD',
    description: 'Transferencia recibida',
    date: '2026-12-01T11:10:00.000Z',
  },
  {
    id: 'MOV-005',
    accountId: 'ACC-003',
    type: 'debit',
    amount: 2400,
    currency: 'PEN',
    description: 'Pago a proveedor',
    date: '2026-12-03T10:00:00.000Z',
  },
];

import { createHttpClient, HttpError } from '@fe-platform/http-client';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createMockDb, MOCK_SCENARIO, setScenario, type Account, type Movement } from '../src';
import { createMockServer } from '../src/node';

// El mock se prueba con el cliente real del core: además de validar los
// endpoints, confirma que el contrato encaja con lo que consumirán las apps.

const BASE_URL = 'http://localhost/api';
const db = createMockDb();
const server = createMockServer({ baseUrl: BASE_URL, db });
const api = createHttpClient({ baseUrl: BASE_URL });

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  db.reset();
  setScenario(MOCK_SCENARIO.NORMAL);
});
afterAll(() => server.close());

async function failure(promise: Promise<unknown>): Promise<HttpError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof HttpError) return error;
    throw error;
  }
  throw new Error('Expected the request to fail');
}

describe('accounts', () => {
  it('lists the seeded accounts', async () => {
    const { data } = await api.get<Account[]>('/accounts');

    expect(data.map((account) => account.id)).toEqual(['ACC-001', 'ACC-002', 'ACC-003']);
  });

  it('returns one account by id', async () => {
    const { data } = await api.get<Account>('/accounts/:id', { params: { id: 'ACC-002' } });

    expect(data).toMatchObject({ id: 'ACC-002', currency: 'USD' });
  });

  it('answers 404 with an error body for an unknown account', async () => {
    const error = await failure(api.get('/accounts/:id', { params: { id: 'NOPE' } }));

    expect(error).toMatchObject({ status: 404, body: { code: 'ACCOUNT_NOT_FOUND' } });
  });
});

describe('movements', () => {
  it('filters by account and sorts from newest to oldest', async () => {
    const { data } = await api.get<Movement[]>('/movements', { query: { accountId: 'ACC-001' } });

    expect(data.map((movement) => movement.id)).toEqual(['MOV-003', 'MOV-002', 'MOV-001']);
  });

  it('lists every movement when no account is given', async () => {
    const { data } = await api.get<Movement[]>('/movements');

    expect(data).toHaveLength(5);
  });

  it('returns one movement by id, or 404', async () => {
    const { data } = await api.get<Movement>('/movements/MOV-004');
    expect(data.accountId).toBe('ACC-002');

    const error = await failure(api.get('/movements/MOV-999'));
    expect(error).toMatchObject({ status: 404, body: { code: 'MOVEMENT_NOT_FOUND' } });
  });

  it('registers a movement, assigns id and currency, and updates the balance', async () => {
    const { status, data } = await api.post<Movement>('/movements', {
      accountId: 'ACC-001',
      type: 'debit',
      amount: 50.25,
      description: '  Pago de tarjeta  ',
    });

    expect(status).toBe(201);
    expect(data).toMatchObject({
      id: 'MOV-006',
      currency: 'PEN',
      amount: 50.25,
      description: 'Pago de tarjeta',
    });
    const { data: account } = await api.get<Account>('/accounts/ACC-001');
    expect(account.balance).toBe(4800.5);
    const { data: list } = await api.get<Movement[]>('/movements', {
      query: { accountId: 'ACC-001' },
    });
    expect(list[0]?.id).toBe('MOV-006');
  });

  it('rejects invalid input with 422 and a message per field', async () => {
    const error = await failure(
      api.post('/movements', { accountId: '', type: 'other', amount: 0, description: ' ' }),
    );

    expect(error.status).toBe(422);
    expect(error.body).toMatchObject({
      code: 'VALIDATION_ERROR',
      fields: {
        accountId: 'Selecciona una cuenta.',
        type: 'Elige abono o cargo.',
        amount: 'El monto debe ser mayor a cero.',
        description: 'Ingresa una descripción.',
      },
    });
  });

  it('rejects descriptions longer than 80 characters', async () => {
    const error = await failure(
      api.post('/movements', {
        accountId: 'ACC-001',
        type: 'credit',
        amount: 1,
        description: 'x'.repeat(81),
      }),
    );

    expect(error.body).toMatchObject({ fields: { description: 'Máximo 80 caracteres.' } });
  });

  it('rejects a debit larger than the balance', async () => {
    const error = await failure(
      api.post('/movements', {
        accountId: 'ACC-002',
        type: 'debit',
        amount: 5000,
        description: 'Retiro',
      }),
    );

    expect(error).toMatchObject({ status: 422, body: { code: 'INSUFFICIENT_FUNDS' } });
  });

  it('answers 404 when registering on an unknown account', async () => {
    const error = await failure(
      api.post('/movements', { accountId: 'NOPE', type: 'credit', amount: 1, description: 'x' }),
    );

    expect(error).toMatchObject({ status: 404, body: { code: 'ACCOUNT_NOT_FOUND' } });
  });

  it('reset() restores the seeded data', async () => {
    await api.post('/movements', {
      accountId: 'ACC-001',
      type: 'credit',
      amount: 1,
      description: 'Prueba',
    });

    db.reset();

    expect((await api.get<Movement[]>('/movements')).data).toHaveLength(5);
  });
});

describe('scenarios', () => {
  it('server-error makes every endpoint answer 500', async () => {
    setScenario(MOCK_SCENARIO.SERVER_ERROR);

    const error = await failure(api.get('/accounts'));

    expect(error).toMatchObject({ kind: 'http', status: 500, body: { code: 'INTERNAL_ERROR' } });
  });

  it('network-error makes requests fail before reaching a server', async () => {
    setScenario(MOCK_SCENARIO.NETWORK_ERROR);

    expect((await failure(api.get('/accounts'))).kind).toBe('network');
  });
});

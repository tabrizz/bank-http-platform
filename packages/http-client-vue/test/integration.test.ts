import { createHttpClient, HTTP_ERROR_KIND, REQUEST_STATUS } from '@fe-platform/http-client';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { ref } from 'vue';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createHttpClientPlugin, useHttpClient, useMutation, useQuery } from '../src';
import { withSetup } from './helpers';

// Integración de punta a punta: cliente real del core, `fetch` real y MSW
// interceptando a nivel de red. Valida que el adaptador y el core encajan
// sin mocks intermedios.

const BASE_URL = 'https://api.bank.test/v1';

interface Account {
  id: string;
  balance: number;
}

interface Movement {
  id: string;
  amount: number;
}

const ACCOUNTS: Record<string, Account> = {
  'ACC-1': { id: 'ACC-1', balance: 100 },
  'ACC-2': { id: 'ACC-2', balance: 250 },
};

const server = setupServer(
  http.get(`${BASE_URL}/accounts/:id`, ({ params }) => {
    const account = ACCOUNTS[String(params.id)];
    return account
      ? HttpResponse.json(account)
      : HttpResponse.json({ message: 'Account not found' }, { status: 404 });
  }),
  http.post(`${BASE_URL}/movements`, async ({ request }) => {
    const body = (await request.json()) as { amount: number };
    return HttpResponse.json({ id: 'MOV-1', amount: body.amount }, { status: 201 });
  }),
);

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// `fetch` real resuelve en varias vueltas del event loop; se espera la
// condición en vez de asumir un número fijo de microtareas.
async function until(condition: () => boolean): Promise<void> {
  await vi.waitFor(() => {
    if (!condition()) throw new Error('Condition not met yet');
  });
}

// El core toma `globalThis.fetch` al crear el cliente, así que el cliente
// se crea en cada test, cuando MSW ya reemplazó `fetch`.
function plugin() {
  return createHttpClientPlugin(createHttpClient({ baseUrl: BASE_URL }));
}

function useAccount(id: () => string) {
  const client = useHttpClient();
  return useQuery(
    async (signal: AbortSignal, accountId: string) =>
      (await client.get<Account>('/accounts/:id', { params: { id: accountId }, signal })).data,
    () => [id()] as [string],
  );
}

describe('composables with the real core client', () => {
  it('loads a resource and follows the reactive argument', async () => {
    const id = ref('ACC-1');
    const { result } = withSetup(() => useAccount(() => id.value), [plugin()]);

    await until(() => result.isSuccess.value);
    expect(result.data.value).toEqual(ACCOUNTS['ACC-1']);

    id.value = 'ACC-2';
    await until(() => result.data.value?.id === 'ACC-2');
    expect(result.data.value).toEqual(ACCOUNTS['ACC-2']);
  });

  it('surfaces a 404 as an HttpError of kind http', async () => {
    const { result } = withSetup(() => useAccount(() => 'ACC-404'), [plugin()]);

    await until(() => result.isError.value);

    expect(result.status.value).toBe(REQUEST_STATUS.ERROR);
    expect(result.error.value?.kind).toBe(HTTP_ERROR_KIND.HTTP);
    expect(result.error.value?.status).toBe(404);
  });

  it('posts a mutation through the injected client', async () => {
    const { result } = withSetup(() => {
      const client = useHttpClient();
      return useMutation(
        async (signal: AbortSignal, amount: number) =>
          (await client.post<Movement>('/movements', { amount }, { signal })).data,
      );
    }, [plugin()]);

    const state = await result.mutate(75);

    expect(state.status).toBe(REQUEST_STATUS.SUCCESS);
    expect(result.data.value).toEqual({ id: 'MOV-1', amount: 75 });
  });
});

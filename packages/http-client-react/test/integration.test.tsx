import { createHttpClient, HTTP_ERROR_KIND, type HttpClient } from '@fe-platform/http-client';
import { act, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { useState, type ReactElement } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { HttpClientProvider, useHttpClient, useMutation, useQuery } from '../src';

// Integración de punta a punta: núcleo real, `fetch` real y MSW
// interceptando la red. Valida que los hooks y el cliente encajen tal como
// lo usará una aplicación, sin dobles de prueba en el medio.

const BASE_URL = 'https://api.bank.test/v1';

interface Account {
  id: string;
  balance: number;
}

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function AccountDetail({ id }: { id: string }) {
  const client = useHttpClient();
  const account = useQuery(
    async (signal, accountId: string) =>
      (await client.get<Account>('/accounts/:id', { params: { id: accountId }, signal })).data,
    [id],
  );

  if (account.isLoading) return <p>Loading…</p>;
  if (account.isError) return <p role="alert">Error {account.error?.status}</p>;
  return <p>Balance {account.data?.balance}</p>;
}

function Deposit() {
  const client = useHttpClient();
  const [message, setMessage] = useState('');
  const deposit = useMutation(
    async (signal, amount: number) =>
      (await client.post<Account>('/accounts/1/deposits', { amount }, { signal })).data,
  );

  async function handleClick() {
    const state = await deposit.mutate(25);
    setMessage(state.data ? `New balance ${state.data.balance}` : 'failed');
  }

  return (
    <button type="button" onClick={() => void handleClick()}>
      {message || 'Deposit'}
    </button>
  );
}

function renderWithClient(ui: ReactElement, client: HttpClient) {
  return render(<HttpClientProvider client={client}>{ui}</HttpClientProvider>);
}

describe('hooks + real http client (MSW)', () => {
  it('loads an account through the provider client', async () => {
    server.use(
      http.get(`${BASE_URL}/accounts/:id`, ({ params }) =>
        HttpResponse.json({ id: params['id'], balance: 1200 }),
      ),
    );

    renderWithClient(<AccountDetail id="1" />, createHttpClient({ baseUrl: BASE_URL }));

    expect(screen.getByText('Loading…')).toBeDefined();
    expect(await screen.findByText('Balance 1200')).toBeDefined();
  });

  it('shows the centralized HttpError for a failed response', async () => {
    const reported: string[] = [];
    server.use(
      http.get(`${BASE_URL}/accounts/:id`, () =>
        HttpResponse.json({ message: 'not found' }, { status: 404 }),
      ),
    );
    const client = createHttpClient({
      baseUrl: BASE_URL,
      onError: (error) => reported.push(error.kind),
    });

    renderWithClient(<AccountDetail id="missing" />, client);

    expect((await screen.findByRole('alert')).textContent).toBe('Error 404');
    expect(reported).toEqual([HTTP_ERROR_KIND.HTTP]);
  });

  it('posts a mutation and resolves with the server data', async () => {
    server.use(
      http.post(`${BASE_URL}/accounts/1/deposits`, async ({ request }) => {
        const body = (await request.json()) as { amount: number };
        return HttpResponse.json({ id: '1', balance: 100 + body.amount });
      }),
    );

    renderWithClient(<Deposit />, createHttpClient({ baseUrl: BASE_URL }));

    await act(async () => screen.getByRole('button').click());

    await waitFor(() => expect(screen.getByRole('button').textContent).toBe('New balance 125'));
  });
});

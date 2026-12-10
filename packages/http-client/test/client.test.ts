import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createHttpClient } from '../src/client';
import { HttpError } from '../src/errors';
import type { HttpClientConfig } from '../src/types';

// Pruebas de integración: el cliente usa `fetch` real y MSW intercepta las
// peticiones a nivel de red. Así se valida el flujo completo (URL,
// encabezados, serialización y parseo) sin servidor ni mocks de `fetch`.

const BASE_URL = 'https://api.bank.test/v1';

interface Account {
  id: string;
  balance: number;
}

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function client(overrides: Partial<HttpClientConfig> = {}) {
  return createHttpClient({ baseUrl: BASE_URL, ...overrides });
}

async function catchError(promise: Promise<unknown>): Promise<HttpError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof HttpError) return error;
    throw error;
  }
  throw new Error('Expected the request to fail');
}

describe('HTTP verbs', () => {
  it('GET returns typed data, status and headers', async () => {
    server.use(
      http.get(`${BASE_URL}/accounts`, () =>
        HttpResponse.json([{ id: 'ACC-1', balance: 100 }], { headers: { 'X-Total': '1' } }),
      ),
    );

    const response = await client().get<Account[]>('/accounts');

    expect(response.data).toEqual([{ id: 'ACC-1', balance: 100 }]);
    expect(response.status).toBe(200);
    expect(response.headers.get('X-Total')).toBe('1');
  });

  it('GET sends path params and query string', async () => {
    let receivedUrl = '';
    server.use(
      http.get(`${BASE_URL}/accounts/:id`, ({ request }) => {
        receivedUrl = request.url;
        return HttpResponse.json({ id: 'ACC-1', balance: 0 });
      }),
    );

    await client().get('/accounts/:id', { params: { id: 'ACC-1' }, query: { expand: 'owner' } });

    expect(receivedUrl).toBe(`${BASE_URL}/accounts/ACC-1?expand=owner`);
  });

  it('POST serializes the body as JSON', async () => {
    let received: unknown;
    let contentType: string | null = null;
    server.use(
      http.post(`${BASE_URL}/movements`, async ({ request }) => {
        received = await request.json();
        contentType = request.headers.get('Content-Type');
        return HttpResponse.json({ id: 'MOV-1' }, { status: 201 });
      }),
    );

    const response = await client().post<{ id: string }>('/movements', { amount: 50 });

    expect(response.status).toBe(201);
    expect(response.data).toEqual({ id: 'MOV-1' });
    expect(received).toEqual({ amount: 50 });
    expect(contentType).toBe('application/json');
  });

  it('PUT sends the body and returns the updated resource', async () => {
    server.use(
      http.put(`${BASE_URL}/accounts/ACC-1`, async ({ request }) =>
        HttpResponse.json({ id: 'ACC-1', ...((await request.json()) as object) }),
      ),
    );

    const response = await client().put<Account>('/accounts/ACC-1', { balance: 10 });

    expect(response.data).toEqual({ id: 'ACC-1', balance: 10 });
  });

  it('DELETE with 204 resolves with undefined data', async () => {
    server.use(
      http.delete(`${BASE_URL}/accounts/ACC-1`, () => new HttpResponse(null, { status: 204 })),
    );

    const response = await client().delete('/accounts/ACC-1');

    expect(response.status).toBe(204);
    expect(response.data).toBeUndefined();
  });

  it('returns plain text when the response is not JSON', async () => {
    server.use(http.get(`${BASE_URL}/health`, () => HttpResponse.text('OK')));

    const response = await client().get<string>('/health');

    expect(response.data).toBe('OK');
  });

  it('passes FormData through without forcing a JSON content type', async () => {
    let contentType: string | null = null;
    server.use(
      http.post(`${BASE_URL}/files`, ({ request }) => {
        contentType = request.headers.get('Content-Type');
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const form = new FormData();
    form.append('name', 'statement.pdf');

    await client().post('/files', form);

    expect(contentType).toContain('multipart/form-data');
  });
});

describe('fetch resolution', () => {
  it('uses the global fetch current at request time, not at creation time', async () => {
    // Un polyfill, una herramienta de monitoreo o MSW pueden reemplazar
    // `fetch` después de crear el cliente; el cliente debe respetarlo.
    const api = client();
    const replacement = vi.fn(async () => Response.json(['from replacement']));
    vi.stubGlobal('fetch', replacement);

    try {
      const response = await api.get('/accounts');
      expect(response.data).toEqual(['from replacement']);
      expect(replacement).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('prefers an explicitly configured fetch', async () => {
    const custom = vi.fn(async () => Response.json(['custom']));

    const response = await client({ fetch: custom }).get('/accounts');

    expect(response.data).toEqual(['custom']);
  });
});

describe('headers configuration', () => {
  it('merges global and per-request headers, request headers win', async () => {
    let headers: Headers | undefined;
    server.use(
      http.get(`${BASE_URL}/accounts`, ({ request }) => {
        headers = request.headers;
        return HttpResponse.json([]);
      }),
    );

    await client({ headers: { 'X-Channel': 'web', 'X-Version': '1' } }).get('/accounts', {
      headers: { 'X-Version': '2' },
    });

    expect(headers?.get('X-Channel')).toBe('web');
    expect(headers?.get('X-Version')).toBe('2');
    expect(headers?.get('Accept')).toBe('application/json');
  });

  it('extend() inherits headers and accumulates interceptors', async () => {
    let headers: Headers | undefined;
    server.use(
      http.get(`${BASE_URL}/movements`, ({ request }) => {
        headers = request.headers;
        return HttpResponse.json([]);
      }),
    );
    const base = client({
      headers: { 'X-Channel': 'web' },
      interceptors: {
        request: [
          (ctx) => {
            ctx.headers.set('Authorization', 'Bearer token');
            return ctx;
          },
        ],
      },
    });

    await base.extend({ headers: { 'X-Team': 'movements' } }).get('/movements');

    expect(headers?.get('X-Channel')).toBe('web');
    expect(headers?.get('X-Team')).toBe('movements');
    expect(headers?.get('Authorization')).toBe('Bearer token');
  });

  it('extend() overrides a header that differs only in case instead of joining both', async () => {
    let headers: Headers | undefined;
    server.use(
      http.get(`${BASE_URL}/accounts`, ({ request }) => {
        headers = request.headers;
        return HttpResponse.json([]);
      }),
    );
    const base = client({ headers: { Authorization: 'Bearer old' } });

    await base.extend({ headers: { authorization: 'Bearer new' } }).get('/accounts');

    expect(headers?.get('Authorization')).toBe('Bearer new');
  });
});

describe('interceptors', () => {
  it('request interceptors can rewrite the outgoing request', async () => {
    server.use(http.get(`${BASE_URL}/v2/accounts`, () => HttpResponse.json(['rewritten'])));

    const api = client({
      interceptors: {
        request: [async (ctx) => ({ ...ctx, url: ctx.url.replace('/accounts', '/v2/accounts') })],
      },
    });

    expect((await api.get('/accounts')).data).toEqual(['rewritten']);
  });

  it('response interceptors receive the raw response and its context', async () => {
    server.use(http.get(`${BASE_URL}/accounts`, () => HttpResponse.json([])));
    const seen = vi.fn();

    await client({
      interceptors: {
        response: [
          (response, ctx) => {
            seen(response.status, ctx.method, ctx.url);
            return response;
          },
        ],
      },
    }).get('/accounts');

    expect(seen).toHaveBeenCalledWith(200, 'GET', `${BASE_URL}/accounts`);
  });
});

describe('centralized error handling', () => {
  it('still rejects with the HttpError when onError itself throws', async () => {
    server.use(http.get(`${BASE_URL}/accounts`, () => HttpResponse.json({}, { status: 500 })));
    const onError = vi.fn(() => {
      throw new Error('telemetry is down');
    });

    const error = await catchError(client({ onError }).get('/accounts'));

    expect(error).toMatchObject({ kind: 'http', status: 500 });
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('rejects a missing path param as a TypeError without calling onError or the network', async () => {
    const onError = vi.fn();
    const handler = vi.fn(() => HttpResponse.json({}));
    server.use(http.get(`${BASE_URL}/accounts/:id`, handler));

    await expect(client({ onError }).get('/accounts/:id')).rejects.toThrow(
      new TypeError('Missing value for path parameter ":id" in "/accounts/:id"'),
    );

    expect(onError).not.toHaveBeenCalled();
    expect(handler).not.toHaveBeenCalled();
  });

  it('turns a non-2xx response into an HttpError with status and body', async () => {
    server.use(
      http.get(`${BASE_URL}/accounts/missing`, () =>
        HttpResponse.json({ code: 'ACCOUNT_NOT_FOUND' }, { status: 404 }),
      ),
    );

    const error = await catchError(client().get('/accounts/missing'));

    expect(error).toMatchObject({
      kind: 'http',
      status: 404,
      body: { code: 'ACCOUNT_NOT_FOUND' },
      method: 'GET',
      url: `${BASE_URL}/accounts/missing`,
    });
  });

  it('keeps the raw text when an error response has invalid JSON', async () => {
    server.use(
      http.get(
        `${BASE_URL}/broken`,
        () =>
          new HttpResponse('<html>Bad gateway</html>', {
            status: 502,
            headers: { 'Content-Type': 'application/json' },
          }),
      ),
    );

    const error = await catchError(client().get('/broken'));

    expect(error).toMatchObject({ kind: 'http', status: 502, body: '<html>Bad gateway</html>' });
  });

  it('reports a parse error when a successful response has invalid JSON', async () => {
    server.use(
      http.get(
        `${BASE_URL}/accounts`,
        () => new HttpResponse('{not json', { headers: { 'Content-Type': 'application/json' } }),
      ),
    );

    const error = await catchError(client().get('/accounts'));

    expect(error).toMatchObject({ kind: 'parse', status: 200, body: '{not json' });
  });

  it('reports a network error when the request never reaches the server', async () => {
    server.use(http.get(`${BASE_URL}/accounts`, () => HttpResponse.error()));

    const error = await catchError(client().get('/accounts'));

    expect(error.kind).toBe('network');
  });

  it('reports a timeout when the server takes longer than timeoutMs', async () => {
    server.use(
      http.get(`${BASE_URL}/slow`, async () => {
        await delay(200);
        return HttpResponse.json({});
      }),
    );

    const error = await catchError(client({ timeoutMs: 20 }).get('/slow'));

    expect(error.kind).toBe('timeout');
  });

  it('reports aborted when the caller cancels', async () => {
    server.use(
      http.get(`${BASE_URL}/slow`, async () => {
        await delay(200);
        return HttpResponse.json({});
      }),
    );
    const controller = new AbortController();

    const pending = client().get('/slow', { signal: controller.signal });
    controller.abort();

    expect((await catchError(pending)).kind).toBe('aborted');
  });

  it('reports aborted, not network, when the caller cancels with a custom reason', async () => {
    server.use(
      http.get(`${BASE_URL}/slow`, async () => {
        await delay(200);
        return HttpResponse.json({});
      }),
    );
    const onError = vi.fn();
    const controller = new AbortController();

    const pending = client({ onError }).get('/slow', { signal: controller.signal });
    controller.abort(new Error('user left the page'));

    expect((await catchError(pending)).kind).toBe('aborted');
    expect(onError).not.toHaveBeenCalled();
  });

  it('calls onError once per failure, but not for cancellations', async () => {
    server.use(
      http.get(`${BASE_URL}/fail`, () => new HttpResponse(null, { status: 500 })),
      http.get(`${BASE_URL}/slow`, async () => {
        await delay(200);
        return HttpResponse.json({});
      }),
    );
    const onError = vi.fn();
    const api = client({ onError });
    const controller = new AbortController();

    await catchError(api.get('/fail'));
    const cancelled = api.get('/slow', { signal: controller.signal });
    controller.abort();
    await catchError(cancelled);

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0]?.[0]).toMatchObject({ kind: 'http', status: 500 });
  });
});

describe('programming errors', () => {
  it('lets an interceptor bug through without retrying or reporting it', async () => {
    const onError = vi.fn();
    const bug = new TypeError('interceptor bug');
    const interceptor = vi.fn(() => {
      throw bug;
    });

    const request = client({
      onError,
      retry: { attempts: 2, delayMs: 1 },
      interceptors: { request: [interceptor] },
    }).get('/accounts');

    await expect(request).rejects.toBe(bug);
    expect(interceptor).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
  });

  it('lets a body that cannot be serialized through without reporting it', async () => {
    const onError = vi.fn();
    const body: Record<string, unknown> = {};
    body.self = body;

    await expect(client({ onError }).put('/accounts/ACC-1', body)).rejects.toBeInstanceOf(
      TypeError,
    );
    expect(onError).not.toHaveBeenCalled();
  });
});

describe('retry policy', () => {
  it('retries idempotent requests on transient failures', async () => {
    let calls = 0;
    server.use(
      http.get(`${BASE_URL}/accounts`, () => {
        calls += 1;
        return calls < 3 ? new HttpResponse(null, { status: 503 }) : HttpResponse.json(['ok']);
      }),
    );

    const response = await client({ retry: { attempts: 2, delayMs: 1 } }).get('/accounts');

    expect(response.data).toEqual(['ok']);
    expect(calls).toBe(3);
  });

  it('gives up after the configured attempts and reports the last error', async () => {
    let calls = 0;
    server.use(
      http.get(`${BASE_URL}/accounts`, () => {
        calls += 1;
        return new HttpResponse(null, { status: 503 });
      }),
    );
    const onError = vi.fn();

    const error = await catchError(
      client({ retry: { attempts: 1, delayMs: 1 }, onError }).get('/accounts'),
    );

    expect(error.status).toBe(503);
    expect(calls).toBe(2);
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('never retries POST, to avoid duplicated side effects', async () => {
    let calls = 0;
    server.use(
      http.post(`${BASE_URL}/movements`, () => {
        calls += 1;
        return new HttpResponse(null, { status: 503 });
      }),
    );

    await catchError(client({ retry: { attempts: 3, delayMs: 1 } }).post('/movements', {}));

    expect(calls).toBe(1);
  });

  it('does not retry client errors such as 400', async () => {
    let calls = 0;
    server.use(
      http.get(`${BASE_URL}/accounts`, () => {
        calls += 1;
        return new HttpResponse(null, { status: 400 });
      }),
    );

    await catchError(client({ retry: { attempts: 3, delayMs: 1 } }).get('/accounts'));

    expect(calls).toBe(1);
  });

  it('stops waiting between retries when the caller aborts', async () => {
    server.use(http.get(`${BASE_URL}/accounts`, () => new HttpResponse(null, { status: 503 })));
    const controller = new AbortController();
    const onError = vi.fn();

    const pending = client({ retry: { attempts: 3, delayMs: 1_000 }, onError }).get('/accounts', {
      signal: controller.signal,
    });
    setTimeout(() => controller.abort(), 20);

    expect((await catchError(pending)).kind).toBe('aborted');
    expect(onError).not.toHaveBeenCalled();
  });
});

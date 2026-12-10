import { describe, expect, it, vi } from 'vitest';
import { HttpError } from '../src/errors';
import { createRequestStore } from '../src/request-store';

/** Promesa controlable desde el test, para decidir cuándo y cómo se resuelve. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** Devuelve las promesas en orden; falla claro si el test pide más de las preparadas. */
function queue<T>(...items: Promise<T>[]) {
  return () => {
    const next = items.shift();
    if (!next) throw new Error('No more prepared responses');
    return next;
  };
}

/** Executor que respeta la señal de cancelación, como lo hace el cliente real. */
function abortable<T>(pending: Promise<T>) {
  return (signal: AbortSignal) =>
    new Promise<T>((resolve, reject) => {
      signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
      pending.then(resolve, reject);
    });
}

describe('createRequestStore', () => {
  it('starts idle, or as success when initial data is provided', () => {
    expect(createRequestStore(async () => 1).getState()).toEqual({
      status: 'idle',
      data: undefined,
      error: undefined,
    });
    expect(createRequestStore(async () => 1, { initialData: 0 }).getState().status).toBe('success');
  });

  it('goes idle → loading → success and notifies subscribers', async () => {
    const store = createRequestStore(async (_signal, id: string) => `account ${id}`);
    const statuses: string[] = [];
    store.subscribe(() => statuses.push(store.getState().status));

    const result = await store.execute('ACC-1');

    expect(statuses).toEqual(['loading', 'success']);
    expect(result).toEqual({ status: 'success', data: 'account ACC-1', error: undefined });
  });

  it('captures failures as an HttpError in the error state instead of rejecting', async () => {
    const failure = new HttpError({ kind: 'http', message: 'boom', status: 500 });
    const store = createRequestStore(async () => {
      throw failure;
    });

    const result = await store.execute();

    expect(result.status).toBe('error');
    expect(result.error).toBe(failure);
  });

  it('normalizes unknown failures into HttpError', async () => {
    const store = createRequestStore(async () => {
      throw new TypeError('fetch failed');
    });

    expect((await store.execute()).error).toBeInstanceOf(HttpError);
  });

  it('keeps previous data while reloading and after a failed reload', async () => {
    let shouldFail = false;
    const store = createRequestStore(async () => {
      if (shouldFail) throw new TypeError('offline');
      return ['ACC-1'];
    });
    await store.execute();
    const seen: unknown[] = [];
    store.subscribe(() => seen.push(store.getState().data));

    shouldFail = true;
    const result = await store.execute();

    expect(seen).toEqual([['ACC-1'], ['ACC-1']]);
    expect(result).toMatchObject({ status: 'error', data: ['ACC-1'] });
  });

  it('does not carry the data that preceded an error into the next load', async () => {
    const retryResponse = deferred<string[]>();
    let call = 0;
    const store = createRequestStore(() => {
      call += 1;
      if (call === 1) return Promise.resolve(['ACC-1']);
      if (call === 2) return Promise.reject(new TypeError('offline'));
      return retryResponse.promise;
    });
    await store.execute();
    await store.execute();
    expect(store.getState()).toMatchObject({ status: 'error', data: ['ACC-1'] });

    const retry = store.execute();

    expect(store.getState()).toEqual({ status: 'loading', data: undefined, error: undefined });
    retryResponse.resolve(['ACC-2']);
    await retry;
    expect(store.getState()).toMatchObject({ status: 'success', data: ['ACC-2'] });
  });

  it('latest request wins even if the executor ignores the abort signal', async () => {
    // El executor no escucha la señal (como una librería de terceros que no
    // acepta AbortSignal), así que la primera respuesta llega igual. El store
    // debe descartarla porque ya no es la petición vigente.
    const first = deferred<string>();
    const second = deferred<string>();
    const store = createRequestStore(queue(first.promise, second.promise));

    const firstRun = store.execute();
    const secondRun = store.execute();
    second.resolve('second');
    first.resolve('first');
    await Promise.all([firstRun, secondRun]);

    expect(store.getState()).toMatchObject({ status: 'success', data: 'second' });
  });

  it('a stale request that fails late does not overwrite a newer success', async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const store = createRequestStore(queue(first.promise, second.promise));

    const firstRun = store.execute();
    const secondRun = store.execute();
    second.resolve('fresh');
    await secondRun;
    first.reject(new TypeError('late failure'));
    await firstRun;

    expect(store.getState()).toMatchObject({ status: 'success', data: 'fresh', error: undefined });
  });

  it('aborts the in-flight request when a new one starts', async () => {
    const signals: AbortSignal[] = [];
    const store = createRequestStore((signal) => {
      signals.push(signal);
      return new Promise<string>(() => undefined);
    });

    void store.execute();
    void store.execute();

    expect(signals[0]?.aborted).toBe(true);
    expect(signals[1]?.aborted).toBe(false);
  });

  it('abort() cancels without moving to error and restores the last known state', async () => {
    const pending = deferred<string>();
    const store = createRequestStore(abortable(pending.promise));

    const run = store.execute();
    expect(store.getState().status).toBe('loading');
    store.abort();
    await run;

    expect(store.getState()).toEqual({ status: 'idle', data: undefined, error: undefined });
  });

  it('abort() is a no-op when nothing is in flight', () => {
    const store = createRequestStore(async () => 1);
    const listener = vi.fn();
    store.subscribe(listener);

    store.abort();

    expect(listener).not.toHaveBeenCalled();
  });

  it('reset() cancels and returns to the initial state', async () => {
    const store = createRequestStore(async () => 'data', { initialData: 'initial' });
    await store.execute();

    store.reset();

    expect(store.getState()).toEqual({ status: 'success', data: 'initial', error: undefined });
  });

  it('keeps the same state reference until something changes', async () => {
    const store = createRequestStore(async () => 1);
    const before = store.getState();

    expect(store.getState()).toBe(before);
    await store.execute();
    expect(store.getState()).not.toBe(before);
  });

  it('stops notifying after unsubscribe', async () => {
    const store = createRequestStore(async () => 1);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    unsubscribe();
    await store.execute();

    expect(listener).not.toHaveBeenCalled();
  });
});

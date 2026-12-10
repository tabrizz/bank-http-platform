import { HTTP_ERROR_KIND, HttpError, REQUEST_STATUS } from '@fe-platform/http-client';
import { flushPromises } from '@vue/test-utils';
import { nextTick, ref } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { useQuery } from '../src';
import { deferred, withSetup } from './helpers';

interface Account {
  id: string;
}

function notFound(): HttpError {
  return new HttpError({ kind: HTTP_ERROR_KIND.HTTP, message: 'Not found', status: 404 });
}

describe('useQuery', () => {
  it('runs on setup and moves from loading to success', async () => {
    const fetcher = vi.fn(() => Promise.resolve<Account[]>([{ id: 'ACC-1' }]));

    const { result } = withSetup(() => useQuery(fetcher));

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result.status.value).toBe(REQUEST_STATUS.LOADING);
    expect(result.isLoading.value).toBe(true);
    expect(result.isIdle.value).toBe(false);

    await flushPromises();

    expect(result.status.value).toBe(REQUEST_STATUS.SUCCESS);
    expect(result.isSuccess.value).toBe(true);
    expect(result.isLoading.value).toBe(false);
    expect(result.data.value).toEqual([{ id: 'ACC-1' }]);
    expect(result.error.value).toBeUndefined();
  });

  it('exposes the HttpError when the fetcher fails', async () => {
    const error = notFound();
    const { result } = withSetup(() => useQuery(() => Promise.reject<Account>(error)));

    await flushPromises();

    expect(result.status.value).toBe(REQUEST_STATUS.ERROR);
    expect(result.isError.value).toBe(true);
    expect(result.error.value).toBe(error);
    expect(result.error.value?.status).toBe(404);
    expect(result.data.value).toBeUndefined();
  });

  it('re-runs with the new value when a ref argument changes', async () => {
    const id = ref('ACC-1');
    const fetcher = vi.fn((_signal: AbortSignal, accountId: string) =>
      Promise.resolve<Account>({ id: accountId }),
    );

    const { result } = withSetup(() => useQuery(fetcher, () => [id.value] as [string]));
    await flushPromises();
    id.value = 'ACC-2';
    await flushPromises();

    expect(fetcher.mock.calls.map((call) => call[1])).toEqual(['ACC-1', 'ACC-2']);
    expect(result.data.value).toEqual({ id: 'ACC-2' });
  });

  it('accepts a ref holding the whole argument tuple', async () => {
    const args = ref<[string]>(['ACC-1']);
    const fetcher = vi.fn((_signal: AbortSignal, accountId: string) =>
      Promise.resolve<Account>({ id: accountId }),
    );

    const { result } = withSetup(() => useQuery(fetcher, args));
    await flushPromises();
    args.value = ['ACC-9'];
    await flushPromises();

    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.data.value).toEqual({ id: 'ACC-9' });
  });

  it('accepts a plain argument tuple', async () => {
    const fetcher = vi.fn((_signal: AbortSignal, accountId: string) =>
      Promise.resolve<Account>({ id: accountId }),
    );

    const { result } = withSetup(() => useQuery(fetcher, ['ACC-3']));
    await flushPromises();

    expect(fetcher).toHaveBeenCalledWith(expect.any(AbortSignal), 'ACC-3');
    expect(result.data.value).toEqual({ id: 'ACC-3' });
  });

  it('does not re-run when the arguments change identity but not content', async () => {
    const args = ref<[string]>(['ACC-1']);
    const fetcher = vi.fn((_signal: AbortSignal, accountId: string) =>
      Promise.resolve<Account>({ id: accountId }),
    );

    withSetup(() => useQuery(fetcher, args));
    await flushPromises();
    args.value = ['ACC-1'];
    await flushPromises();

    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('waits while enabled is false and runs once it becomes true', async () => {
    const enabled = ref(false);
    const fetcher = vi.fn(() => Promise.resolve('ok'));

    const { result } = withSetup(() => useQuery(fetcher, [], { enabled }));
    await flushPromises();

    expect(fetcher).not.toHaveBeenCalled();
    expect(result.isIdle.value).toBe(true);

    enabled.value = true;
    await flushPromises();

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result.data.value).toBe('ok');
  });

  it('starts in success with initialData and does not fetch while disabled', () => {
    const fetcher = vi.fn(() => Promise.resolve(2));

    const { result } = withSetup(() =>
      useQuery(fetcher, [], { enabled: () => false, initialData: 1 }),
    );

    expect(fetcher).not.toHaveBeenCalled();
    expect(result.status.value).toBe(REQUEST_STATUS.SUCCESS);
    expect(result.data.value).toBe(1);
  });

  it('refetch re-runs with the current arguments and resolves with the new state', async () => {
    const id = ref('ACC-1');
    let version = 0;
    const fetcher = vi.fn((_signal: AbortSignal, accountId: string) => {
      version += 1;
      return Promise.resolve(`${accountId}#${String(version)}`);
    });

    const { result } = withSetup(() => useQuery(fetcher, () => [id.value] as [string]));
    await flushPromises();
    const state = await result.refetch();

    expect(fetcher).toHaveBeenLastCalledWith(expect.any(AbortSignal), 'ACC-1');
    expect(state.status).toBe(REQUEST_STATUS.SUCCESS);
    expect(state.data).toBe('ACC-1#2');
    expect(result.data.value).toBe('ACC-1#2');
  });

  it('keeps the previous data while refetching', async () => {
    const pending = deferred<string>();
    const fetcher = vi
      .fn(() => pending.promise)
      .mockImplementationOnce(() => Promise.resolve('first'));

    const { result } = withSetup(() => useQuery(fetcher));
    await flushPromises();
    void result.refetch();
    await nextTick();

    expect(result.isLoading.value).toBe(true);
    expect(result.data.value).toBe('first');

    pending.resolve('second');
    await flushPromises();

    expect(result.data.value).toBe('second');
  });

  it('cancels the in-flight request when enabled turns false, like the React adapter', async () => {
    const enabled = ref(true);
    const signals: AbortSignal[] = [];
    const fetcher = (signal: AbortSignal) => {
      signals.push(signal);
      return deferred<string>().promise;
    };

    const { result } = withSetup(() => useQuery(fetcher, [], { enabled }));
    enabled.value = false;
    await nextTick();

    expect(signals[0]?.aborted).toBe(true);
    expect(result.isLoading.value).toBe(false);
  });

  it('aborts the in-flight request when the component unmounts', () => {
    const signals: AbortSignal[] = [];
    const fetcher = (signal: AbortSignal) => {
      signals.push(signal);
      return deferred<string>().promise;
    };

    const { unmount } = withSetup(() => useQuery(fetcher));
    expect(signals[0]?.aborted).toBe(false);

    unmount();

    expect(signals[0]?.aborted).toBe(true);
  });

  it('abort cancels the request and leaves the loading state', async () => {
    const signals: AbortSignal[] = [];
    const fetcher = (signal: AbortSignal) => {
      signals.push(signal);
      return deferred<string>().promise;
    };

    const { result } = withSetup(() => useQuery(fetcher));
    result.abort();
    await nextTick();

    expect(signals[0]?.aborted).toBe(true);
    expect(result.status.value).toBe(REQUEST_STATUS.IDLE);
  });
});

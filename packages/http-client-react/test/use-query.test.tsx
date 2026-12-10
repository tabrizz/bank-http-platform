import { HttpError, REQUEST_STATUS } from '@fe-platform/http-client';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useQuery } from '../src';
import { deferred, serverError } from './helpers';

describe('useQuery', () => {
  it('runs on mount and goes from loading to success', async () => {
    const request = deferred<string[]>();
    const fetcher = vi.fn<(signal: AbortSignal) => Promise<string[]>>(() => request.promise);

    const { result } = renderHook(() => useQuery(fetcher, []));

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe(REQUEST_STATUS.LOADING);
    expect(result.current.isLoading).toBe(true);
    expect(result.current.isIdle).toBe(false);

    await act(async () => request.resolve(['acc-1']));

    expect(result.current.status).toBe(REQUEST_STATUS.SUCCESS);
    expect(result.current.isSuccess).toBe(true);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toEqual(['acc-1']);
    expect(result.current.error).toBeUndefined();
  });

  it('exposes the HttpError when the request fails', async () => {
    const error = serverError();
    const { result } = renderHook(() => useQuery(() => Promise.reject(error), []));

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.status).toBe(REQUEST_STATUS.ERROR);
    expect(result.current.error).toBeInstanceOf(HttpError);
    expect(result.current.error?.status).toBe(500);
    expect(result.current.data).toBeUndefined();
  });

  it('passes the args to the fetcher and re-runs when they change', async () => {
    const fetcher = vi.fn((_signal: AbortSignal, id: string) => Promise.resolve(`account ${id}`));

    const { result, rerender } = renderHook(({ id }) => useQuery(fetcher, [id]), {
      initialProps: { id: '1' },
    });
    await waitFor(() => expect(result.current.data).toBe('account 1'));

    rerender({ id: '2' });
    await waitFor(() => expect(result.current.data).toBe('account 2'));

    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher).toHaveBeenLastCalledWith(expect.any(AbortSignal), '2');
  });

  it('does not re-run when the args are equal but a new array', async () => {
    const fetcher = vi.fn((_signal: AbortSignal, id: string) => Promise.resolve(id));

    const { result, rerender } = renderHook(({ id }) => useQuery(fetcher, [id]), {
      initialProps: { id: '1' },
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    rerender({ id: '1' });

    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('uses the latest fetcher closure without recreating the store', async () => {
    const { result, rerender } = renderHook(
      ({ prefix }) => useQuery(() => Promise.resolve(`${prefix}-data`), []),
      { initialProps: { prefix: 'first' } },
    );
    await waitFor(() => expect(result.current.data).toBe('first-data'));

    rerender({ prefix: 'second' });
    await act(async () => {
      await result.current.refetch();
    });

    expect(result.current.data).toBe('second-data');
  });

  it('skips the request while enabled is false and runs once enabled', async () => {
    const fetcher = vi.fn<(signal: AbortSignal) => Promise<string>>(() => Promise.resolve('ok'));

    const { result, rerender } = renderHook(({ enabled }) => useQuery(fetcher, [], { enabled }), {
      initialProps: { enabled: false },
    });

    expect(fetcher).not.toHaveBeenCalled();
    expect(result.current.isIdle).toBe(true);
    expect(result.current.status).toBe(REQUEST_STATUS.IDLE);

    rerender({ enabled: true });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('starts in success with initialData', () => {
    const fetcher = vi.fn<(signal: AbortSignal) => Promise<string>>(() => Promise.resolve('fresh'));

    const { result } = renderHook(() =>
      useQuery(fetcher, [], { enabled: false, initialData: 'cached' }),
    );

    expect(result.current.status).toBe(REQUEST_STATUS.SUCCESS);
    expect(result.current.data).toBe('cached');
  });

  it('refetch re-runs with the current args and resolves with the final state', async () => {
    const fetcher = vi.fn((_signal: AbortSignal, id: number) => Promise.resolve(id * 10));

    const { result } = renderHook(() => useQuery(fetcher, [4]));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    let finalState: Awaited<ReturnType<typeof result.current.refetch>> | undefined;
    await act(async () => {
      finalState = await result.current.refetch();
    });

    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher).toHaveBeenLastCalledWith(expect.any(AbortSignal), 4);
    expect(finalState).toEqual({ status: REQUEST_STATUS.SUCCESS, data: 40, error: undefined });
  });

  it('keeps the previous data while refetching', async () => {
    const second = deferred<string>();
    const fetcher = vi
      .fn<(signal: AbortSignal) => Promise<string>>()
      .mockResolvedValueOnce('first')
      .mockReturnValueOnce(second.promise);

    const { result } = renderHook(() => useQuery(fetcher, []));
    await waitFor(() => expect(result.current.data).toBe('first'));

    act(() => {
      void result.current.refetch();
    });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBe('first');

    await act(async () => second.resolve('second'));
    expect(result.current.data).toBe('second');
  });

  it('abort cancels the in-flight request', async () => {
    const signals: AbortSignal[] = [];
    const { result } = renderHook(() =>
      useQuery((signal) => {
        signals.push(signal);
        return deferred<string>().promise;
      }, []),
    );

    act(() => result.current.abort());

    expect(signals[0]?.aborted).toBe(true);
    expect(result.current.isIdle).toBe(true);
  });

  it('aborts the in-flight request on unmount', () => {
    const signals: AbortSignal[] = [];
    const { unmount } = renderHook(() =>
      useQuery((signal) => {
        signals.push(signal);
        return deferred<string>().promise;
      }, []),
    );

    expect(signals).toHaveLength(1);
    expect(signals[0]?.aborted).toBe(false);

    unmount();

    expect(signals[0]?.aborted).toBe(true);
  });

  it('aborts a manual refetch on unmount even when the query is disabled', () => {
    const signals: AbortSignal[] = [];
    const { result, unmount } = renderHook(() =>
      useQuery(
        (signal) => {
          signals.push(signal);
          return deferred<string>().promise;
        },
        [],
        { enabled: false },
      ),
    );

    expect(signals).toHaveLength(0);
    act(() => {
      void result.current.refetch();
    });
    expect(signals).toHaveLength(1);

    unmount();

    expect(signals[0]?.aborted).toBe(true);
  });

  it('under StrictMode ends with the result of the latest request only', async () => {
    const requests: { signal: AbortSignal; request: ReturnType<typeof deferred<string>> }[] = [];
    function Account() {
      const { data, isLoading } = useQuery((signal) => {
        const request = deferred<string>();
        requests.push({ signal, request });
        return request.promise;
      }, []);
      return <p>{isLoading ? 'loading' : (data ?? 'empty')}</p>;
    }

    render(
      <StrictMode>
        <Account />
      </StrictMode>,
    );

    // StrictMode monta, desmonta y vuelve a montar: el primer efecto queda abortado.
    expect(requests).toHaveLength(2);
    expect(requests[0]?.signal.aborted).toBe(true);
    expect(requests[1]?.signal.aborted).toBe(false);

    await act(async () => {
      requests[1]?.request.resolve('fresh');
      requests[0]?.request.resolve('stale');
    });

    expect(screen.getByText('fresh')).toBeDefined();
    expect(screen.queryByText('stale')).toBeNull();
  });
});

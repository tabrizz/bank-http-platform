import { HttpError, REQUEST_STATUS } from '@fe-platform/http-client';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useMutation } from '../src';
import { deferred, serverError } from './helpers';

interface Transfer {
  amount: number;
}

describe('useMutation', () => {
  it('stays idle until mutate is called', () => {
    const mutator = vi.fn((_signal: AbortSignal, transfer: Transfer) =>
      Promise.resolve(transfer.amount),
    );

    const { result } = renderHook(() => useMutation(mutator));

    expect(mutator).not.toHaveBeenCalled();
    expect(result.current.status).toBe(REQUEST_STATUS.IDLE);
    expect(result.current.isIdle).toBe(true);
  });

  it('runs the mutator with the variables and reports success', async () => {
    const request = deferred<{ id: string }>();
    const mutator = vi.fn<(signal: AbortSignal, transfer: Transfer) => Promise<{ id: string }>>(
      () => request.promise,
    );
    const { result } = renderHook(() => useMutation(mutator));

    let pending: ReturnType<typeof result.current.mutate> | undefined;
    act(() => {
      pending = result.current.mutate({ amount: 50 });
    });

    expect(mutator).toHaveBeenCalledWith(expect.any(AbortSignal), { amount: 50 });
    expect(result.current.isLoading).toBe(true);

    await act(async () => request.resolve({ id: 'mov-1' }));

    expect(result.current.isSuccess).toBe(true);
    expect(result.current.data).toEqual({ id: 'mov-1' });
    await expect(pending).resolves.toEqual({
      status: REQUEST_STATUS.SUCCESS,
      data: { id: 'mov-1' },
      error: undefined,
    });
  });

  it('reports the HttpError without rejecting mutate', async () => {
    const error = serverError();
    const { result } = renderHook(() => useMutation<never, Transfer>(() => Promise.reject(error)));

    let state: Awaited<ReturnType<typeof result.current.mutate>> | undefined;
    await act(async () => {
      state = await result.current.mutate({ amount: 1 });
    });

    expect(state?.status).toBe(REQUEST_STATUS.ERROR);
    expect(result.current.isError).toBe(true);
    expect(result.current.error).toBeInstanceOf(HttpError);
    expect(result.current.error).toBe(error);
  });

  it('reset goes back to idle', async () => {
    const { result } = renderHook(() =>
      useMutation((_signal: AbortSignal, transfer: Transfer) => Promise.resolve(transfer.amount)),
    );
    await act(async () => {
      await result.current.mutate({ amount: 5 });
    });
    expect(result.current.data).toBe(5);

    act(() => result.current.reset());

    expect(result.current.isIdle).toBe(true);
    expect(result.current.data).toBeUndefined();
  });

  it('abort cancels the in-flight mutation and returns to idle', () => {
    const signals: AbortSignal[] = [];
    const { result } = renderHook(() =>
      useMutation<string, Transfer>((signal) => {
        signals.push(signal);
        return deferred<string>().promise;
      }),
    );
    act(() => {
      void result.current.mutate({ amount: 1 });
    });

    act(() => result.current.abort());

    expect(signals[0]?.aborted).toBe(true);
    expect(result.current.isIdle).toBe(true);
  });

  it('aborts the in-flight mutation on unmount', () => {
    const signals: AbortSignal[] = [];
    const { result, unmount } = renderHook(() =>
      useMutation<string, Transfer>((signal) => {
        signals.push(signal);
        return deferred<string>().promise;
      }),
    );
    act(() => {
      void result.current.mutate({ amount: 1 });
    });

    unmount();

    expect(signals[0]?.aborted).toBe(true);
  });
});

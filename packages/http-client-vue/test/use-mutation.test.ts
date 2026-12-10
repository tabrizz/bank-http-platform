import { HTTP_ERROR_KIND, HttpError, REQUEST_STATUS } from '@fe-platform/http-client';
import { flushPromises } from '@vue/test-utils';
import { effectScope } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { useMutation } from '../src';
import { deferred, withSetup } from './helpers';

interface NewMovement {
  amount: number;
}

interface Movement extends NewMovement {
  id: string;
}

function createMovement(_signal: AbortSignal, variables: NewMovement): Promise<Movement> {
  return Promise.resolve({ id: 'MOV-1', ...variables });
}

describe('useMutation', () => {
  it('stays idle until mutate is called', async () => {
    const mutator = vi.fn(createMovement);

    const { result } = withSetup(() => useMutation(mutator));
    await flushPromises();

    expect(mutator).not.toHaveBeenCalled();
    expect(result.status.value).toBe(REQUEST_STATUS.IDLE);
    expect(result.isIdle.value).toBe(true);
  });

  it('mutate sends the variables and resolves with the success state', async () => {
    const mutator = vi.fn(createMovement);
    const { result } = withSetup(() => useMutation(mutator));

    const pending = result.mutate({ amount: 50 });
    expect(result.isLoading.value).toBe(true);
    const state = await pending;

    expect(mutator).toHaveBeenCalledWith(expect.any(AbortSignal), { amount: 50 });
    expect(state.status).toBe(REQUEST_STATUS.SUCCESS);
    expect(state.data).toEqual({ id: 'MOV-1', amount: 50 });
    expect(result.isSuccess.value).toBe(true);
    expect(result.data.value).toEqual({ id: 'MOV-1', amount: 50 });
  });

  it('resolves (never rejects) with the error state when the mutator fails', async () => {
    const error = new HttpError({ kind: HTTP_ERROR_KIND.HTTP, message: 'Invalid', status: 422 });
    const { result } = withSetup(() =>
      useMutation<Movement, NewMovement>(() => Promise.reject(error)),
    );

    const state = await result.mutate({ amount: -1 });

    expect(state.status).toBe(REQUEST_STATUS.ERROR);
    expect(result.isError.value).toBe(true);
    expect(result.error.value).toBe(error);
  });

  it('reset returns to idle and clears data and error', async () => {
    const { result } = withSetup(() => useMutation(createMovement));
    await result.mutate({ amount: 10 });

    result.reset();

    expect(result.status.value).toBe(REQUEST_STATUS.IDLE);
    expect(result.data.value).toBeUndefined();
    expect(result.error.value).toBeUndefined();
  });

  it('abort cancels the pending mutation', () => {
    const signals: AbortSignal[] = [];
    const { result } = withSetup(() =>
      useMutation<Movement, NewMovement>((signal: AbortSignal) => {
        signals.push(signal);
        return deferred<Movement>().promise;
      }),
    );

    void result.mutate({ amount: 1 });
    result.abort();

    expect(signals[0]?.aborted).toBe(true);
    expect(result.isIdle.value).toBe(true);
  });

  it('aborts the pending mutation when the effect scope is disposed', () => {
    const signals: AbortSignal[] = [];
    const scope = effectScope();
    const result = scope.run(() =>
      useMutation<Movement, NewMovement>((signal: AbortSignal) => {
        signals.push(signal);
        return deferred<Movement>().promise;
      }),
    );

    void result?.mutate({ amount: 1 });
    scope.stop();

    expect(signals[0]?.aborted).toBe(true);
  });

  it('can be used outside of any effect scope', async () => {
    const result = useMutation(createMovement);

    const state = await result.mutate({ amount: 5 });

    expect(state.data).toEqual({ id: 'MOV-1', amount: 5 });
    expect(result.data.value).toEqual({ id: 'MOV-1', amount: 5 });
  });
});

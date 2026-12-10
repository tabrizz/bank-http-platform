import { HTTP_ERROR_KIND, HttpError } from '@fe-platform/http-client';
import { describe, expect, it } from 'vitest';
import { getApiErrorBody, getFieldErrors } from '../src';

function httpError(status: number, body: unknown): HttpError {
  return new HttpError({ kind: HTTP_ERROR_KIND.HTTP, status, message: 'x', body });
}

describe('getApiErrorBody', () => {
  it('returns the body when it follows the API contract', () => {
    const body = { code: 'INSUFFICIENT_FUNDS', message: 'Saldo insuficiente.' };
    expect(getApiErrorBody(httpError(422, body))).toEqual(body);
  });

  it('ignores bodies that do not follow the contract and non-HTTP errors', () => {
    expect(getApiErrorBody(httpError(502, '<html>Bad gateway</html>'))).toBeUndefined();
    expect(getApiErrorBody(httpError(400, { message: 'missing code' }))).toBeUndefined();
    expect(getApiErrorBody(httpError(400, { code: 'E' }))).toBeUndefined();
    expect(getApiErrorBody(undefined)).toBeUndefined();
    expect(
      getApiErrorBody(new HttpError({ kind: HTTP_ERROR_KIND.NETWORK, message: 'offline' })),
    ).toBeUndefined();
  });
});

describe('getFieldErrors', () => {
  it('returns the field messages of a 422 body', () => {
    const error = httpError(422, {
      code: 'VALIDATION_ERROR',
      message: 'Revisa los datos.',
      fields: { amount: 'Saldo insuficiente.' },
    });
    expect(getFieldErrors(error)).toEqual({ amount: 'Saldo insuficiente.' });
  });

  it('ignores malformed fields', () => {
    const error = httpError(422, {
      code: 'VALIDATION_ERROR',
      message: 'Revisa los datos.',
      fields: { amount: 42 },
    });
    expect(getFieldErrors(error)).toEqual({});
    expect(getFieldErrors(httpError(422, null))).toEqual({});
  });
});

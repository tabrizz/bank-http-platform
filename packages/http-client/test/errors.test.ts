import { describe, expect, it } from 'vitest';
import { HTTP_ERROR_KIND } from '../src/constants';
import { HttpError, isHttpError, toHttpError } from '../src/errors';

describe('toHttpError', () => {
  it('returns the same instance when it is already an HttpError', () => {
    const error = new HttpError({ kind: HTTP_ERROR_KIND.HTTP, message: 'boom', status: 500 });
    expect(toHttpError(error)).toBe(error);
  });

  it('maps TimeoutError to the timeout kind', () => {
    const error = toHttpError(new DOMException('timed out', 'TimeoutError'), {
      method: 'GET',
      url: 'https://api.test/accounts',
    });
    expect(error).toMatchObject({
      kind: 'timeout',
      method: 'GET',
      url: 'https://api.test/accounts',
    });
  });

  it('maps AbortError to the aborted kind', () => {
    expect(toHttpError(new DOMException('aborted', 'AbortError')).kind).toBe('aborted');
  });

  it('maps a fetch TypeError to the network kind and keeps the cause', () => {
    const cause = new TypeError('fetch failed');
    const error = toHttpError(cause);
    expect(error).toMatchObject({ kind: 'network', message: 'fetch failed' });
    expect(error.cause).toBe(cause);
  });

  it('handles values that are not errors', () => {
    expect(toHttpError('weird').message).toBe('Network request failed');
  });
});

describe('isHttpError', () => {
  it('recognizes instances and structurally equal objects from another bundle copy', () => {
    expect(isHttpError(new HttpError({ kind: 'http', message: 'x' }))).toBe(true);
    expect(isHttpError({ name: 'HttpError', kind: 'http' })).toBe(true);
  });

  it('rejects anything else', () => {
    expect(isHttpError(new Error('x'))).toBe(false);
    expect(isHttpError(null)).toBe(false);
  });
});

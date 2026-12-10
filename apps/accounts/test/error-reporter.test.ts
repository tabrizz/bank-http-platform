import { HttpError, HTTP_ERROR_KIND } from '@fe-platform/http-client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { reportHttpError } from '../src/app/error-reporter';

describe('reportHttpError', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports a failed request with its kind, status and url', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    reportHttpError(
      new HttpError({
        kind: HTTP_ERROR_KIND.HTTP,
        status: 500,
        method: 'GET',
        url: '/api/accounts',
        message: 'Internal Server Error',
      }),
    );
    expect(warn).toHaveBeenCalledWith('[http-error]', {
      kind: 'http',
      status: 500,
      method: 'GET',
      url: '/api/accounts',
    });
  });

  it('ignores cancelled requests because they are intentional', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    reportHttpError(new HttpError({ kind: HTTP_ERROR_KIND.ABORTED, message: 'aborted' }));
    expect(warn).not.toHaveBeenCalled();
  });
});

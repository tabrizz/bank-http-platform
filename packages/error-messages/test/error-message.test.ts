import { HTTP_ERROR_KIND, HttpError, type HttpErrorKind } from '@fe-platform/http-client';
import { describe, expect, it } from 'vitest';
import { ERROR_MESSAGES, getErrorMessage } from '../src';

function httpError(kind: HttpErrorKind, status?: number, body?: unknown): HttpError {
  return new HttpError({
    kind,
    message: 'technical message',
    ...(status === undefined ? {} : { status }),
    body,
  });
}

describe('getErrorMessage', () => {
  it.each([
    [HTTP_ERROR_KIND.NETWORK, 'No pudimos conectarnos. Revisa tu conexión e intenta nuevamente.'],
    [HTTP_ERROR_KIND.TIMEOUT, 'El servicio está tardando más de lo normal. Intenta nuevamente.'],
    [HTTP_ERROR_KIND.PARSE, 'No pudimos leer la respuesta del servicio. Intenta nuevamente.'],
    [HTTP_ERROR_KIND.ABORTED, 'La operación se canceló.'],
  ])('maps the %s kind to a Spanish message', (kind, expected) => {
    expect(getErrorMessage(httpError(kind))).toBe(expected);
  });

  it('uses a generic message for 5xx even when the server sends one', () => {
    const error = httpError(HTTP_ERROR_KIND.HTTP, 503, {
      code: 'E',
      message: 'NullPointerException at line 42',
    });
    expect(getErrorMessage(error)).toBe(ERROR_MESSAGES.serverError);
  });

  it('shows the API message for a 4xx with the agreed body', () => {
    const error = httpError(HTTP_ERROR_KIND.HTTP, 404, {
      code: 'ACCOUNT_NOT_FOUND',
      message: 'La cuenta no existe.',
    });
    expect(getErrorMessage(error)).toBe('La cuenta no existe.');
  });

  it('explains a 404 without an API message', () => {
    expect(getErrorMessage(httpError(HTTP_ERROR_KIND.HTTP, 404))).toBe(
      'No encontramos lo que buscabas.',
    );
  });

  it('falls back to a generic message for a 4xx with an unknown body', () => {
    expect(getErrorMessage(httpError(HTTP_ERROR_KIND.HTTP, 400, '<html>'))).toBe(
      'No pudimos completar la operación.',
    );
    expect(getErrorMessage(httpError(HTTP_ERROR_KIND.HTTP, 400, { message: 'no code' }))).toBe(
      'No pudimos completar la operación.',
    );
  });

  it('uses a generic message when there is no error object', () => {
    expect(getErrorMessage(undefined)).toBe('Ocurrió un error inesperado. Intenta nuevamente.');
  });
});

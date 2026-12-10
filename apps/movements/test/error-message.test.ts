import { HTTP_ERROR_KIND, HttpError, type HttpErrorKind } from '@fe-platform/http-client';
import { describe, expect, it } from 'vitest';
import { getFieldErrors } from '../src/shared/http/api-error';
import { getErrorMessage } from '../src/shared/ui/error-message';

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
    const error = httpError(HTTP_ERROR_KIND.HTTP, 500, { code: 'E', message: 'stack trace' });
    expect(getErrorMessage(error)).toBe(
      'El servicio no está disponible en este momento. Intenta nuevamente en unos minutos.',
    );
  });

  it('shows the API message for a 4xx with the agreed body', () => {
    const error = httpError(HTTP_ERROR_KIND.HTTP, 404, {
      code: 'MOVEMENT_NOT_FOUND',
      message: 'El movimiento no existe.',
    });
    expect(getErrorMessage(error)).toBe('El movimiento no existe.');
  });

  it('falls back to a generic message for a 4xx with an unknown body', () => {
    expect(getErrorMessage(httpError(HTTP_ERROR_KIND.HTTP, 400, '<html>'))).toBe(
      'No pudimos completar la operación.',
    );
  });

  it('explains a 404 without an API message the same way as the accounts app', () => {
    expect(getErrorMessage(httpError(HTTP_ERROR_KIND.HTTP, 404))).toBe(
      'No encontramos lo que buscabas.',
    );
  });

  it('handles a missing error', () => {
    expect(getErrorMessage(undefined)).toBe('Ocurrió un error inesperado. Intenta nuevamente.');
  });
});

describe('getFieldErrors', () => {
  it('returns the field messages of a 422 body', () => {
    const error = httpError(HTTP_ERROR_KIND.HTTP, 422, {
      code: 'VALIDATION_ERROR',
      message: 'Revisa los datos.',
      fields: { amount: 'El monto debe ser mayor a cero.' },
    });
    expect(getFieldErrors(error)).toEqual({ amount: 'El monto debe ser mayor a cero.' });
  });

  it('ignores malformed fields and non-HTTP errors', () => {
    const malformed = httpError(HTTP_ERROR_KIND.HTTP, 422, {
      code: 'VALIDATION_ERROR',
      message: 'Revisa los datos.',
      fields: { amount: 42 },
    });
    expect(getFieldErrors(malformed)).toEqual({});
    expect(getFieldErrors(httpError(HTTP_ERROR_KIND.NETWORK))).toEqual({});
    expect(getFieldErrors(httpError(HTTP_ERROR_KIND.HTTP, 422, null))).toEqual({});
  });
});

import { HttpError, HTTP_ERROR_KIND } from '@fe-platform/http-client';
import { describe, expect, it } from 'vitest';
import { getErrorMessage } from '../src/shared/ui/error-messages';

describe('getErrorMessage', () => {
  it('explains a network failure', () => {
    const error = new HttpError({ kind: HTTP_ERROR_KIND.NETWORK, message: 'Failed to fetch' });
    expect(getErrorMessage(error)).toBe(
      'No pudimos conectarnos. Revisa tu conexión e intenta nuevamente.',
    );
  });

  it('explains a timeout', () => {
    const error = new HttpError({ kind: HTTP_ERROR_KIND.TIMEOUT, message: 'timeout' });
    expect(getErrorMessage(error)).toBe(
      'El servicio está tardando más de lo normal. Intenta nuevamente.',
    );
  });

  it('uses the API message of a 4xx response when it has one', () => {
    const error = new HttpError({
      kind: HTTP_ERROR_KIND.HTTP,
      status: 404,
      message: 'Not Found',
      body: { code: 'ACCOUNT_NOT_FOUND', message: 'La cuenta no existe.' },
    });
    expect(getErrorMessage(error)).toBe('La cuenta no existe.');
  });

  it('falls back to a generic 404 message when the body has no message', () => {
    const error = new HttpError({ kind: HTTP_ERROR_KIND.HTTP, status: 404, message: 'Not Found' });
    expect(getErrorMessage(error)).toBe('No encontramos lo que buscabas.');
  });

  it('falls back to a generic client error message for other 4xx without body', () => {
    const error = new HttpError({
      kind: HTTP_ERROR_KIND.HTTP,
      status: 400,
      body: 'oops',
      message: 'x',
    });
    expect(getErrorMessage(error)).toBe('No pudimos completar la operación.');
  });

  it('never shows server internals for a 5xx response', () => {
    const error = new HttpError({
      kind: HTTP_ERROR_KIND.HTTP,
      status: 503,
      message: 'Service Unavailable',
      body: { message: 'NullPointerException at line 42' },
    });
    expect(getErrorMessage(error)).toBe(
      'El servicio no está disponible en este momento. Intenta nuevamente en unos minutos.',
    );
  });

  it('explains an unreadable response', () => {
    const error = new HttpError({ kind: HTTP_ERROR_KIND.PARSE, message: 'bad json' });
    expect(getErrorMessage(error)).toBe(
      'No pudimos leer la respuesta del servicio. Intenta nuevamente.',
    );
  });

  it('explains a cancelled request', () => {
    const error = new HttpError({ kind: HTTP_ERROR_KIND.ABORTED, message: 'aborted' });
    expect(getErrorMessage(error)).toBe('La operación se canceló.');
  });

  it('uses a generic message when there is no error object', () => {
    expect(getErrorMessage(undefined)).toBe('Ocurrió un error inesperado. Intenta nuevamente.');
  });
});

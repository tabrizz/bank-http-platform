import { HTTP_ERROR_KIND, HttpError } from '@fe-platform/http-client';

export interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
}

// Promesa controlada desde el test, para decidir cuándo y cómo responde
// cada petición y así reproducir carreras sin depender de tiempos.
export function deferred<T>(): Deferred<T> {
  const handlers: Pick<Deferred<T>, 'resolve' | 'reject'> = {
    resolve: () => undefined,
    reject: () => undefined,
  };
  const promise = new Promise<T>((resolve, reject) => {
    handlers.resolve = resolve;
    handlers.reject = reject;
  });
  return { promise, ...handlers };
}

export function serverError(): HttpError {
  return new HttpError({
    kind: HTTP_ERROR_KIND.HTTP,
    status: 500,
    message: 'Request failed with status 500',
  });
}

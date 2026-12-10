import { HTTP_ERROR_KIND, type HttpError } from '@fe-platform/http-client';

/** Forma de los errores que devuelve la API, según su contrato. */
export interface ApiErrorBody {
  code: string;
  message: string;
  fields?: Record<string, string>;
}

/**
 * Lee el cuerpo de un error HTTP solo si tiene la forma acordada con la API.
 *
 * El cuerpo llega como `unknown` a propósito: un proxy o un gateway podrían
 * responder HTML o texto plano, y eso nunca debe terminar en pantalla. Por
 * eso se valida campo por campo en vez de confiar en un cast.
 */
export function getApiErrorBody(error: HttpError | undefined): ApiErrorBody | undefined {
  if (error?.kind !== HTTP_ERROR_KIND.HTTP) return undefined;
  const body: unknown = error.body;
  if (typeof body !== 'object' || body === null) return undefined;
  if (!('code' in body) || typeof body.code !== 'string') return undefined;
  if (!('message' in body) || typeof body.message !== 'string') return undefined;
  const fields = 'fields' in body ? body.fields : undefined;
  return isStringRecord(fields)
    ? { code: body.code, message: body.message, fields }
    : { code: body.code, message: body.message };
}

/**
 * Mensajes por campo que envía el backend en un 422 (por ejemplo, saldo
 * insuficiente en "amount"), listos para mostrarse junto a cada input.
 */
export function getFieldErrors(error: HttpError | undefined): Record<string, string> {
  return getApiErrorBody(error)?.fields ?? {};
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.values(value).every((item) => typeof item === 'string')
  );
}

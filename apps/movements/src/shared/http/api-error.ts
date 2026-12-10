import { HTTP_ERROR_KIND, type HttpError } from '@fe-platform/http-client';

/** Forma de los errores que devuelve la API, según su contrato. */
export interface ApiErrorBody {
  code: string;
  message: string;
  fields?: Record<string, string>;
}

/**
 * Lee el cuerpo de un error HTTP solo si tiene la forma acordada con la API.
 * El cuerpo llega como `unknown`: un proxy o un gateway podrían responder
 * HTML o texto plano, y no queremos mostrar eso en pantalla.
 */
export function getApiErrorBody(error: HttpError | undefined): ApiErrorBody | undefined {
  if (error?.kind !== HTTP_ERROR_KIND.HTTP) return undefined;
  const body: unknown = error.body;
  if (typeof body !== 'object' || body === null) return undefined;
  const { code, message, fields } = body as Record<string, unknown>;
  if (typeof code !== 'string' || typeof message !== 'string') return undefined;
  return isStringRecord(fields) ? { code, message, fields } : { code, message };
}

/** Mensajes por campo que envía el backend en un 422, listos para el formulario. */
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

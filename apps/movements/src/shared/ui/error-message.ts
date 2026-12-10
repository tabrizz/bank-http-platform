import { HTTP_ERROR_KIND, type HttpError } from '@fe-platform/http-client';
import { getApiErrorBody } from '../http/api-error';

const SERVER_ERROR_STATUS = 500;

/**
 * Traduce un `HttpError` a un mensaje para la persona usuaria.
 *
 * Gracias a que el core normaliza todo en `kind`, alcanza con un `switch`.
 * Los 5xx muestran un texto genérico a propósito: el detalle técnico del
 * servidor no le sirve a quien usa la app y podría exponer información interna.
 */
export function getErrorMessage(error: HttpError | undefined): string {
  switch (error?.kind) {
    case HTTP_ERROR_KIND.NETWORK:
      return 'No pudimos conectarnos. Revisa tu conexión.';
    case HTTP_ERROR_KIND.TIMEOUT:
      return 'El servicio tardó demasiado en responder. Intenta nuevamente.';
    case HTTP_ERROR_KIND.PARSE:
      return 'Recibimos una respuesta inesperada del servicio.';
    case HTTP_ERROR_KIND.ABORTED:
      return 'La operación se canceló.';
    case HTTP_ERROR_KIND.HTTP:
      return getHttpStatusMessage(error);
    default:
      return 'Ocurrió un error inesperado.';
  }
}

function getHttpStatusMessage(error: HttpError): string {
  if ((error.status ?? 0) >= SERVER_ERROR_STATUS) {
    return 'El servicio no está disponible en este momento. Intenta nuevamente.';
  }
  return getApiErrorBody(error)?.message ?? 'No pudimos completar la operación.';
}

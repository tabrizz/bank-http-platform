import { HTTP_ERROR_KIND, type HttpError } from '@fe-platform/http-client';
import { getApiErrorBody } from './api-error';

const SERVER_ERROR_STATUS = 500;
const NOT_FOUND_STATUS = 404;

/** Textos para la persona usuaria. Un solo lugar, para que ambas apps digan lo mismo. */
export const ERROR_MESSAGES = {
  network: 'No pudimos conectarnos. Revisa tu conexión e intenta nuevamente.',
  timeout: 'El servicio está tardando más de lo normal. Intenta nuevamente.',
  parse: 'No pudimos leer la respuesta del servicio. Intenta nuevamente.',
  aborted: 'La operación se canceló.',
  serverError:
    'El servicio no está disponible en este momento. Intenta nuevamente en unos minutos.',
  notFound: 'No encontramos lo que buscabas.',
  clientError: 'No pudimos completar la operación.',
  unknown: 'Ocurrió un error inesperado. Intenta nuevamente.',
} as const;

/**
 * Traduce un `HttpError` a un mensaje en español para la persona usuaria.
 *
 * Gracias a que la librería normaliza toda falla en un `kind`, alcanza con un
 * `switch`: acá no se inspeccionan excepciones de `fetch`. Vive en un paquete
 * compartido porque es TypeScript puro (no depende de React ni de Vue): antes
 * cada app tenía su copia y los textos ya habían empezado a divergir.
 */
export function getErrorMessage(error: HttpError | undefined): string {
  switch (error?.kind) {
    case HTTP_ERROR_KIND.NETWORK:
      return ERROR_MESSAGES.network;
    case HTTP_ERROR_KIND.TIMEOUT:
      return ERROR_MESSAGES.timeout;
    case HTTP_ERROR_KIND.PARSE:
      return ERROR_MESSAGES.parse;
    case HTTP_ERROR_KIND.ABORTED:
      return ERROR_MESSAGES.aborted;
    case HTTP_ERROR_KIND.HTTP:
      return getHttpStatusMessage(error);
    default:
      return ERROR_MESSAGES.unknown;
  }
}

/**
 * Para un 4xx, el backend explica el problema en `message` y vale la pena
 * mostrarlo. Un 5xx puede traer detalles internos (trazas, nombres de
 * tablas): nunca se muestra su cuerpo, solo un texto genérico.
 */
function getHttpStatusMessage(error: HttpError): string {
  if ((error.status ?? 0) >= SERVER_ERROR_STATUS) return ERROR_MESSAGES.serverError;
  const apiMessage = getApiErrorBody(error)?.message;
  if (apiMessage) return apiMessage;
  return error.status === NOT_FOUND_STATUS ? ERROR_MESSAGES.notFound : ERROR_MESSAGES.clientError;
}

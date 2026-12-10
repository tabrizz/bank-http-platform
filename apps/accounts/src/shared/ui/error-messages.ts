import { HTTP_ERROR_KIND, type HttpError } from '@fe-platform/http-client';

const MESSAGES = {
  network: 'No pudimos conectarnos. Revisa tu conexión e intenta nuevamente.',
  timeout: 'El servicio está tardando más de lo normal. Intenta nuevamente.',
  notFound: 'No encontramos lo que buscabas.',
  clientError: 'No pudimos completar la operación.',
  serverError:
    'El servicio no está disponible en este momento. Intenta nuevamente en unos minutos.',
  parse: 'No pudimos leer la respuesta del servicio. Intenta nuevamente.',
  aborted: 'La operación se canceló.',
  unknown: 'Ocurrió un error inesperado. Intenta nuevamente.',
} as const;

/**
 * Traduce un `HttpError` a un mensaje para la persona usuaria.
 *
 * Es el único lugar de la app que decide estos textos, así todas las
 * pantallas explican el mismo fallo con las mismas palabras. Gracias al
 * `kind` que normaliza la librería, acá no se inspeccionan excepciones de
 * `fetch`.
 */
export function getErrorMessage(error: HttpError | undefined): string {
  switch (error?.kind) {
    case HTTP_ERROR_KIND.NETWORK:
      return MESSAGES.network;
    case HTTP_ERROR_KIND.TIMEOUT:
      return MESSAGES.timeout;
    case HTTP_ERROR_KIND.PARSE:
      return MESSAGES.parse;
    case HTTP_ERROR_KIND.ABORTED:
      return MESSAGES.aborted;
    case HTTP_ERROR_KIND.HTTP:
      return getHttpStatusMessage(error.status ?? 0, error.body);
    default:
      return MESSAGES.unknown;
  }
}

/**
 * Para un 4xx el backend explica el problema en `body.message` y vale la
 * pena mostrarlo. Un 5xx puede traer detalles internos, por eso nunca se
 * muestra su cuerpo.
 */
function getHttpStatusMessage(status: number, body: unknown): string {
  if (status >= 500) return MESSAGES.serverError;
  const apiMessage = readApiMessage(body);
  if (apiMessage) return apiMessage;
  return status === 404 ? MESSAGES.notFound : MESSAGES.clientError;
}

function readApiMessage(body: unknown): string | undefined {
  if (typeof body !== 'object' || body === null || !('message' in body)) return undefined;
  return typeof body.message === 'string' && body.message !== '' ? body.message : undefined;
}

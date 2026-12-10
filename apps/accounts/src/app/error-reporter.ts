import { HTTP_ERROR_KIND, type HttpError } from '@fe-platform/http-client';

/**
 * Destino de los errores HTTP de toda la app. Se conecta en `onError` del
 * cliente, que la librería llama una vez por cada petición fallida.
 *
 * Hoy solo escribe en consola; en producción acá se enviaría el evento a la
 * herramienta de telemetría, sin tocar ningún componente.
 */
export function reportHttpError(error: HttpError): void {
  // Una cancelación es intencional (desmontaje, petición más nueva): no es un fallo.
  if (error.kind === HTTP_ERROR_KIND.ABORTED) return;
  console.warn('[http-error]', {
    kind: error.kind,
    status: error.status,
    method: error.method,
    url: error.url,
  });
}

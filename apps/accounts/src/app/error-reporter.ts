import type { HttpError } from '@fe-platform/http-client';

/**
 * Destino de los errores HTTP de toda la app. Se conecta en `onError` del
 * cliente, que la librería llama una vez por cada petición fallida.
 *
 * Hoy solo escribe en consola; en producción acá se enviaría el evento a la
 * herramienta de telemetría, sin tocar ningún componente. Las cancelaciones
 * no llegan acá: la librería no llama a `onError` cuando una petición se aborta.
 */
export function reportHttpError(error: HttpError): void {
  console.warn('[http-error]', {
    kind: error.kind,
    status: error.status,
    method: error.method,
    url: error.url,
  });
}

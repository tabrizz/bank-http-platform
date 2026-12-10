import type { HttpError } from '@fe-platform/http-client';

/**
 * Punto único donde la app reporta los errores HTTP.
 *
 * Hoy solo escribe en consola. En producción acá se conectaría la
 * herramienta de telemetría (Sentry, Datadog, etc.) sin tocar ningún
 * componente, porque todos los errores pasan por el `onError` del cliente.
 * Se registra el tipo, el status y la URL, nunca el cuerpo: podría
 * contener datos del cliente.
 */
export function reportHttpError(error: HttpError): void {
  console.warn('[http-error]', {
    kind: error.kind,
    status: error.status,
    method: error.method,
    url: error.url,
  });
}

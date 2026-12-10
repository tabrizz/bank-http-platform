import { createHttpClient, type HttpClient } from '@fe-platform/http-client';
import { reportHttpError } from './error-reporter';

/** Tiempo máximo por petición. Alcanza para la opción "Respuesta lenta" de los mocks (2,5 s). */
const REQUEST_TIMEOUT_MS = 8000;

/**
 * Crea el único cliente HTTP de la app. Toda la configuración transversal
 * vive acá: encabezados comunes, timeout, reintentos y el reporte de errores.
 *
 * Los reintentos solo se aplican a métodos idempotentes (el core lo decide),
 * así registrar un movimiento nunca se envía dos veces por un reintento.
 */
export function createAppHttpClient(baseUrl: string): HttpClient {
  return createHttpClient({
    baseUrl,
    headers: { 'X-Channel': 'web' },
    timeoutMs: REQUEST_TIMEOUT_MS,
    retry: { attempts: 2, delayMs: 300 },
    onError: reportHttpError,
  });
}

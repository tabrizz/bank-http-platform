import { createHttpClient, type HttpClient } from '@fe-platform/http-client';
import { reportHttpError } from './error-reporter';

/**
 * Prefijo de la API; en desarrollo lo atiende el Service Worker de MSW.
 * Se cambia con `VITE_API_BASE_URL` para apuntar a otra API sin tocar código.
 */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

/**
 * Crea el único cliente HTTP de la app. Acá vive toda la configuración
 * transversal (URL base, encabezados, timeout, reintentos y manejo central
 * de errores), y las features la reciben ya resuelta por contexto.
 *
 * @param baseUrl URL base del servicio. Los tests pasan una absoluta porque
 * en Node no hay un origen contra el cual resolver `/api`.
 */
export function createAppHttpClient(baseUrl: string = API_BASE_URL): HttpClient {
  return createHttpClient({
    baseUrl,
    headers: { 'X-Channel': 'web' },
    timeoutMs: 8000,
    // La librería solo reintenta GET, PUT y DELETE, y solo ante fallos
    // transitorios (red, timeout, 408, 429, 502-504).
    retry: { attempts: 2, delayMs: 300 },
    onError: reportHttpError,
  });
}

import { setupWorker } from 'msw/browser';
import { createHandlers, type MockHandlersOptions } from './handlers';

/**
 * Arranca el Service Worker de MSW en el navegador. Las peticiones que no
 * son de la API (scripts, estilos, imágenes) pasan directo a la red.
 *
 * Requiere `mockServiceWorker.js` en la carpeta `public` de la app
 * (se genera con `msw init public`).
 */
export async function startMockWorker(options: MockHandlersOptions = {}): Promise<void> {
  const worker = setupWorker(...createHandlers(options));
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
}

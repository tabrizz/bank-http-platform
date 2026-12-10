import { setupServer, type SetupServer } from 'msw/node';
import { createHandlers, type MockHandlersOptions } from './handlers';

/**
 * Servidor de MSW para tests en Node. Por defecto no simula latencia,
 * así los tests corren rápido.
 */
export function createMockServer(options: MockHandlersOptions = {}): SetupServer {
  return setupServer(...createHandlers({ latencyMs: 0, ...options }));
}

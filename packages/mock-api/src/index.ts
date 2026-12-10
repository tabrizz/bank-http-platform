// Punto de entrada común (sin dependencias de Node ni del navegador).
// Para arrancar el mock usa `@fe-platform/mock-api/node` en tests y
// `@fe-platform/mock-api/browser` en la app.
export { createHandlers, DEFAULT_BASE_URL, type MockHandlersOptions } from './handlers';
export { createMockDb, type CreateMovementResult, type MockDb } from './db';
export { ACCOUNTS, MOVEMENTS } from './fixtures';
export {
  getScenario,
  MOCK_SCENARIO,
  setScenario,
  SLOW_LATENCY_MS,
  type MockScenario,
} from './scenario';
export * from './types';

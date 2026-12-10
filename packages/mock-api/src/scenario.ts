/**
 * Escenarios para forzar estados de la UI durante una demo o un test.
 * Sin esto, ver el estado de error obliga a apagar el wifi.
 */
export const MOCK_SCENARIO = {
  /** Respuestas normales con una latencia corta. */
  NORMAL: 'normal',
  /** Latencia alta, para ver los estados de carga con calma. */
  SLOW: 'slow',
  /** Todas las peticiones responden 500. */
  SERVER_ERROR: 'server-error',
  /** Todas las peticiones fallan a nivel de red. */
  NETWORK_ERROR: 'network-error',
} as const;

export type MockScenario = (typeof MOCK_SCENARIO)[keyof typeof MOCK_SCENARIO];

export const SLOW_LATENCY_MS = 2500;

let current: MockScenario = MOCK_SCENARIO.NORMAL;

export function getScenario(): MockScenario {
  return current;
}

export function setScenario(scenario: MockScenario): void {
  current = scenario;
}

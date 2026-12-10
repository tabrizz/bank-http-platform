import { delay, http, HttpResponse, type HttpResponseResolver, type RequestHandler } from 'msw';
import { createMockDb, type MockDb } from './db';
import { getScenario, MOCK_SCENARIO, SLOW_LATENCY_MS } from './scenario';
import type { ApiErrorBody } from './types';

export interface MockHandlersOptions {
  /** Prefijo de las rutas. Debe coincidir con el `baseUrl` del cliente HTTP. */
  baseUrl?: string;
  /** Latencia simulada en el escenario normal. En tests conviene 0. */
  latencyMs?: number;
  /** Base de datos a usar; por defecto se crea una nueva. */
  db?: MockDb;
}

export const DEFAULT_BASE_URL = '/api';

/**
 * Crea los handlers de MSW que simulan la API bancaria:
 *
 * - `GET    {base}/accounts`
 * - `GET    {base}/accounts/:accountId`
 * - `GET    {base}/movements?accountId=`
 * - `GET    {base}/movements/:movementId`
 * - `POST   {base}/movements`
 *
 * Los mismos handlers sirven en el navegador (Service Worker) y en Node
 * (tests), así que la app y sus pruebas hablan con el mismo "backend".
 */
export function createHandlers(options: MockHandlersOptions = {}): RequestHandler[] {
  const base = options.baseUrl ?? DEFAULT_BASE_URL;
  const latencyMs = options.latencyMs ?? 400;
  const db = options.db ?? createMockDb();

  /**
   * Envuelve cada resolver para aplicar la latencia y el escenario activo.
   * Así los escenarios afectan a todos los endpoints sin repetir código.
   */
  function withScenario<TParams extends Record<string, string>>(
    resolver: HttpResponseResolver<TParams>,
  ): HttpResponseResolver<TParams> {
    return async (info) => {
      const scenario = getScenario();
      await delay(scenario === MOCK_SCENARIO.SLOW ? SLOW_LATENCY_MS : latencyMs);
      if (scenario === MOCK_SCENARIO.NETWORK_ERROR) return HttpResponse.error();
      if (scenario === MOCK_SCENARIO.SERVER_ERROR) {
        return errorResponse(500, {
          code: 'INTERNAL_ERROR',
          message: 'El servicio no está disponible. Intenta nuevamente.',
        });
      }
      return resolver(info);
    };
  }

  return [
    http.get(
      `${base}/accounts`,
      withScenario(() => HttpResponse.json(db.listAccounts())),
    ),

    http.get<{ accountId: string }>(
      `${base}/accounts/:accountId`,
      withScenario(({ params }) => {
        const account = db.findAccount(params.accountId);
        return account
          ? HttpResponse.json(account)
          : errorResponse(404, { code: 'ACCOUNT_NOT_FOUND', message: 'La cuenta no existe.' });
      }),
    ),

    http.get(
      `${base}/movements`,
      withScenario(({ request }) => {
        const accountId = new URL(request.url).searchParams.get('accountId') ?? undefined;
        return HttpResponse.json(db.listMovements(accountId));
      }),
    ),

    http.get<{ movementId: string }>(
      `${base}/movements/:movementId`,
      withScenario(({ params }) => {
        const movement = db.findMovement(params.movementId);
        return movement
          ? HttpResponse.json(movement)
          : errorResponse(404, {
              code: 'MOVEMENT_NOT_FOUND',
              message: 'El movimiento no existe.',
            });
      }),
    ),

    http.post(
      `${base}/movements`,
      withScenario(async ({ request }) => {
        const body: unknown = await request.json().catch(() => undefined);
        const result = db.createMovement(body);
        return result.ok
          ? HttpResponse.json(result.movement, { status: 201 })
          : errorResponse(result.status, result.error);
      }),
    ),
  ];
}

function errorResponse(status: number, body: ApiErrorBody): Response {
  return HttpResponse.json(body, { status });
}

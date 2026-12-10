# @fe-platform/mock-api

API bancaria simulada con [MSW](https://mswjs.io/) y una base de datos en memoria. Las dos apps de referencia la usan en el navegador, y sus tests la usan en Node. Así la app y sus pruebas hablan con el mismo "backend". Es un paquete privado del monorepo: no se publica.

Todos los datos son ficticios.

## Endpoints

Las rutas cuelgan de `baseUrl` (por defecto `/api`), que debe coincidir con la `baseUrl` del cliente HTTP.

| Método | Ruta                     | Respuesta                                                                                                      |
| ------ | ------------------------ | -------------------------------------------------------------------------------------------------------------- |
| GET    | `/accounts`              | `200` con la lista de cuentas.                                                                                 |
| GET    | `/accounts/:accountId`   | `200` con la cuenta, o `404` `ACCOUNT_NOT_FOUND`.                                                              |
| GET    | `/movements?accountId=`  | `200` con los movimientos, del más reciente al más antiguo. `accountId` es opcional.                           |
| GET    | `/movements/:movementId` | `200` con el movimiento, o `404` `MOVEMENT_NOT_FOUND`.                                                         |
| POST   | `/movements`             | `201` con el movimiento creado; `422` `VALIDATION_ERROR` o `INSUFFICIENT_FUNDS`; `404` si la cuenta no existe. |

Los errores siguen la forma `{ code, message, fields? }`. `fields` trae un mensaje por campo en los `422`. Registrar un movimiento actualiza el saldo de la cuenta.

## Escenarios

Fuerzan un comportamiento en todos los endpoints para mostrar los estados de carga y error sin desconectar la red.

| Escenario       | Constante                     | Efecto                                                                       |
| --------------- | ----------------------------- | ---------------------------------------------------------------------------- |
| `normal`        | `MOCK_SCENARIO.NORMAL`        | Respuestas normales con latencia corta (400 ms en el navegador, 0 en tests). |
| `slow`          | `MOCK_SCENARIO.SLOW`          | 2500 ms de latencia (`SLOW_LATENCY_MS`).                                     |
| `server-error`  | `MOCK_SCENARIO.SERVER_ERROR`  | Todas las peticiones responden `500`.                                        |
| `network-error` | `MOCK_SCENARIO.NETWORK_ERROR` | Todas las peticiones fallan a nivel de red.                                  |

Se cambian con `setScenario(...)` y se leen con `getScenario()`. En las apps lo hace la barra "Modo demostración", con el selector "Simular respuesta".

## Uso en el navegador

```ts
// main.ts: arrancar el worker antes de montar la app
const { startMockWorker } = await import('@fe-platform/mock-api/browser');
await startMockWorker({ baseUrl: '/api' });
```

Requiere `public/mockServiceWorker.js` en la app; se genera con `pnpm exec msw init public`. El import dinámico deja MSW fuera del bundle principal.

## Uso en tests

```ts
import { createHttpClient } from '@fe-platform/http-client';
import { createMockDb, MOCK_SCENARIO, setScenario } from '@fe-platform/mock-api';
import { createMockServer } from '@fe-platform/mock-api/node';
import { afterAll, afterEach, beforeAll } from 'vitest';

// En Node `fetch` necesita una URL absoluta.
const BASE_URL = 'http://localhost/api';
const db = createMockDb();
const server = createMockServer({ baseUrl: BASE_URL, db });
const api = createHttpClient({ baseUrl: BASE_URL });

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  db.reset();
  setScenario(MOCK_SCENARIO.NORMAL);
});
afterAll(() => server.close());
```

`createMockServer` no simula latencia por defecto. `onUnhandledFrame: 'error'` hace fallar el test si una petición no tiene handler.

## Exportaciones

| Entrada                         | Exporta                                                                                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@fe-platform/mock-api`         | `createHandlers`, `createMockDb`, `ACCOUNTS`, `MOVEMENTS`, escenarios y tipos del contrato (`Account`, `Movement`, `CreateMovementInput`, `ApiErrorBody`...). |
| `@fe-platform/mock-api/browser` | `startMockWorker(options?)`                                                                                                                                   |
| `@fe-platform/mock-api/node`    | `createMockServer(options?)`                                                                                                                                  |

Opciones (`MockHandlersOptions`): `baseUrl`, `latencyMs` y `db`.

## Tests

```bash
pnpm --filter @fe-platform/mock-api test
```

Los tests usan el cliente real del núcleo, así que también validan que el contrato encaja con lo que consumen las apps.

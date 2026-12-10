# @fe-platform/http-client

Cliente HTTP en TypeScript, sin dependencias y sin atarse a ningún framework. Hace peticiones GET, POST, PUT y DELETE con respuestas tipadas, convierte cualquier falla en un único `HttpError` y ofrece un store observable para manejar los estados de carga.

React y Vue lo usan a través de sus adaptadores: [`@fe-platform/http-client-react`](../http-client-react/README.md) y [`@fe-platform/http-client-vue`](../http-client-vue/README.md). Para JavaScript sin framework, o cualquier otro entorno con `fetch`, se usa directamente.

## Contenido

- [Instalación](#instalación)
- [Uso rápido](#uso-rápido)
- [Configuración](#configuración)
- [Peticiones](#peticiones)
- [Interceptores y `extend()`](#interceptores-y-extend)
- [Manejo de errores](#manejo-de-errores)
- [Timeout, reintentos y cancelación](#timeout-reintentos-y-cancelación)
- [Estados de carga sin framework: `createRequestStore`](#estados-de-carga-sin-framework-createrequeststore)
- [Compatibilidad](#compatibilidad)
- [Versionamiento](#versionamiento)

## Instalación

```bash
pnpm add @fe-platform/http-client
```

> **Hoy no hay paquetes publicados en un registro.** El distribuible es el `.tgz` que genera el job `package` del CI (artifact `packages`) o `pnpm pack:packages` en local. Mientras no exista un registro (npm o uno privado de la organización), se instala desde el archivo:
>
> ```bash
> pnpm add ./fe-platform-http-client-0.1.0.tgz
> ```

El paquete se publica en ESM y CJS e incluye sus tipos. No tiene dependencias de runtime.

## Uso rápido

```ts
import { createHttpClient, isHttpError } from '@fe-platform/http-client';

interface Account {
  id: string;
  alias: string;
  balance: number;
}

const api = createHttpClient({
  baseUrl: 'https://api.example.test/v1',
  headers: { 'X-Channel': 'web' },
});

try {
  const { data } = await api.get<Account[]>('/accounts');
  console.log(data[0]?.alias);
} catch (error) {
  if (isHttpError(error)) console.error(error.kind, error.status);
}
```

Cree el cliente una sola vez por servicio y compártalo en toda la aplicación. En React y Vue eso lo resuelven el provider y el plugin de cada adaptador.

## Configuración

### `HttpClientConfig`

Se pasa a `createHttpClient(config)`.

| Campo          | Tipo                         | Por defecto                          | Descripción                                                                                                                            |
| -------------- | ---------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `baseUrl`      | `string`                     | obligatorio                          | URL base del servicio. Se une con la ruta sin duplicar barras: `https://api.test/v1/` + `/accounts` da `https://api.test/v1/accounts`. |
| `headers`      | `Record<string, string>`     | ninguno                              | Encabezados que viajan en todas las peticiones.                                                                                        |
| `timeoutMs`    | `number`                     | `10000` (`DEFAULT_TIMEOUT_MS`)       | Tiempo máximo de cada intento antes de abortarlo.                                                                                      |
| `retry`        | `RetryPolicy`                | sin reintentos                       | Política de reintentos. Solo se aplica a GET, PUT y DELETE.                                                                            |
| `interceptors` | `{ request?, response? }`    | ninguno                              | Funciones que modifican la petición antes de enviarla o la respuesta antes de procesarla.                                              |
| `onError`      | `(error: HttpError) => void` | ninguno                              | Punto central de manejo de errores. Se llama una vez por cada llamada que falla, salvo las cancelaciones.                              |
| `fetch`        | `typeof fetch`               | `globalThis.fetch`, en cada petición | Implementación de `fetch` a usar. Útil en tests o en SSR.                                                                              |

### `RequestOptions`

Segundo argumento de `get` y `delete`, tercero de `post` y `put`. Lo que se define aquí tiene prioridad sobre la configuración del cliente.

| Campo       | Tipo                                                               | Descripción                                                                             |
| ----------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| `headers`   | `Record<string, string>`                                           | Encabezados de esta petición. Si repiten un nombre del cliente, gana el de la petición. |
| `params`    | `Record<string, string \| number>`                                 | Valores para los segmentos `:nombre` de la ruta. Se codifican con `encodeURIComponent`. |
| `query`     | `Record<string, string \| number \| boolean \| null \| undefined>` | Query string. Las claves con `null` o `undefined` se omiten.                            |
| `signal`    | `AbortSignal`                                                      | Señal para cancelar la petición.                                                        |
| `timeoutMs` | `number`                                                           | Reemplaza el timeout del cliente para esta llamada.                                     |
| `retry`     | `RetryPolicy`                                                      | Reemplaza la política del cliente. Se ignora en POST.                                   |

`request(method, path, options)` acepta además `body` (`RequestOptionsWithBody`).

### `RetryPolicy`

| Campo      | Tipo     | Descripción                                                |
| ---------- | -------- | ---------------------------------------------------------- |
| `attempts` | `number` | Reintentos adicionales después del primer intento.         |
| `delayMs`  | `number` | Espera antes del primer reintento. Se duplica en cada uno. |

### Comportamiento por defecto

| Aspecto            | Qué hace el cliente                                                                                                                                                                       |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Accept`           | Agrega `Accept: application/json` si no se definió otro.                                                                                                                                  |
| Cuerpo             | Los objetos se envían como JSON y se agrega `Content-Type: application/json` si falta. `string`, `FormData`, `Blob`, `URLSearchParams`, `ArrayBuffer` y vistas tipadas pasan sin cambios. |
| Lectura del cuerpo | `204` o cuerpo vacío da `undefined`. Si el `Content-Type` contiene `json`, se parsea; si no, se devuelve el texto.                                                                        |
| Respuesta          | `HttpResponse<TData>` con `data`, `status` y `headers`.                                                                                                                                   |

## Peticiones

| Método                         | Firma                                                      |
| ------------------------------ | ---------------------------------------------------------- |
| `get<TData>`                   | `(path, options?) => Promise<HttpResponse<TData>>`         |
| `post<TData, TBody = unknown>` | `(path, body?, options?) => Promise<HttpResponse<TData>>`  |
| `put<TData, TBody = unknown>`  | `(path, body?, options?) => Promise<HttpResponse<TData>>`  |
| `delete<TData = undefined>`    | `(path, options?) => Promise<HttpResponse<TData>>`         |
| `request<TData>`               | `(method, path, options?) => Promise<HttpResponse<TData>>` |
| `extend`                       | `(overrides: Partial<HttpClientConfig>) => HttpClient`     |

El genérico `TData` tipa `response.data`. La librería no valida el cuerpo en runtime: el tipo describe el contrato que se espera del servicio.

```ts
interface Movement {
  id: string;
  accountId: string;
  amount: number;
  description: string;
}

interface NewMovement {
  accountId: string;
  type: 'credit' | 'debit';
  amount: number;
  description: string;
}

// GET con parámetro de ruta
const { data: movement } = await api.get<Movement>('/movements/:movementId', {
  params: { movementId: 'MOV-001' },
});

// GET con query string; accountId undefined no se envía
const accountId: string | undefined = undefined;
const { data: movements } = await api.get<Movement[]>('/movements', {
  query: { accountId, page: 1 },
});

// POST con cuerpo tipado
const created = await api.post<Movement, NewMovement>('/movements', {
  accountId: 'ACC-001',
  type: 'debit',
  amount: 50,
  description: 'Pago de servicios',
});
console.log(created.status); // 201

// PUT y DELETE
await api.put<Movement>(
  '/movements/:id',
  { description: 'Pago de luz' },
  { params: { id: 'MOV-001' } },
);
await api.delete('/movements/:id', { params: { id: 'MOV-001' } });

// Encabezados de una sola petición
await api.get<Movement[]>('/movements', { headers: { 'X-Request-Id': crypto.randomUUID() } });
```

Si a la ruta le falta un parámetro, la promesa se rechaza con un `TypeError` (`Missing value for path parameter ":id"...`) antes de enviar nada. Es un error de programación, no de red, así que no se reintenta, no pasa por `onError` ni se convierte en `HttpError`.

Lo mismo vale para cualquier otro error de programación: un interceptor que lanza una excepción o un `body` que no se puede serializar (por ejemplo, con una referencia circular). Esos errores salen tal cual. Solo las fallas del `fetch` y de la lectura del cuerpo se convierten en `HttpError` de tipo `network`, `timeout` o `aborted`.

## Interceptores y `extend()`

Los interceptores de petición reciben un `RequestContext` (`method`, `url`, `headers` como objeto `Headers` y `body`) y devuelven el contexto, de forma síncrona o con una promesa. Corren en el orden en que se declaran y otra vez en cada reintento, así que un token que se renovó entre intentos se toma en el siguiente.

```ts
import { createHttpClient, type RequestInterceptor } from '@fe-platform/http-client';

declare function getAccessToken(): Promise<string>;

const withAuth: RequestInterceptor = async (context) => {
  context.headers.set('Authorization', `Bearer ${await getAccessToken()}`);
  return context;
};

const api = createHttpClient({
  baseUrl: 'https://api.example.test/v1',
  interceptors: {
    request: [withAuth],
    response: [
      (response, context) => {
        if (response.status === 401) console.warn('Sesión vencida en', context.url);
        return response;
      },
    ],
  },
});
```

`extend(overrides)` crea un cliente nuevo a partir del actual. Los encabezados se combinan sin distinguir mayúsculas (`authorization` en el hijo reemplaza a `Authorization` del padre, no se envían los dos), los interceptores se acumulan (primero los del padre) y el resto de campos se reemplaza. Un equipo puede derivar su cliente sin perder la autenticación que configuró la plataforma:

```ts
const paymentsApi = api.extend({
  baseUrl: 'https://api.example.test/payments',
  headers: { 'X-Team': 'payments' },
  timeoutMs: 5000,
});
```

## Manejo de errores

Toda falla del servicio (red, timeout, cancelación, status no 2xx o cuerpo ilegible) sale como `HttpError`; los errores de programación del consumidor salen tal cual (ver más arriba). Ya no hace falta distinguir un `TypeError` de red, una `DOMException` de cancelación o un 500 que `fetch` no rechaza.

| `kind`    | Cuándo ocurre                                            | `status`    | `body`                         |
| --------- | -------------------------------------------------------- | ----------- | ------------------------------ |
| `http`    | El servidor respondió fuera del rango 2xx.               | el status   | cuerpo parseado (JSON o texto) |
| `network` | No hubo respuesta: sin conexión, DNS, CORS bloqueado.    | `undefined` | `undefined`                    |
| `timeout` | Se superó `timeoutMs`.                                   | `undefined` | `undefined`                    |
| `aborted` | La petición se canceló con un `AbortSignal`.             | `undefined` | `undefined`                    |
| `parse`   | Respuesta 2xx con `Content-Type` JSON y cuerpo inválido. | el status   | texto crudo                    |

`HttpError` también expone `method`, `url`, `message` y `cause` (la excepción original). Las constantes están en `HTTP_ERROR_KIND`:

```ts
import { HTTP_ERROR_KIND, isHttpError } from '@fe-platform/http-client';

function toUserMessage(error: unknown): string {
  if (!isHttpError(error)) return 'Ocurrió un error inesperado.';
  switch (error.kind) {
    case HTTP_ERROR_KIND.HTTP:
      return error.status === 404
        ? 'No encontramos el recurso.'
        : 'No pudimos procesar la solicitud.';
    case HTTP_ERROR_KIND.NETWORK:
      return 'Revisa tu conexión.';
    case HTTP_ERROR_KIND.TIMEOUT:
      return 'El servicio tardó demasiado.';
    case HTTP_ERROR_KIND.ABORTED:
      return 'La solicitud fue cancelada.';
    case HTTP_ERROR_KIND.PARSE:
      return 'Recibimos una respuesta que no pudimos leer.';
  }
}
```

Use `isHttpError` en vez de `instanceof`: también reconoce el error si en el bundle conviven dos copias del paquete. `toHttpError(unknown)` convierte cualquier excepción en `HttpError` con la misma clasificación.

### `onError` centralizado

```ts
import { createHttpClient } from '@fe-platform/http-client';

const api = createHttpClient({
  baseUrl: 'https://api.example.test/v1',
  onError(error) {
    // Telemetría, o cerrar la sesión ante un 401.
    console.warn('[http-error]', error.kind, error.status, error.method, error.url);
  },
});
```

`onError` se llama una vez por llamada fallida, después de agotar los reintentos, y antes de que la promesa se rechace. Las cancelaciones (`aborted`) no se notifican porque son intencionales. El error se relanza siempre: `onError` sirve para observar, no para recuperarse.

## Timeout, reintentos y cancelación

| Regla                 | Valor                                                              |
| --------------------- | ------------------------------------------------------------------ |
| Timeout               | `timeoutMs` por intento; 10 000 ms por defecto.                    |
| Métodos reintentables | GET, PUT y DELETE. POST nunca se reintenta.                        |
| Fallas reintentables  | `network`, `timeout` y `http` con status 408, 429, 502, 503 o 504. |
| No se reintenta       | Otros 4xx, 500, `parse` y `aborted`.                               |
| Espera                | Backoff exponencial: `delayMs`, `2 × delayMs`, `4 × delayMs`...    |

POST queda fuera porque repetirlo puede duplicar una operación, por ejemplo registrar dos veces el mismo movimiento. El cliente no lee el encabezado `Retry-After` ni agrega jitter.

```ts
import { createHttpClient } from '@fe-platform/http-client';

const api = createHttpClient({
  baseUrl: 'https://api.example.test/v1',
  timeoutMs: 8000,
  retry: { attempts: 2, delayMs: 300 }, // hasta 3 intentos: espera 300 ms y luego 600 ms
});

// Cancelación manual
const controller = new AbortController();
const pending = api.get<Movement[]>('/movements', { signal: controller.signal });
controller.abort(); // pending se rechaza con kind 'aborted'
```

La señal del consumidor se combina con el timeout: la que dispare primero aborta la petición. Si se cancela durante la espera entre reintentos, el ciclo se corta de inmediato. Cualquier cancelación del consumidor se reporta como `aborted`, también si se llama a `abort(motivo)` con un motivo propio, y nunca dispara `onError`.

## Estados de carga sin framework: `createRequestStore`

`createRequestStore(executor, options?)` maneja el ciclo `idle → loading → success | error` de una petición. Los adaptadores de React y Vue están construidos sobre él, así que el comportamiento es el mismo en cualquier framework.

```ts
import { createHttpClient, createRequestStore, REQUEST_STATUS } from '@fe-platform/http-client';

const api = createHttpClient({ baseUrl: '/api' });

const movementsStore = createRequestStore((signal, accountId: string) =>
  api.get<Movement[]>('/movements', { signal, query: { accountId } }).then((r) => r.data),
);

const list = document.querySelector('#movements')!;

const unsubscribe = movementsStore.subscribe(() => {
  const { status, data, error } = movementsStore.getState();
  if (status === REQUEST_STATUS.LOADING) list.textContent = 'Cargando...';
  else if (status === REQUEST_STATUS.ERROR) list.textContent = `Error: ${error?.kind}`;
  else if (data) list.textContent = data.map((m) => m.description).join(', ');
});

await movementsStore.execute('ACC-001');
// Si se llama otra vez antes de que termine, la petición anterior se aborta.
void movementsStore.execute('ACC-002');

// Al salir de la pantalla:
movementsStore.abort();
unsubscribe();
```

| Miembro            | Descripción                                                                                               |
| ------------------ | --------------------------------------------------------------------------------------------------------- |
| `getState()`       | Estado actual `{ status, data, error }`. La referencia solo cambia cuando cambia el estado.               |
| `subscribe(fn)`    | Registra un listener y devuelve la función para desuscribirlo.                                            |
| `execute(...args)` | Lanza el executor con una señal nueva. Nunca rechaza: devuelve el estado final.                           |
| `abort()`          | Cancela la petición en curso y vuelve al último estado conocido (`success` si había datos, si no `idle`). |
| `reset()`          | Cancela y vuelve al estado inicial.                                                                       |

| Opción        | Descripción                                          |
| ------------- | ---------------------------------------------------- |
| `initialData` | Dato inicial. Con él, el store arranca en `success`. |

Reglas del store:

- **Gana la última petición.** Un `execute` nuevo aborta el anterior y descarta su resultado, aunque el executor ignore la señal.
- **El dato previo se conserva mientras recarga.** En `loading`, `data` sigue teniendo el último valor, salvo que el último resultado haya sido un error: en ese caso la nueva carga arranca con `data: undefined`, para que un "Reintentar" no haga reaparecer datos desactualizados.
- **Cancelar no es un error.** Una petición abortada nunca deja el store en `error`.
- Si el executor lanza algo que no es `HttpError`, se convierte con `toHttpError` (un `Error` común queda como `network`).

## API pública

Solo lo que exporta `src/index.ts` forma parte del contrato:

| Tipo       | Exportaciones                                                                                                                                                                                                                                                                                                                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Funciones  | `createHttpClient`, `createRequestStore`, `isHttpError`, `toHttpError`                                                                                                                                                                                                                                                                                                                               |
| Clases     | `HttpError`                                                                                                                                                                                                                                                                                                                                                                                          |
| Constantes | `HTTP_METHOD`, `HTTP_ERROR_KIND`, `REQUEST_STATUS`, `DEFAULT_TIMEOUT_MS`                                                                                                                                                                                                                                                                                                                             |
| Tipos      | `HttpClient`, `HttpClientConfig`, `HttpResponse`, `RequestOptions`, `RequestOptionsWithBody`, `RetryPolicy`, `Interceptors`, `RequestInterceptor`, `ResponseInterceptor`, `RequestContext`, `HeadersRecord`, `PathParams`, `QueryParams`, `QueryValue`, `HttpMethod`, `HttpErrorKind`, `HttpErrorDetails`, `RequestStatus`, `RequestState`, `RequestStore`, `RequestStoreOptions`, `RequestExecutor` |

## Compatibilidad

| Entorno     | Requisito                                                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Node        | `>= 20.19`                                                                                                                     |
| Navegadores | Con `fetch`, `AbortSignal.timeout` y `AbortSignal.any`. Esta última marca el piso: Chrome/Edge 116, Firefox 124 y Safari 17.4. |
| Módulos     | ESM (`import`) y CJS (`require`), con tipos para ambos. `sideEffects: false` permite tree-shaking.                             |
| TypeScript  | Tipos incluidos; el paquete se compila con TypeScript 6.0 en modo estricto.                                                    |

## Versionamiento

El paquete sigue SemVer y se versiona con Changesets. Mientras esté en `0.x`, un rango `^0.1.0` solo acepta parches. La política completa, con qué cuenta como patch, minor o major, está en el [README raíz](../../README.md#estrategia-de-evolución-y-versionamiento).

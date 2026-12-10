# Frontend Platform HTTP

Librería HTTP en TypeScript, independiente de frameworks, con adaptadores para React y Vue y dos aplicaciones de referencia que la consumen como dependencia.

## Qué problema resuelve

Cuando cada equipo de frontend escribe su propio cliente HTTP, terminan con varias versiones de lo mismo: cómo se arma la URL, qué encabezados se envían, cómo se distingue un error de red de un 500, cuándo reintentar y cómo mostrar "cargando". Cada versión falla de forma distinta y cada mejora hay que repetirla en todos los proyectos.

Este monorepo centraliza esa parte en un paquete versionado:

- **`@fe-platform/http-client`**: GET, POST, PUT y DELETE con respuestas tipadas, configuración de URL base y encabezados, un único `HttpError` con `kind`, `onError` centralizado, timeout, reintentos seguros y un store observable para los estados de carga.
- **Adaptadores** finos para React (hooks) y Vue (composables) sobre ese store.
- **Dos consumidores**: Cuentas en React y Movimientos en Vue 3, que instalan la librería como cualquier otro equipo.

## Inicio rápido

Requisitos: Node **22.18 o superior** (o 24.11+; `.nvmrc` fija la 24) y pnpm 12. Ese mínimo lo impone el tooling de desarrollo (tsdown y Vitest) y el CI lo prueba en cada push. La librería publicada es más permisiva: funciona desde Node 20.19 (`engines` de cada paquete). La versión exacta de pnpm está fijada en `packageManager`; con Corepack se activa sola:

```bash
corepack enable          # si su Node no incluye Corepack: npm i -g corepack
pnpm install             # instala el workspace y los hooks de git
pnpm build               # compila las librerías (ESM + CJS + tipos)
pnpm test                # todos los tests del monorepo
```

Durante `pnpm build`, tsdown muestra `WARN We recommend using the ESM format instead of CommonJS.` por cada librería. Es esperado: se publica también CJS a propósito para equipos con tooling CommonJS (ver [ADR-06](#adr-06-publicar-esm--cjs-con-tsdown-validado-con-publint-y-attw)).

Para levantar las dos apps con un solo comando:

```bash
pnpm dev                 # compila las librerías y levanta las dos apps en paralelo
```

| App         | Framework | URL                   |
| ----------- | --------- | --------------------- |
| Cuentas     | React     | http://localhost:5173 |
| Movimientos | Vue 3     | http://localhost:5174 |

Son **dos aplicaciones independientes**, como las de dos equipos distintos: cada una tiene su propio build, su puerto y su `package.json`, y ambas instalan la librería como dependencia. Por eso no comparten router ni menú; el encabezado de cada una tiene un link discreto a la otra ("Ver movimientos" / "Ver cuentas").

Para levantar solo una (las apps consumen las librerías desde `dist/`, así que primero va `pnpm build`):

```bash
pnpm --filter @fe-platform/accounts-app dev     # Cuentas (React):     http://localhost:5173
pnpm --filter @fe-platform/movements-app dev    # Movimientos (Vue):   http://localhost:5174
```

Las apps arrancan con una API simulada (MSW): no hace falta backend, base de datos ni ningún archivo `.env`.

#### Probar los estados de carga y error

Arriba de cada app hay una barra **"Modo demostración"** con el selector **"Simular respuesta"**, que cambia cómo responde la API simulada. Al recargar la página vuelve a **Normal**. Las dos apps lo aplican distinto, a propósito, para mostrar los dos casos:

- **Cuentas:** el cambio aplica a la **próxima consulta**; hay que pulsar "Recargar" o abrir un detalle.
- **Movimientos:** al cambiar la opción, la pantalla vuelve a cargarse desde cero en el momento.

| Opción                 | Qué hace la API simulada | Cómo verlo                                                                                                                                                                                                                                         |
| ---------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Normal                 | Responde en ~400 ms      | —                                                                                                                                                                                                                                                  |
| Respuesta lenta        | Tarda 2,5 s              | En Cuentas, "Recargar" muestra "Actualizando cuentas…" con la lista atenuada, y abrir un detalle muestra el esqueleto. En Movimientos, al elegirla se ve el esqueleto del listado; después, cambiar el filtro muestra "Actualizando movimientos…". |
| Servicio no disponible | Responde 500             | En Cuentas, pulsar "Recargar" o abrir un detalle; en Movimientos se ve al elegirlo. Mensaje de error con botón "Reintentar".                                                                                                                       |
| Sin conexión           | Simula una caída de red  | Igual que el anterior, con el mensaje "No pudimos conectarnos…".                                                                                                                                                                                   |

**Carga inicial vs. actualización.** Las dos apps distinguen dos situaciones:

- **Todavía no hay datos** (primera carga, abrir un detalle): se muestra un esqueleto con la misma forma que el contenido (en Cuentas, la grilla de tarjetas), para que la pantalla no salte cuando llegan los datos.
- **Ya hay datos y se actualizan** ("Recargar" en Cuentas, cambiar el filtro o registrar un movimiento en Movimientos): la lista anterior **sigue visible, atenuada**, y junto al título aparece un spinner con "Actualizando cuentas…" o "Actualizando movimientos…". Es el patrón _stale-while-revalidate_ (ver [ADR-04](#adr-04-requeststore-observable-donde-gana-la-última-petición)): vaciar la pantalla para mostrar un esqueleto haría perder de vista datos válidos y, con una red rápida, solo produciría un parpadeo.

En Movimientos, registrar un cargo mayor al saldo de la cuenta devuelve un 422 y el formulario muestra "Saldo insuficiente." en el campo Monto. Ese 422 y el aviso `[http-error]` aparecen en la consola del navegador a propósito: es el `onError` centralizado reportando el error.

#### Variables de entorno (opcionales)

Las dos apps funcionan sin configurar nada. Las variables tienen valores por defecto en el código y están documentadas en `apps/*/.env.example`. Solo si se quiere cambiar algo, se copia ese archivo como `.env.local` (los `.env*` están en `.gitignore`, salvo el `.env.example`).

| Variable                              | Valor por defecto       | Para qué sirve                                                        |
| ------------------------------------- | ----------------------- | --------------------------------------------------------------------- |
| `VITE_USE_MOCKS`                      | `true`                  | `false` apaga MSW y la barra de demostración, para usar una API real. |
| `VITE_API_BASE_URL`                   | `/api`                  | URL base del cliente HTTP (y de los mocks).                           |
| `VITE_MOVEMENTS_APP_URL` (Cuentas)    | `http://localhost:5174` | Destino del link "Ver movimientos".                                   |
| `VITE_ACCOUNTS_APP_URL` (Movimientos) | `http://localhost:5173` | Destino del link "Ver cuentas".                                       |

### Scripts de la raíz

| Script               | Qué hace                                                        |
| -------------------- | --------------------------------------------------------------- |
| `pnpm dev`           | Compila las librerías y levanta las dos apps en paralelo.       |
| `pnpm build`         | Compila los paquetes de `packages/` con tsdown, publint y attw. |
| `pnpm build:apps`    | Compila las dos apps con Vite.                                  |
| `pnpm test`          | Ejecuta Vitest en todos los proyectos.                          |
| `pnpm test:coverage` | Igual, con cobertura (reportes `text` y `lcov`).                |
| `pnpm typecheck`     | `tsc` / `vue-tsc` en todos los proyectos.                       |
| `pnpm lint`          | ESLint con reglas de calidad (`eslint-plugin-sonarjs`).         |
| `pnpm format:check`  | Prettier en modo verificación.                                  |
| `pnpm changeset`     | Registra un cambio para el próximo release.                     |
| `pnpm pack:packages` | Genera los `.tgz` publicables en `dist-packages/packages/`.     |

## Estructura del monorepo

```text
packages/
  http-client/          núcleo: cliente HTTP, HttpError, request store (publicable)
  http-client-react/    hooks: HttpClientProvider, useQuery, useMutation (publicable)
  http-client-vue/      composables: plugin, useQuery, useMutation (publicable)
  error-messages/       textos de error para la persona usuaria y contrato de errores de la API (privado)
  mock-api/             API bancaria simulada con MSW, para navegador y tests (privado)
  ui-tokens/            tema compartido de Tailwind v4 (privado)
apps/
  accounts/             consumidor React: listar cuentas y ver su detalle
  movements/            consumidor Vue 3: listar, ver detalle y registrar movimientos
scripts/
  smoke-test-packages.sh  instala los .tgz fuera del monorepo y prueba ESM y CJS
.github/workflows/      ci.yml y release.yml
.changeset/             configuración de Changesets
```

Documentación por paquete:

- [`@fe-platform/http-client`](packages/http-client/README.md): configuración, errores, reintentos, store.
- [`@fe-platform/http-client-react`](packages/http-client-react/README.md)
- [`@fe-platform/http-client-vue`](packages/http-client-vue/README.md)
- [`@fe-platform/error-messages`](packages/error-messages/README.md): textos de error compartidos por las dos apps.
- [`@fe-platform/mock-api`](packages/mock-api/README.md)
- Apps: [Cuentas](apps/accounts/README.md) y [Movimientos](apps/movements/README.md)

## Arquitectura

```text
                ┌──────────────────────────────────────────────┐
                │ @fe-platform/http-client  (TypeScript puro)  │
                │  createHttpClient   → fetch, HttpError,      │
                │                       reintentos, onError    │
                │  createRequestStore → idle/loading/success/  │
                │                       error, subscribe()     │
                └───────────────┬──────────────────────────────┘
                                │ peerDependency
              ┌─────────────────┴─────────────────┐
   ┌──────────▼────────────┐           ┌──────────▼────────────┐
   │ http-client-react     │           │ http-client-vue       │
   │ useSyncExternalStore  │           │ shallowRef + watch    │
   └──────────┬────────────┘           └──────────┬────────────┘
              │                                   │
   ┌──────────▼────────────┐           ┌──────────▼────────────┐
   │ apps/accounts (React) │           │ apps/movements (Vue)  │
   └──────────┬────────────┘           └──────────┬────────────┘
              └──────────────┬────────────────────┘
                             ▼
                 /api  ←  MSW (@fe-platform/mock-api)
```

### Flujo de una petición

```text
api.get('/accounts/:id', { params, query, headers, signal })
  1. buildUrl         baseUrl + ruta con :params codificados + query (omite null/undefined)
  2. headers          los del cliente + los de la petición (gana la petición) + Accept: json
  3. body             objeto → JSON + Content-Type; FormData, Blob y string pasan tal cual
  4. interceptores    de request, en orden (por ejemplo, Authorization)
  5. fetch            con la señal del consumidor combinada con el timeout
  6. interceptores    de response
  7. parseo           204 → undefined; JSON si el Content-Type lo indica; si no, texto
  8. status no 2xx    → HttpError { kind: 'http', status, body }
  error               → toHttpError → ¿método idempotente y falla transitoria? reintenta con backoff
                                    → si no, onError (salvo cancelaciones) y rechaza
```

En las apps, el componente llama a `useQuery(service.getAccount, [id])`. El hook crea un `RequestStore`, el store llama al servicio con un `AbortSignal` y el servicio usa el cliente. El componente solo lee `isLoading`, `data` y `error`.

### Por qué un núcleo agnóstico y adaptadores finos

Toda la lógica que vale la pena probar vive una sola vez en TypeScript puro: la clasificación de errores, los reintentos, la cancelación y la regla de "gana la última petición". El `RequestStore` expone el contrato `subscribe` / `getState`, que es exactamente lo que pide `useSyncExternalStore` en React y lo que un `shallowRef` necesita en Vue. Cada adaptador ocupa unas 250 líneas contando los comentarios (bastante menos de código real) y solo traduce ese contrato a la reactividad de su framework. Por eso los dos se comportan igual: la regla está en un solo lugar.

### Cómo se suma un framework nuevo

Se escribe un adaptador que:

1. Provea el `HttpClient` con el mecanismo de inyección del framework.
2. Cree un `RequestStore` por uso, con `createRequestStore(executor)`.
3. Copie `store.getState()` a su primitiva reactiva dentro de `store.subscribe(...)`.
4. Llame a `store.abort()` y a la desuscripción cuando el componente se destruya.

Ejemplo de cómo se vería un adaptador de Angular. **Es solo un boceto para mostrar el camino: no forma parte del repositorio, no está compilado ni probado.** El PDF no pide un tercer framework; el punto es que sumarlo no toca el núcleo.

| Pieza en React / Vue                        | Equivalente en Angular                                                 |
| ------------------------------------------- | ---------------------------------------------------------------------- |
| `HttpClientProvider` / plugin con `provide` | `InjectionToken` + `provideFeHttpClient()` en `bootstrapApplication`   |
| `useSyncExternalStore` / `shallowRef`       | `signal()` actualizado desde `store.subscribe()`                       |
| Cleanup del efecto / `onScopeDispose`       | `inject(DestroyRef).onDestroy()`                                       |
| `args` reactivos comparados por JSON        | `computed(() => JSON.stringify(args()))` leído dentro de un `effect()` |

```ts
// provide.ts: el cliente se registra una vez en la raíz de la app.
import { InjectionToken, inject, makeEnvironmentProviders } from '@angular/core';
// Alias: Angular ya tiene su propio `HttpClient` en `@angular/common/http`.
import type { HttpClient as FeHttpClient } from '@fe-platform/http-client';

export const FE_HTTP_CLIENT = new InjectionToken<FeHttpClient>('FE_HTTP_CLIENT');

export function provideFeHttpClient(client: FeHttpClient) {
  return makeEnvironmentProviders([{ provide: FE_HTTP_CLIENT, useValue: client }]);
}

export function injectFeHttpClient(): FeHttpClient {
  return inject(FE_HTTP_CLIENT);
}
```

```ts
// inject-query.ts: equivalente a `useQuery` (React) y `useQuery` (Vue).
import {
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
import {
  createRequestStore,
  REQUEST_STATUS,
  type RequestExecutor,
  type RequestState,
} from '@fe-platform/http-client';

export function injectQuery<TData, TArgs extends unknown[]>(
  fetcher: RequestExecutor<TData, TArgs>,
  args: Signal<TArgs>,
  options: { enabled?: Signal<boolean> } = {},
) {
  const store = createRequestStore(fetcher);
  const state = signal<RequestState<TData>>(store.getState());

  // Puente store → signal: el único punto que conoce la reactividad de Angular.
  const unsubscribe = store.subscribe(() => state.set(store.getState()));

  // Igual que React y Vue, los args se comparan por contenido (JSON) y no por
  // identidad: un array nuevo con los mismos valores no dispara otra petición.
  const argsKey = computed(() => JSON.stringify(args()));
  let wasEnabled = false;

  effect(() => {
    argsKey(); // dependencia: solo se re-ejecuta si cambia el contenido de args
    const enabled = options.enabled?.() ?? true;
    // `untracked`: lo que lea `execute` no se vuelve dependencia del effect.
    untracked(() => {
      if (enabled) void store.execute(...args());
      else if (wasEnabled) store.abort(); // solo al pasar de true a false
      wasEnabled = enabled;
    });
  });

  // Equivale al cleanup de React y a `onScopeDispose` de Vue.
  inject(DestroyRef).onDestroy(() => {
    unsubscribe();
    store.abort();
  });

  return {
    state: state.asReadonly(),
    isLoading: computed(() => state().status === REQUEST_STATUS.LOADING),
    isError: computed(() => state().status === REQUEST_STATUS.ERROR),
    refetch: () => store.execute(...args()),
    abort: store.abort,
  };
}
```

```ts
// Uso en un componente standalone (en un inicializador de campo, que es
// contexto de inyección; `effect` e `inject` no funcionan fuera de él).
@Component({
  selector: 'app-accounts',
  template: `
    @if (accounts.isLoading()) {
      <p role="status">Cargando cuentas…</p>
    } @else if (accounts.isError()) {
      <p role="alert">No pudimos cargar las cuentas.</p>
    } @else {
      @for (account of accounts.state().data ?? []; track account.id) {
        <p>{{ account.id }}</p>
      }
    }
  `,
})
export class AccountsComponent {
  private readonly service = createAccountsService(injectFeHttpClient());
  readonly accounts = injectQuery(this.service.listAccounts, signal<[]>([]));
}

// main.ts
bootstrapApplication(AppComponent, {
  providers: [provideFeHttpClient(createHttpClient({ baseUrl: '/api' }))],
});
```

`createAccountsService` es el mismo servicio que usa la app de Cuentas: el código que habla con la API se reutiliza tal cual entre frameworks. Un `injectMutation` sería análogo, sin el `effect` y con `mutate: store.execute`.

El núcleo no cambia. El adaptador nuevo se publica como paquete propio con el núcleo como peer dependency.

## Decisiones arquitectónicas

Cada entrada sigue el formato Contexto / Decisión / Consecuencias.

### ADR-01. `fetch` nativo, sin dependencias de runtime

- **Contexto:** la librería debe funcionar en cualquier framework, en el navegador y en Node, y ser fácil de auditar.
- **Decisión:** usar `fetch` y `AbortSignal` nativos. No usar Axios ni otro cliente.
- **Consecuencias:** cero dependencias en producción y menos superficie de vulnerabilidades. Se requiere `AbortSignal.any` (Node `>= 20.3`, navegadores de 2024 en adelante). El `fetch` global se busca en cada petición, así respeta polyfills, herramientas de monitoreo y MSW instalados después de crear el cliente.

### ADR-02. Un único `HttpError` con `kind` y `onError` centralizado

- **Contexto:** `fetch` rechaza con `TypeError` si no hay red, con `DOMException` si se aborta, y no rechaza ante un 500. Cada equipo reimplementaba esa clasificación.
- **Decisión:** normalizar toda falla en `HttpError` con `kind`: `http`, `network`, `timeout`, `aborted` o `parse`. Ofrecer `onError` en la configuración como punto único de reporte.
- **Consecuencias:** la UI resuelve los mensajes con un solo `switch (error.kind)`. La telemetría o el cierre de sesión ante un 401 se conectan en un lugar. Las cancelaciones no llegan a `onError` porque son intencionales.

### ADR-03. Reintentos solo en métodos idempotentes y fallas transitorias

- **Contexto:** reintentar mejora la resiliencia, pero repetir un POST puede registrar dos veces el mismo movimiento.
- **Decisión:** reintentar solo GET, PUT y DELETE, y solo ante `network`, `timeout` o status 408, 429, 502, 503 y 504. Backoff exponencial (`delayMs`, `2×`, `4×`). Sin reintentos por defecto.
- **Consecuencias:** un 400, un 404 o un 500 fallan de inmediato. No hay jitter ni lectura de `Retry-After`; quedan como evolución.

### ADR-04. `RequestStore` observable donde gana la última petición

- **Contexto:** los estados de carga y las condiciones de carrera (una respuesta vieja que pisa una nueva) se resolvían en cada componente.
- **Decisión:** un store en TypeScript puro con estados `idle → loading → success | error`. Un `execute` nuevo aborta y descarta el anterior. El dato previo se conserva mientras recarga, `execute` nunca rechaza y cancelar no es error.
- **Consecuencias:** React y Vue comparten la misma lógica y los mismos tests. No hay caché compartida entre componentes: dos usos de la misma consulta hacen dos peticiones.

### ADR-05. El núcleo es peer dependency de los adaptadores

- **Contexto:** si cada adaptador trajera su propia copia del núcleo, una app podría tener dos clases `HttpError` y `instanceof` fallaría.
- **Decisión:** declarar `@fe-platform/http-client` como `peerDependency` de los adaptadores, sin reexportarlo. Como respaldo, `isHttpError` también revisa la forma del objeto.
- **Consecuencias:** la app instala el núcleo explícitamente y hay una sola copia en el bundle. Los rangos de peer pasan a ser parte del contrato de versiones.

### ADR-06. Publicar ESM + CJS con tsdown, validado con publint y attw

- **Contexto:** los equipos consumidores tienen tooling variado, algunos todavía con Jest en CJS. tsup, la opción habitual, declara en su README que ya no se mantiene activamente y recomienda tsdown.
- **Decisión:** compilar con tsdown a ESM, CJS y tipos para ambos. publint y `@arethetypeswrong` corren en cada build y fallan si `exports` o los tipos no resuelven.
- **Consecuencias:** un paquete mal empaquetado se detecta en el build y no en el proyecto del consumidor. CI además instala los `.tgz` en un proyecto vacío y los importa en ESM y CJS.

### ADR-07. MSW compartido para el navegador y los tests

- **Contexto:** las apps necesitan una API para la demo y los tests de integración necesitan respuestas realistas.
- **Decisión:** un paquete `mock-api` con handlers de MSW y una base en memoria. El navegador lo usa con un Service Worker y Node con `setupServer`, ambos con los mismos handlers.
- **Consecuencias:** la app y sus pruebas hablan con el mismo "backend" y los tests ejercitan `fetch` real. Los escenarios permiten mostrar carga y error a demanda. MSW se carga con import dinámico y no entra al bundle principal.

### ADR-08. Radix (React) y Reka UI (Vue), con Tailwind v4 y tokens compartidos

- **Contexto:** un modal accesible exige foco atrapado, cierre con Escape, `aria-modal` y devolver el foco. Escribirlo a mano en dos frameworks duplica trabajo y riesgo.
- **Decisión:** componentes headless: Radix en React y Reka UI en Vue, que es el port de Radix y tiene la misma anatomía. Estilos con Tailwind v4 y un tema común en `@fe-platform/ui-tokens`. Se descartó Headless UI para Vue (sin versiones nuevas desde septiembre de 2024) y shadcn (copia el código de los componentes dentro del repo, que pasa a ser código propio para mantener y probar).
- **Consecuencias:** ambas apps comparten paleta, tipografía y radios sin compartir componentes; cada una conserva su propio layout, como lo haría cada equipo. La paleta es neutra y no imita a ninguna entidad real.

### ADR-09. TypeScript 6.0

- **Contexto:** TypeScript 7 es el port nativo en Go, y `typescript-eslint` todavía no lo soporta (su peer exige `< 6.1.0`).
- **Decisión:** fijar TypeScript `~6.0.3` con configuración estricta (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`).
- **Consecuencias:** el lint con tipos funciona. La migración a 7 queda pendiente hasta que el tooling la soporte.

### ADR-10. Fuera de alcance: TanStack Query y microfrontends

- **Contexto:** el caso pide implementar el manejo de errores y los estados de carga, y que dos consumidores compartan una librería.
- **Decisión:** no usar TanStack Query, porque resolvería justo el requisito que se pide construir. No montar un shell de microfrontends, porque el problema es compartir una librería y no componer una pantalla entre equipos.
- **Consecuencias:** el alcance queda enfocado. Ambas opciones son compatibles con la librería y aparecen en la [hoja de ruta](#hoja-de-ruta).

## Calidad

### Estrategia de pruebas

| Nivel       | Qué se prueba                                                                                                    | Herramientas                    |
| ----------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| Unitario    | URL y query, clasificación de errores, `RequestStore` con promesas controladas, formateadores y textos de error. | Vitest                          |
| Integración | Cliente con `fetch` real contra MSW: headers, cuerpo, parseo, errores, timeout, cancelación y reintentos.        | Vitest + MSW                    |
| Adaptadores | Hooks y composables montados en componentes reales: desmontaje, cambio de args, `enabled`, StrictMode.           | Testing Library, Vue Test Utils |
| Apps        | La app completa con el cliente real y la API simulada, desde lo que ve el usuario.                               | Testing Library + MSW           |

Cada paquete y cada app tiene su propia suite; `pnpm test` las corre todas y muestra el total. Las librerías tienen umbrales de cobertura en `vitest.config.ts` (líneas 90, funciones 90, ramas 85, sentencias 90) y `pnpm test:coverage` falla si bajan. MSW corre con `onUnhandledFrame: 'error'`, así ninguna petición sin handler pasa desapercibida.

### Análisis estático

- **TypeScript estricto** en todo el monorepo (`tsconfig.base.json`).
- **ESLint** con `typescript-eslint`, `eslint-plugin-sonarjs` (reglas de calidad que ESLint no trae: complejidad cognitiva, código duplicado, regex vulnerables a ReDoS), `eslint-plugin-react-hooks` y `eslint-plugin-vue`. Prettier se encarga del formato y `eslint-config-prettier` evita conflictos.
- **Cadena de suministro**: `minimumReleaseAge: 1440` en `pnpm-workspace.yaml` impide instalar versiones publicadas hace menos de un día.

### Convención de commits

Los commits siguen [Conventional Commits](https://www.conventionalcommits.org/) y commitlint los valida en el hook `commit-msg`:

```text
tipo(scope): descripción en inglés, en imperativo
feat(http-client): add jitter to retry backoff
```

| Elemento | Valores permitidos                                                                                                                     |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Tipos    | Los de `@commitlint/config-conventional`: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`, `build`, `perf`, `style`, `revert` |
| Scopes   | `http-client`, `react`, `vue`, `mocks`, `error-messages`, `ui`, `accounts`, `movements`, `ci`, `repo`, `docs`, `release`, `deps`       |

El hook `pre-commit` ejecuta lint-staged: ESLint y Prettier solo sobre los archivos del commit.

## CI/CD

### `ci.yml`: cada pull request y cada push a `main`

| Job       | Depende de | Pasos                                                                                                | Artefacto                      |
| --------- | ---------- | ---------------------------------------------------------------------------------------------------- | ------------------------------ |
| `quality` | —          | `pnpm install --frozen-lockfile`, formato, lint, build de librerías, typecheck, tests con cobertura. | `coverage` (lcov, 7 días)      |
| `package` | `quality`  | Build, `pnpm pack:packages` y smoke test de los `.tgz`.                                              | `packages` (`*.tgz`)           |
| `apps`    | `quality`  | Build de librerías y de las dos apps.                                                                | `apps` (`apps/*/dist`, 7 días) |

El smoke test (`scripts/smoke-test-packages.sh`) instala los tarballs con npm en un proyecto vacío, fuera del monorepo, y comprueba que se importan en ESM y en CJS. Es la prueba de que el paquete funciona como dependencia independiente, sin los atajos del workspace.

### `release.yml`: cada push a `main`

Usa `changesets/action`. Si hay changesets pendientes, abre o actualiza el PR `chore(release): version packages`, que sube las versiones y escribe los `CHANGELOG.md`. El paquete distribuible es el `.tgz` que deja el job `package` del CI; publicarlo en un registro (npm o uno privado de la organización) queda fuera del alcance del caso y sería un paso más en este workflow.

### Configuración del repositorio en GitHub

Para que `release.yml` funcione en un repositorio propio (por ejemplo, un fork), en _Settings → Actions → General → Workflow permissions_ hay que activar **"Allow GitHub Actions to create and approve pull requests"**. GitHub lo trae desactivado y, sin él, el paso que abre el PR de versiones falla con `GitHub Actions is not permitted to create or approve pull requests`. Como ese PR lo abre `github-actions[bot]`, GitHub pide aprobar manualmente que el CI corra sobre él (_Approve and run workflows_). El workflow de CI no necesita ninguna configuración ni secretos.

## Estrategia de evolución y versionamiento

### Versiones

Cada paquete publicable (`http-client`, `http-client-react`, `http-client-vue`) sigue [SemVer](https://semver.org/) y tiene versión independiente, gestionada con [Changesets](https://github.com/changesets/changesets). Un cambio en el adaptador de Vue no obliga a publicar el de React. Los paquetes privados (`mock-api`, `ui-tokens` y las apps) no se versionan.

No hay `CHANGELOG.md` escritos a mano: Changesets los genera en el primer PR de versiones a partir de los archivos de `.changeset/`.

### Qué cuenta como patch, minor o major

| Tipo  | Ejemplos concretos en esta librería                                                                                                                                                                                                                                                                                                         |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| patch | Corregir un bug sin cambiar la API: un header que no se combinaba bien, un estado que quedaba en `loading`. Mejorar mensajes o tipos sin restringirlos.                                                                                                                                                                                     |
| minor | Agregar algo opcional: una opción nueva en `HttpClientConfig` o `RequestOptions`, un export nuevo, un `kind` de error nuevo detrás de una opción, un adaptador nuevo.                                                                                                                                                                       |
| major | Renombrar o quitar un export; cambiar un valor por defecto (por ejemplo, `DEFAULT_TIMEOUT_MS` o reintentar POST); volver obligatoria una opción; cambiar la forma de `HttpError` o de `RequestState`; agregar un `kind` nuevo que rompa los `switch` exhaustivos de los consumidores; subir el piso de un peer (React 20, Vue 4) o de Node. |

Ante la duda entre minor y major, la pregunta es: ¿el código de un consumidor que hoy compila y funciona puede dejar de hacerlo? Si la respuesta es sí, es major.

### La salvedad de `0.x`

Los paquetes arrancaron en `0.1.0`; la versión vigente de cada uno está en su `package.json` y su `CHANGELOG.md`. En `0.x`, un rango `^0.1.0` solo acepta `0.1.*`: cada minor (`0.2.0`) queda fuera del rango, como si fuera un major. Eso afecta en particular a los adaptadores, cuyo peer del núcleo (`workspace:^`) se publica como `^0.1.0`. Mientras el núcleo esté en `0.x`, cada minor suyo obliga a publicar también los adaptadores con el rango nuevo.

El plan es publicar `1.0.0` cuando la API pública se considere estable, después de que al menos un equipo externo la adopte. Desde ahí, los minors son compatibles de verdad.

### Contrato público

- Solo cuenta lo que exporta `src/index.ts` de cada paquete. Los archivos internos pueden cambiar sin aviso, y `exports` en `package.json` impide importarlos directo.
- Los rangos de peer dependencies son parte del contrato: el núcleo como `^` en los adaptadores, `react ^19.0.0` y `vue >=3.3`.
- `engines.node >= 20.19` también: subirlo es major.

### Deprecación

1. Marcar el elemento con `@deprecated` en JSDoc, indicando el reemplazo. Los editores lo muestran tachado.
2. Mantenerlo funcionando al menos durante un minor completo, con su changeset explicando la migración.
3. Quitarlo en el siguiente major.

Ejemplo:

```ts
export interface HttpClientConfig {
  /** @deprecated Use `timeoutMs` instead. It will be removed in 2.0.0. */
  timeout?: number;
  timeoutMs?: number;
  // ...
}
```

### Hoja de ruta

Candidatos de evolución, ordenados por impacto en los consumidores:

| Capacidad                        | Cómo entra                                                                                                                                                  | Tipo de cambio             |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Jitter en el backoff             | Opción `retry.jitter`; desincroniza los reintentos de muchos clientes.                                                                                      | minor                      |
| Interceptor de refresco de token | Interceptor de response que ante un 401 renueva el token y repite la petición una vez.                                                                      | minor                      |
| Adaptador de Angular             | Paquete nuevo `@fe-platform/http-client-angular` sobre `createRequestStore` y signals (ver boceto arriba).                                                  | minor (paquete nuevo)      |
| Caché y deduplicación            | Una capa opcional encima del store, o integrar TanStack Query usando el cliente como `queryFn`; el transporte y los errores siguen siendo de esta librería. | minor                      |
| Servicios tipados desde OpenAPI  | Generar los servicios y tipos de dominio desde el contrato del backend en vez de declararlos a mano.                                                        | herramienta aparte         |
| Microfrontends                   | Compartir el núcleo como singleton (por ejemplo, `shared` en Module Federation) para que todos usen la misma instancia y la misma versión.                  | sin cambios en la librería |

## Cómo contribuir

1. Cree una rama desde `main`: `feat/...`, `fix/...`, `docs/...`.
2. Haga el cambio con sus tests y su documentación en el mismo commit, usando Conventional Commits.
3. Si el cambio afecta a un paquete publicable, registre un changeset:

   ```bash
   pnpm changeset
   ```

   Elija los paquetes afectados, el tipo (patch, minor o major) y escriba una descripción pensada para quien lee el changelog. Commitee el archivo generado en `.changeset/`.

4. Antes de abrir el PR, verifique en local lo mismo que verifica CI:

   ```bash
   pnpm format:check && pnpm lint && pnpm build && pnpm typecheck && pnpm test
   ```

5. Abra el PR contra `main`. Al mergearlo, el workflow de release se encarga del versionado.

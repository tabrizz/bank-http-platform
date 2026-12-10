# @fe-platform/http-client-react

Hooks de React para [`@fe-platform/http-client`](../http-client/README.md). Conectan el `RequestStore` del núcleo con `useSyncExternalStore`. Los estados de carga, la cancelación y la regla de "gana la última petición" viven en el núcleo; el adaptador no agrega lógica propia.

## Instalación

```bash
pnpm add @fe-platform/http-client @fe-platform/http-client-react
```

> **Hoy no hay paquetes publicados en un registro.** El distribuible es el `.tgz` que genera el job `package` del CI (artifact `packages`) o `pnpm pack:packages` en local. Mientras no exista un registro (npm o uno privado de la organización), se instala desde el archivo:
>
> ```bash
> pnpm add ./fe-platform-http-client-0.1.0.tgz ./fe-platform-http-client-react-0.1.0.tgz
> ```

| Peer dependency            | Rango     | Motivo                                                                                                 |
| -------------------------- | --------- | ------------------------------------------------------------------------------------------------------ |
| `@fe-platform/http-client` | `^0.1.0`  | La app instala una sola copia del núcleo, así `HttpError` y el store son los mismos en todo el bundle. |
| `react`                    | `^19.0.0` | El provider usa `<Context value>` y `use()`, que existen desde React 19.                               |

El adaptador no reexporta el núcleo. `createHttpClient`, `HttpError` y las constantes se importan de `@fe-platform/http-client`.

## Configuración

Cree el cliente una vez y páselo a `HttpClientProvider` en la raíz de la app:

```tsx
import { createHttpClient } from '@fe-platform/http-client';
import { HttpClientProvider } from '@fe-platform/http-client-react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

const client = createHttpClient({
  baseUrl: '/api',
  headers: { 'X-Channel': 'web' },
  timeoutMs: 8000,
  retry: { attempts: 2, delayMs: 300 },
  onError: (error) => console.warn('[http-error]', error.kind, error.url),
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HttpClientProvider client={client}>
      <App />
    </HttpClientProvider>
  </StrictMode>,
);
```

En los tests se envuelve el componente con otro provider cuyo cliente apunte al servidor de MSW.

## API

### `HttpClientProvider` y `useHttpClient`

| Export               | Firma                                   | Descripción                                                                        |
| -------------------- | --------------------------------------- | ---------------------------------------------------------------------------------- |
| `HttpClientProvider` | `({ client, children }) => JSX.Element` | Pone el cliente a disposición del árbol.                                           |
| `useHttpClient`      | `() => HttpClient`                      | Devuelve el cliente del provider más cercano. Lanza un `Error` si no hay provider. |

### `useQuery(fetcher, args, options?)`

Ejecuta una lectura al montar el componente y cada vez que cambian `args`.

| Parámetro             | Tipo                                                      | Descripción                                                                                  |
| --------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `fetcher`             | `(signal: AbortSignal, ...args: TArgs) => Promise<TData>` | Hace la petición. Puede ser un closure nuevo en cada render: siempre se usa el más reciente. |
| `args`                | `TArgs` (array)                                           | Argumentos para `fetcher`. Obligatorio; use `[]` si no hay ninguno.                          |
| `options.enabled`     | `boolean`                                                 | Con `false` no se ejecuta sola. Por defecto `true`.                                          |
| `options.initialData` | `TData`                                                   | Dato inicial; la consulta arranca en `success`. Solo se lee al montar.                       |

### `useMutation(mutator)`

Prepara una escritura que solo corre al llamar a `mutate`.

| Parámetro | Tipo                                                             | Descripción                                     |
| --------- | ---------------------------------------------------------------- | ----------------------------------------------- |
| `mutator` | `(signal: AbortSignal, variables: TVariables) => Promise<TData>` | Hace la petición con las variables de `mutate`. |

### Resultado

Los dos hooks devuelven el estado con banderas derivadas (`RequestFlags<TData>`) y sus acciones:

| Campo                                         | Tipo                                          | `useQuery` | `useMutation` | Descripción                                                    |
| --------------------------------------------- | --------------------------------------------- | :--------: | :-----------: | -------------------------------------------------------------- |
| `status`                                      | `'idle' \| 'loading' \| 'success' \| 'error'` |     sí     |      sí       | Estado actual.                                                 |
| `data`                                        | `TData \| undefined`                          |     sí     |      sí       | Último dato recibido. Se conserva mientras recarga.            |
| `error`                                       | `HttpError \| undefined`                      |     sí     |      sí       | Error de la última petición.                                   |
| `isIdle`, `isLoading`, `isSuccess`, `isError` | `boolean`                                     |     sí     |      sí       | Atajos para no comparar `status` a mano.                       |
| `refetch()`                                   | `() => Promise<RequestState<TData>>`          |     sí     |      no       | Repite la consulta con los argumentos actuales. Nunca rechaza. |
| `mutate(v)`                                   | `(variables) => Promise<RequestState<TData>>` |     no     |      sí       | Ejecuta la mutación. Nunca rechaza: devuelve el estado final.  |
| `reset()`                                     | `() => void`                                  |     no     |      sí       | Cancela y vuelve a `idle`.                                     |
| `abort()`                                     | `() => void`                                  |     sí     |      sí       | Cancela la petición en curso.                                  |

Tipos exportados: `QueryOptions`, `QueryResult`, `MutationResult`, `RequestFlags`, `HttpClientProviderProps`.

## Ejemplos

### Servicio de la feature

Los métodos reciben la señal primero, así encajan directo como `fetcher` o `mutator`:

```ts
import type { HttpClient } from '@fe-platform/http-client';
import { useHttpClient } from '@fe-platform/http-client-react';

export interface Account {
  id: string;
  alias: string;
  balance: number;
}

export interface Movement {
  id: string;
  accountId: string;
  amount: number;
  description: string;
}

export interface NewMovement {
  accountId: string;
  type: 'credit' | 'debit';
  amount: number;
  description: string;
}

export function createBankingService(client: HttpClient) {
  return {
    listAccounts: (signal: AbortSignal) =>
      client.get<Account[]>('/accounts', { signal }).then((r) => r.data),
    getAccount: (signal: AbortSignal, accountId: string) =>
      client
        .get<Account>('/accounts/:accountId', { signal, params: { accountId } })
        .then((r) => r.data),
    createMovement: (signal: AbortSignal, input: NewMovement) =>
      client.post<Movement, NewMovement>('/movements', input, { signal }).then((r) => r.data),
  };
}

export function useBankingService() {
  return createBankingService(useHttpClient());
}
```

### Listado y detalle con `enabled`

```tsx
import { useQuery } from '@fe-platform/http-client-react';
import { useState } from 'react';
import { useBankingService } from './banking-service';

export function AccountsScreen() {
  const { listAccounts, getAccount } = useBankingService();
  const accounts = useQuery(listAccounts, []);
  const [selectedId, setSelectedId] = useState<string | undefined>();

  // En pausa mientras no hay selección; al cambiar de cuenta se cancela la anterior.
  const detail = useQuery(getAccount, [selectedId ?? ''], { enabled: selectedId !== undefined });

  if (accounts.isError) {
    return (
      <p role="alert">
        No pudimos cargar las cuentas.{' '}
        <button onClick={() => void accounts.refetch()}>Reintentar</button>
      </p>
    );
  }
  if (!accounts.data) return <p aria-busy="true">Cargando cuentas...</p>;

  return (
    <>
      <ul>
        {accounts.data.map((account) => (
          <li key={account.id}>
            <button onClick={() => setSelectedId(account.id)}>{account.alias}</button>
          </li>
        ))}
      </ul>
      {detail.isLoading && <p>Cargando detalle...</p>}
      {detail.isSuccess && detail.data && <p>Saldo: {detail.data.balance}</p>}
    </>
  );
}
```

### Mutación con errores por campo (422) y recarga

```tsx
import { HTTP_ERROR_KIND, REQUEST_STATUS, type HttpError } from '@fe-platform/http-client';
import { useMutation, useQuery } from '@fe-platform/http-client-react';
import type { FormEvent } from 'react';
import { useBankingService } from './banking-service';

/** Lee `{ fields: { campo: mensaje } }` del cuerpo de un 422. */
function getFieldErrors(error: HttpError | undefined): Record<string, string> {
  if (error?.kind !== HTTP_ERROR_KIND.HTTP || error.status !== 422) return {};
  const body = error.body as { fields?: Record<string, string> } | undefined;
  return body?.fields ?? {};
}

export function RegisterMovement({ accountId }: { accountId: string }) {
  const service = useBankingService();
  // El saldo se vuelve a pedir después de registrar el movimiento.
  const account = useQuery(service.getAccount, [accountId]);
  const createMovement = useMutation(service.createMovement);
  const fieldErrors = getFieldErrors(createMovement.error);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const result = await createMovement.mutate({
      accountId,
      type: 'debit',
      amount: Number(form.get('amount')),
      description: String(form.get('description')),
    });
    if (result.status === REQUEST_STATUS.SUCCESS) void account.refetch();
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)}>
      <p>Saldo: {account.data?.balance ?? '...'}</p>
      <input name="amount" aria-invalid={Boolean(fieldErrors['amount'])} />
      {fieldErrors['amount'] && <p>{fieldErrors['amount']}</p>}
      <input name="description" aria-invalid={Boolean(fieldErrors['description'])} />
      {fieldErrors['description'] && <p>{fieldErrors['description']}</p>}
      <button disabled={createMovement.isLoading}>Registrar</button>
    </form>
  );
}
```

`mutate` no rechaza, por eso no hace falta `try/catch`: el resultado y el error quedan en el estado.

## Comportamiento

- **`args` se comparan por su `JSON.stringify`.** Un array nuevo con los mismos valores en cada render no dispara otra petición. Los argumentos deben ser serializables: una función o un `Date` dentro de `args` no se comparan bien.
- **Cancelación automática.** La petición en curso se aborta al desmontar, al cambiar `args` y cuando `enabled` pasa a `false`. Al desmontar se cancela cualquier petición del hook, también un `refetch()` manual con `enabled: false` y una escritura de `useMutation`.
- **StrictMode.** En desarrollo React monta, desmonta y vuelve a montar. El primer montaje se aborta y el store descarta su respuesta, así que solo cuenta una.
- **`refetch` ignora `enabled`.** Una llamada explícita siempre se ejecuta.
- **Un store por componente.** Dos componentes con la misma consulta hacen dos peticiones; no hay caché compartida.
- **SSR.** `getState` también se usa como snapshot de servidor, porque el store no depende del navegador.

## Versionamiento

Sigue SemVer con Changesets, con versión independiente del núcleo. Ver la [estrategia de evolución](../../README.md#estrategia-de-evolución-y-versionamiento).

# @fe-platform/http-client-vue

Composables de Vue 3 para [`@fe-platform/http-client`](../http-client/README.md). Copian cada estado del `RequestStore` del núcleo a un `shallowRef`. Los estados de carga, la cancelación y la regla de "gana la última petición" viven en el núcleo, así que se comportan igual que en el adaptador de React.

## Instalación

```bash
pnpm add @fe-platform/http-client @fe-platform/http-client-vue
```

> **Hoy no hay paquetes publicados en un registro.** El distribuible es el `.tgz` que genera el job `package` del CI (artifact `packages`) o `pnpm pack:packages` en local. Mientras no exista un registro (npm o uno privado de la organización), se instala desde el archivo:
>
> ```bash
> pnpm add ./fe-platform-http-client-0.1.0.tgz ./fe-platform-http-client-vue-0.1.0.tgz
> ```

| Peer dependency            | Rango    | Motivo                                                                                                 |
| -------------------------- | -------- | ------------------------------------------------------------------------------------------------------ |
| `@fe-platform/http-client` | `^0.1.0` | La app instala una sola copia del núcleo, así `HttpError` y el store son los mismos en todo el bundle. |
| `vue`                      | `>=3.3`  | `MaybeRefOrGetter` y `toValue` existen desde Vue 3.3.                                                  |

El adaptador no reexporta el núcleo. `createHttpClient`, `HttpError` y las constantes se importan de `@fe-platform/http-client`.

## Configuración

Instale el plugin con el cliente de la app:

```ts
import { createHttpClient } from '@fe-platform/http-client';
import { createHttpClientPlugin } from '@fe-platform/http-client-vue';
import { createApp } from 'vue';
import App from './App.vue';

const client = createHttpClient({
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api',
  headers: { 'X-Channel': 'web' },
  timeoutMs: 8000,
  retry: { attempts: 2, delayMs: 300 },
  onError: (error) => console.warn('[http-error]', error.kind, error.url),
});

createApp(App).use(createHttpClientPlugin(client)).mount('#app');
```

Si una sección necesita otro cliente (otra `baseUrl`, otros encabezados), llame a `provideHttpClient(otherClient)` en el `setup` de su componente raíz.

## API

### Inyección del cliente

| Export                   | Firma                            | Descripción                                                        |
| ------------------------ | -------------------------------- | ------------------------------------------------------------------ |
| `createHttpClientPlugin` | `(client: HttpClient) => Plugin` | Registra el cliente para toda la app con `app.use(...)`.           |
| `provideHttpClient`      | `(client: HttpClient) => void`   | Provee un cliente a los descendientes. Se llama dentro de `setup`. |
| `useHttpClient`          | `() => HttpClient`               | Devuelve el cliente provisto. Lanza un `Error` si no hay ninguno.  |
| `HTTP_CLIENT_KEY`        | `InjectionKey<HttpClient>`       | Clave tipada, por si se necesita `inject` directo.                 |

### `useQuery(fetcher, args?, options?)`

Ejecuta una consulta al montar y cada vez que cambian `args` o `enabled`.

| Parámetro             | Tipo                                                      | Descripción                                                        |
| --------------------- | --------------------------------------------------------- | ------------------------------------------------------------------ |
| `fetcher`             | `(signal: AbortSignal, ...args: TArgs) => Promise<TData>` | Hace la petición.                                                  |
| `args`                | `MaybeRefOrGetter<TArgs>`                                 | Opcional. Valor, ref o getter que devuelve el array de argumentos. |
| `options.enabled`     | `MaybeRefOrGetter<boolean>`                               | Mientras sea `false` no se ejecuta. Por defecto `true`.            |
| `options.initialData` | `TData`                                                   | Dato inicial; la consulta arranca en `success`.                    |

### `useMutation(mutator)`

Operación de escritura que solo corre al llamar a `mutate`.

| Parámetro | Tipo                                                             | Descripción                                     |
| --------- | ---------------------------------------------------------------- | ----------------------------------------------- |
| `mutator` | `(signal: AbortSignal, variables: TVariables) => Promise<TData>` | Hace la petición con las variables de `mutate`. |

### Resultado

Cada campo de estado es un `ComputedRef` de solo lectura, así que desestructurar el resultado no pierde reactividad.

| Campo                                         | Tipo                                          | `useQuery` | `useMutation` | Descripción                                        |
| --------------------------------------------- | --------------------------------------------- | :--------: | :-----------: | -------------------------------------------------- |
| `status`                                      | `ComputedRef<RequestStatus>`                  |     sí     |      sí       | `'idle'`, `'loading'`, `'success'` o `'error'`.    |
| `data`                                        | `ComputedRef<TData \| undefined>`             |     sí     |      sí       | Último dato. Se conserva mientras recarga.         |
| `error`                                       | `ComputedRef<HttpError \| undefined>`         |     sí     |      sí       | Error de la última petición.                       |
| `isIdle`, `isLoading`, `isSuccess`, `isError` | `ComputedRef<boolean>`                        |     sí     |      sí       | Atajos sobre `status`.                             |
| `refetch()`                                   | `() => Promise<RequestState<TData>>`          |     sí     |      no       | Repite con los argumentos actuales. Nunca rechaza. |
| `mutate(v)`                                   | `(variables) => Promise<RequestState<TData>>` |     no     |      sí       | Ejecuta la operación. Nunca rechaza.               |
| `reset()`                                     | `() => void`                                  |     no     |      sí       | Cancela y vuelve a `idle`.                         |
| `abort()`                                     | `() => void`                                  |     sí     |      sí       | Cancela la petición en curso.                      |

Tipos exportados: `QueryOptions`, `QueryResult`, `MutationResult`.

## Ejemplos

### Servicio de la feature

```ts
import type { HttpClient } from '@fe-platform/http-client';
import { useHttpClient } from '@fe-platform/http-client-vue';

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

export function createMovementsService(client: HttpClient) {
  return {
    listMovements: (signal: AbortSignal, accountId?: string) =>
      client.get<Movement[]>('/movements', { signal, query: { accountId } }).then((r) => r.data),
    getMovement: (signal: AbortSignal, movementId: string) =>
      client
        .get<Movement>('/movements/:movementId', { signal, params: { movementId } })
        .then((r) => r.data),
    createMovement: (signal: AbortSignal, input: NewMovement) =>
      client.post<Movement, NewMovement>('/movements', input, { signal }).then((r) => r.data),
  };
}

export function useMovementsService() {
  return createMovementsService(useHttpClient());
}
```

### Listado filtrado y detalle con `enabled`

```vue
<script setup lang="ts">
import { useQuery } from '@fe-platform/http-client-vue';
import { ref } from 'vue';
import { useMovementsService } from './movements-service';

const service = useMovementsService();
const accountId = ref('');
const selectedId = ref<string | null>(null);

// El getter hace reactiva la consulta: cambiar el filtro vuelve a pedir la lista.
const movements = useQuery(service.listMovements, (): [accountId?: string] =>
  accountId.value ? [accountId.value] : [],
);

// En pausa mientras no hay selección; al cerrar el detalle se cancela lo pendiente.
const detail = useQuery(service.getMovement, (): [string] => [selectedId.value ?? ''], {
  enabled: () => selectedId.value !== null,
});
</script>

<template>
  <select v-model="accountId">
    <option value="">Todas las cuentas</option>
    <option value="ACC-001">Cuenta sueldo</option>
  </select>

  <p v-if="movements.isError.value" role="alert">
    No pudimos cargar los movimientos.
    <button @click="movements.refetch()">Reintentar</button>
  </p>
  <p v-else-if="!movements.data.value" aria-busy="true">Cargando...</p>
  <ul v-else>
    <li v-for="movement in movements.data.value" :key="movement.id">
      <button @click="selectedId = movement.id">{{ movement.description }}</button>
    </li>
  </ul>

  <p v-if="detail.isLoading.value">Cargando detalle...</p>
  <p v-else-if="detail.data.value">Monto: {{ detail.data.value.amount }}</p>
</template>
```

En la plantilla, los refs que están dentro de un objeto no se desenvuelven solos, por eso se usa `.value`. Si desestructura el resultado (`const { data, isLoading } = useQuery(...)`), se usan sin `.value`.

### Mutación con errores por campo (422) y recarga

```vue
<script setup lang="ts">
import { HTTP_ERROR_KIND, REQUEST_STATUS } from '@fe-platform/http-client';
import { useMutation, useQuery } from '@fe-platform/http-client-vue';
import { computed, reactive } from 'vue';
import { useMovementsService, type NewMovement } from './movements-service';

const service = useMovementsService();
const { refetch } = useQuery(service.listMovements);
const { mutate, error, isLoading } = useMutation(service.createMovement);

const form = reactive<NewMovement>({
  accountId: 'ACC-001',
  type: 'debit',
  amount: 0,
  description: '',
});

// Un 422 trae `{ fields: { campo: mensaje } }` para marcar cada input.
const fieldErrors = computed<Record<string, string>>(() => {
  const value = error.value;
  if (value?.kind !== HTTP_ERROR_KIND.HTTP || value.status !== 422) return {};
  return (value.body as { fields?: Record<string, string> } | undefined)?.fields ?? {};
});

async function onSubmit(): Promise<void> {
  const result = await mutate({ ...form });
  if (result.status === REQUEST_STATUS.SUCCESS) void refetch();
}
</script>

<template>
  <form @submit.prevent="onSubmit">
    <input v-model.number="form.amount" type="number" :aria-invalid="Boolean(fieldErrors.amount)" />
    <p v-if="fieldErrors.amount">{{ fieldErrors.amount }}</p>
    <input v-model="form.description" :aria-invalid="Boolean(fieldErrors.description)" />
    <p v-if="fieldErrors.description">{{ fieldErrors.description }}</p>
    <button :disabled="isLoading">Registrar</button>
  </form>
</template>
```

## Comportamiento

- **`args` se comparan por su `JSON.stringify`.** Un array nuevo con el mismo contenido no dispara otra petición. Los argumentos deben ser serializables (strings, números, objetos planos).
- **`MaybeRefOrGetter`.** `args` y `enabled` aceptan un valor fijo, un `ref` o un getter; se normalizan con `toValue()`.
- **Cancelación automática.** Cuando `enabled` pasa a `false` se aborta la petición en curso, igual que en React. Al cerrarse el effect scope (al desmontar el componente) se cancela la suscripción y la petición.
- **Fuera de un componente** (un store de Pinia, un test sin componente) no hay scope que observar: quien llama debe usar `abort()`. Si hay un `effectScope` activo, se limpia al detenerlo.
- **`refetch` ignora `enabled`.** Una llamada explícita siempre se ejecuta.
- **`shallowRef`.** Los datos del servidor se reemplazan completos en cada respuesta y no se vuelven reactivos en profundidad. Para editar un elemento, cópielo.
- **Un store por llamada.** No hay caché compartida entre componentes.

## Versionamiento

Sigue SemVer con Changesets, con versión independiente del núcleo. Ver la [estrategia de evolución](../../README.md#estrategia-de-evolución-y-versionamiento).

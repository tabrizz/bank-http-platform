# Movimientos (Vue 3)

Consumidor de referencia en Vue 3 para el requisito "Listar movimientos, consultar detalle y registrar un movimiento simulado". Usa [`@fe-platform/http-client`](../../packages/http-client/README.md) a través de [`@fe-platform/http-client-vue`](../../packages/http-client-vue/README.md). Es la misma librería que usa la app de Cuentas en React.

Stack: Vue 3.5 con `<script setup>`, Vite 8, Reka UI (diálogos), Tailwind CSS v4 con los tokens de `@fe-platform/ui-tokens`, MSW con `@fe-platform/mock-api`.

## Qué demuestra

| Requisito                        | Dónde se ve                                                                                                    |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Listar movimientos               | `useQuery` con un getter como `args`: cambiar el filtro de cuenta vuelve a pedir la lista.                     |
| Consultar detalle                | Diálogo con `useQuery(..., { enabled })`; al cerrarlo se cancela la petición pendiente.                        |
| Registrar un movimiento simulado | `useMutation` con `POST /movements`; muestra los errores por campo de un `422` y recarga la lista al terminar. |
| Estados de carga y error         | Esqueletos, mensajes según `error.kind`, botón "Reintentar", estado vacío.                                     |
| Reintentos seguros               | El cliente reintenta los GET; el POST nunca se reintenta.                                                      |

## Ejecutar

Desde la raíz del monorepo, `pnpm dev` compila las librerías y levanta esta app junto con la de Cuentas. Para trabajar solo en esta (después de `pnpm install` y `pnpm build`):

```bash
pnpm --filter @fe-platform/movements-app dev      # http://localhost:5174
pnpm --filter @fe-platform/movements-app test
pnpm --filter @fe-platform/movements-app build    # genera dist/
```

Con los mocks activos aparece la barra "Modo demostración". Al cambiar la opción de "Simular respuesta" (Normal, Respuesta lenta, Servicio no disponible, Sin conexión) la pantalla vuelve a cargarse desde cero.

No hace falta ningún `.env`: las variables son opcionales y sus valores por defecto están en `.env.example`.

| Variable                | Por defecto             | Efecto                                            |
| ----------------------- | ----------------------- | ------------------------------------------------- |
| `VITE_USE_MOCKS`        | `true`                  | `false` desactiva MSW y la barra de demostración. |
| `VITE_API_BASE_URL`     | `/api`                  | URL base del cliente HTTP y de los mocks.         |
| `VITE_ACCOUNTS_APP_URL` | `http://localhost:5173` | Destino del link "Ver cuentas" del encabezado.    |

## Estructura

```text
src/
  main.ts                  arranca MSW (import dinámico) e instala createHttpClientPlugin
  app/
    http-client.ts         único cliente HTTP: X-Channel, timeout 8 s, 2 reintentos, onError
    error-reporter.ts      destino de onError
    App.vue                layout y barra de demo
  features/movements/
    api/                   servicio: listAccounts, listMovements, getMovement, createMovement
    containers/            MovementsPage, MovementDetailDialog y RegisterMovementDialog: usan los composables
    components/            presentacionales: filtro, lista, ítem, detalle y formulario (props y eventos)
    validation.ts          validación en el cliente que replica las reglas del backend
  shared/
    http/api-error.ts      lee { code, message, fields } del cuerpo de un HttpError
    ui/                    BaseDialog (Reka UI), estados de carga, error y vacío, textos de error
  dev/ScenarioSwitcher.vue barra "Modo demostración" (solo con mocks)
```

La validación del cliente da respuesta inmediata, pero el servidor sigue mandando: el saldo insuficiente solo lo detecta el backend y llega como `422` con su mensaje por campo.

## Tests

| Archivo                     | Tipo        | Qué cubre                                                                                                                               |
| --------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `movements-list.test.ts`    | Integración | App completa con MSW: carga, filtro por cuenta, error y reintento, vacío, detalle accesible, barra de demo.                             |
| `register-movement.test.ts` | Integración | Registro exitoso, `422` con mensaje por campo, validación local sin llamar al servidor, botón deshabilitado durante el envío, cancelar. |
| `error-message.test.ts`     | Unitario    | Textos de error por `kind` y status.                                                                                                    |
| `formatters.test.ts`        | Unitario    | Montos con signo, saldos y etiquetas.                                                                                                   |

# Cuentas (React)

Consumidor de referencia en React 19 para el requisito "Listar cuentas, consultar detalle y visualizar estados de carga y error". Usa [`@fe-platform/http-client`](../../packages/http-client/README.md) a través de [`@fe-platform/http-client-react`](../../packages/http-client-react/README.md), como lo haría cualquier equipo que adopte la librería.

Stack: React 19, Vite 8, Radix UI (diálogo), Tailwind CSS v4 con los tokens de `@fe-platform/ui-tokens`, MSW con `@fe-platform/mock-api`.

## Qué demuestra

| Requisito                 | Dónde se ve                                                                                           |
| ------------------------- | ----------------------------------------------------------------------------------------------------- |
| Listar cuentas            | Pantalla "Mis cuentas": `useQuery(listAccounts, [])` con botón "Recargar".                            |
| Consultar detalle         | Al elegir una cuenta se abre un diálogo; la consulta usa `enabled` y se cancela al cambiar de cuenta. |
| Estado de carga           | Esqueletos con `role="status"` y `aria-busy`.                                                         |
| Estado de error           | Mensaje en español según `error.kind` y botón "Reintentar"; vacío con su propio mensaje.              |
| Manejo central de errores | `onError` del cliente envía cada falla a `reportHttpError` (hoy, consola).                            |

## Ejecutar

Desde la raíz del monorepo, `pnpm dev` compila las librerías y levanta esta app junto con la de Movimientos. Para trabajar solo en esta (después de `pnpm install` y `pnpm build`):

```bash
pnpm --filter @fe-platform/accounts-app dev       # http://localhost:5173
pnpm --filter @fe-platform/accounts-app test
pnpm --filter @fe-platform/accounts-app build     # genera dist/
```

Con los mocks activos aparece la barra "Modo demostración". Su selector "Simular respuesta" cambia cómo responde la API simulada (Normal, Respuesta lenta, Servicio no disponible, Sin conexión); el cambio aplica a la próxima consulta, por ejemplo al pulsar "Recargar" o al abrir un detalle.

No hace falta ningún `.env`: las variables son opcionales y sus valores por defecto están en `.env.example`. Los mocks se desactivan con `VITE_USE_MOCKS=false` y la URL base del cliente y de los mocks se configura con `VITE_API_BASE_URL` (por defecto `/api`). El link "Ver movimientos" del encabezado apunta a `VITE_MOVEMENTS_APP_URL` (por defecto `http://localhost:5174`).

## Estructura

```text
src/
  main.tsx                 arranca MSW (import dinámico) y monta la app en StrictMode
  app/
    http-client.ts         único cliente HTTP: baseUrl, X-Channel, timeout 8 s, 2 reintentos, onError
    error-reporter.ts      destino de onError (ignora cancelaciones)
    providers.tsx          HttpClientProvider
    App.tsx                layout y pantalla principal
  features/accounts/
    api/                   servicio: listAccounts y getAccount, con la señal como primer argumento
    containers/            usan useQuery y deciden carga, error, vacío o datos
    components/            presentacionales: solo reciben props (lista, tarjeta, detalle, diálogo Radix)
    index.ts               única entrada pública de la feature
  shared/ui/               LoadingState, ErrorState, EmptyState y los textos de error
  dev/ScenarioSwitcher.tsx barra "Modo demostración" (solo con mocks)
```

Los contenedores son los únicos que conocen el hook y el servicio; los componentes de `components/` se pueden probar o reutilizar sin red. Los tipos de dominio se declaran en la feature y no se importan del mock, como haría un equipo que solo conoce el contrato publicado de la API.

## Tests

| Archivo                         | Tipo        | Qué cubre                                                                                                                                   |
| ------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `accounts.integration.test.tsx` | Integración | App completa con el cliente real y MSW en Node: carga, error 500 y de red, vacío, detalle, cierre con Escape, 404 en el detalle, reintento. |
| `error-messages.test.ts`        | Unitario    | Texto para cada `kind` y status; nunca muestra el cuerpo de un 5xx.                                                                         |
| `error-reporter.test.ts`        | Unitario    | Reporta fallas e ignora cancelaciones.                                                                                                      |
| `formatters.test.ts`            | Unitario    | Moneda, tipo de cuenta, número enmascarado y fechas.                                                                                        |

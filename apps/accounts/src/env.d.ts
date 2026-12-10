/// <reference types="vite/client" />

// Variables de entorno que lee la app. Declararlas acá da autocompletado
// y evita errores de tipeo al leer `import.meta.env`.
interface ImportMetaEnv {
  /** `'false'` apaga los mocks de MSW y la app habla con una API real. */
  readonly VITE_USE_MOCKS?: string;
  /** URL base de la API. Por defecto `/api`, que es donde responden los mocks. */
  readonly VITE_API_BASE_URL?: string;
  /** URL de la app de Movimientos para el link del encabezado. Por defecto `http://localhost:5174`. */
  readonly VITE_MOVEMENTS_APP_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

import { createHttpClientPlugin } from '@fe-platform/http-client-vue';
import { createApp } from 'vue';
import App from './app/App.vue';
import { createAppHttpClient } from './app/http-client';
import './style.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';
const MOCKS_ENABLED = import.meta.env.VITE_USE_MOCKS !== 'false';

/**
 * Punto de entrada. Con mocks activos, el Service Worker debe estar listo
 * antes de montar; si no, las primeras peticiones saldrían a la red real.
 * El import es dinámico para que MSW no viaje en el bundle cuando se apaga.
 */
async function bootstrap(): Promise<void> {
  if (MOCKS_ENABLED) {
    const { startMockWorker } = await import('@fe-platform/mock-api/browser');
    await startMockWorker({ baseUrl: API_BASE_URL });
  }

  createApp(App, { mocksEnabled: MOCKS_ENABLED })
    .use(createHttpClientPlugin(createAppHttpClient(API_BASE_URL)))
    .mount('#app');
}

void bootstrap();

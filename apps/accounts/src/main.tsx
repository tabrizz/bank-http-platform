import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { API_BASE_URL, createAppHttpClient } from './app/http-client';
import { ScenarioSwitcher } from './dev/ScenarioSwitcher';
import './index.css';

// Los mocks están activos salvo que se apaguen explícitamente con
// `VITE_USE_MOCKS=false`, por ejemplo para apuntar a una API real.
const useMocks = import.meta.env.VITE_USE_MOCKS !== 'false';

async function bootstrap(): Promise<void> {
  if (useMocks) {
    // Import dinámico: con los mocks apagados, MSW no entra en el bundle principal.
    const { startMockWorker } = await import('@fe-platform/mock-api/browser');
    // Se espera al worker antes de renderizar; si no, las primeras peticiones
    // saldrían a la red antes de que MSW pueda interceptarlas.
    await startMockWorker({ baseUrl: API_BASE_URL });
  }

  const container = document.getElementById('root');
  if (!container) throw new Error('No se encontró el elemento #root en index.html.');

  createRoot(container).render(
    <StrictMode>
      <App client={createAppHttpClient()} toolbar={useMocks ? <ScenarioSwitcher /> : undefined} />
    </StrictMode>,
  );
}

void bootstrap();

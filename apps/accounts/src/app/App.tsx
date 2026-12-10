import type { HttpClient } from '@fe-platform/http-client';
import type { ReactNode } from 'react';
import { AccountsContainer } from '../features/accounts';
import { AppProviders } from './providers';

export interface AppProps {
  client: HttpClient;
  /** Barra opcional sobre el encabezado; `main.tsx` pone ahí el selector de escenarios. */
  toolbar?: ReactNode;
}

/**
 * URL de la app de Movimientos. Son dos aplicaciones independientes (cada
 * una con su build y su puerto), así que se enlazan con un link común y no
 * con un router compartido. Se configura con `VITE_MOVEMENTS_APP_URL`.
 */
const MOVEMENTS_APP_URL = import.meta.env.VITE_MOVEMENTS_APP_URL ?? 'http://localhost:5174';

/** Raíz visual de la app: proveedores, encabezado y la pantalla de cuentas. */
export function App({ client, toolbar }: AppProps) {
  return (
    <AppProviders client={client}>
      <div className="min-h-screen bg-surface font-sans text-ink">
        {toolbar}
        <header className="border-b border-line bg-surface-raised">
          <div className="mx-auto flex max-w-5xl items-start justify-between gap-4 px-4 py-5">
            <div>
              <h1 className="text-2xl font-bold text-brand-900">Cuentas</h1>
              <p className="text-sm text-ink-muted">Consulta tus cuentas y su detalle.</p>
            </div>
            <a
              href={MOVEMENTS_APP_URL}
              className="shrink-0 text-sm font-medium text-brand-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              Ver movimientos <span aria-hidden="true">→</span>
            </a>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-6">
          <AccountsContainer />
        </main>
      </div>
    </AppProviders>
  );
}

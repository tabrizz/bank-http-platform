import type { HttpClient } from '@fe-platform/http-client';
import type { ReactNode } from 'react';
import { AccountsContainer } from '../features/accounts';
import { AppProviders } from './providers';

export interface AppProps {
  client: HttpClient;
  /** Barra opcional sobre el encabezado; `main.tsx` pone ahí el selector de escenarios. */
  toolbar?: ReactNode;
}

/** Raíz visual de la app: proveedores, encabezado y la pantalla de cuentas. */
export function App({ client, toolbar }: AppProps) {
  return (
    <AppProviders client={client}>
      <div className="min-h-screen bg-surface font-sans text-ink">
        {toolbar}
        <header className="border-b border-line bg-surface-raised">
          <div className="mx-auto max-w-5xl px-4 py-5">
            <h1 className="text-2xl font-bold text-brand-900">Cuentas</h1>
            <p className="text-sm text-ink-muted">Consulta tus cuentas y su detalle.</p>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-6">
          <AccountsContainer />
        </main>
      </div>
    </AppProviders>
  );
}

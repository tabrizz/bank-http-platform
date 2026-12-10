import type { HttpClient } from '@fe-platform/http-client';
import { HttpClientProvider } from '@fe-platform/http-client-react';
import type { ReactNode } from 'react';

export interface AppProvidersProps {
  client: HttpClient;
  children: ReactNode;
}

/**
 * Proveedores globales de la app. El cliente llega como prop para que los
 * tests puedan inyectar uno apuntando a su propio servidor de MSW.
 */
export function AppProviders({ client, children }: AppProvidersProps) {
  return <HttpClientProvider client={client}>{children}</HttpClientProvider>;
}

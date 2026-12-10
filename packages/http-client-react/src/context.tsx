import type { HttpClient } from '@fe-platform/http-client';
import { createContext, use, type ReactNode } from 'react';

// `null` como valor por defecto permite distinguir "no hay proveedor" de un
// cliente real y dar un error claro, en vez de fallar más adelante con un
// `undefined is not a function` difícil de rastrear.
const HttpClientContext = createContext<HttpClient | null>(null);

export interface HttpClientProviderProps {
  client: HttpClient;
  children: ReactNode;
}

/**
 * Pone una instancia de `HttpClient` a disposición del árbol de componentes.
 *
 * La aplicación crea el cliente una sola vez, con su URL base, encabezados e
 * interceptores, y los componentes lo obtienen con `useHttpClient`. En los
 * tests basta con envolver el componente con otro cliente apuntando a MSW.
 */
export function HttpClientProvider({ client, children }: HttpClientProviderProps) {
  return <HttpClientContext value={client}>{children}</HttpClientContext>;
}

/**
 * Devuelve el `HttpClient` del `HttpClientProvider` más cercano.
 *
 * @throws Error si se llama fuera de un `HttpClientProvider`.
 */
export function useHttpClient(): HttpClient {
  const client = use(HttpClientContext);
  if (!client) {
    throw new Error(
      'useHttpClient must be used inside an <HttpClientProvider>. Wrap your app (or test) with it.',
    );
  }
  return client;
}

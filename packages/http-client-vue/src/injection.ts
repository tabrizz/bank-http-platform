import type { HttpClient } from '@fe-platform/http-client';
import { inject, provide, type InjectionKey, type Plugin } from 'vue';

/**
 * Clave tipada para inyectar el cliente. Usar un `Symbol` evita choques con
 * otras librerías que también usen provide/inject.
 */
export const HTTP_CLIENT_KEY: InjectionKey<HttpClient> = Symbol('HttpClient');

/**
 * Provee el cliente a los componentes descendientes. Se llama dentro de
 * `setup`; sirve cuando una sección de la app necesita un cliente distinto
 * del global (otra `baseUrl`, otros encabezados).
 */
export function provideHttpClient(client: HttpClient): void {
  provide(HTTP_CLIENT_KEY, client);
}

/**
 * Plugin que registra el cliente para toda la aplicación.
 *
 * @example
 * createApp(App).use(createHttpClientPlugin(createHttpClient({ baseUrl }))).mount('#app');
 */
export function createHttpClientPlugin(client: HttpClient): Plugin {
  return {
    install(app) {
      app.provide(HTTP_CLIENT_KEY, client);
    },
  };
}

/**
 * Devuelve el cliente provisto por el plugin o por `provideHttpClient`.
 *
 * Falla de inmediato si no hay ninguno. Es preferible a devolver
 * `undefined` y descubrir el problema recién al hacer la primera petición.
 */
export function useHttpClient(): HttpClient {
  const client = inject(HTTP_CLIENT_KEY, undefined);
  if (!client) {
    throw new Error(
      'useHttpClient(): no HttpClient was provided. Install createHttpClientPlugin(client) ' +
        'on the app or call provideHttpClient(client) in an ancestor component.',
    );
  }
  return client;
}

import { createHttpClientPlugin } from '@fe-platform/http-client-vue';
import { createMockDb, MOCK_SCENARIO, setScenario } from '@fe-platform/mock-api';
import { createMockServer } from '@fe-platform/mock-api/node';
import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterAll, afterEach, beforeAll, beforeEach, expect, vi } from 'vitest';
import App from '../src/app/App.vue';
import { createAppHttpClient } from '../src/app/http-client';

// Las pruebas de integración usan el cliente real, `fetch` real y la misma
// API simulada que la app en el navegador. Así se prueba lo que ve la
// persona usuaria, no detalles internos de los componentes.

export const API_URL = 'http://localhost/api';
export const db = createMockDb();
export const server = createMockServer({ baseUrl: API_URL, db });

/** Registra el ciclo de vida del servidor de mocks para un archivo de pruebas. */
export function setupMockApi(): void {
  beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
  beforeEach(() => {
    // El reporte de errores escribe en consola; se silencia y se espía.
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => {
    server.resetHandlers();
    db.reset();
    setScenario(MOCK_SCENARIO.NORMAL);
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });
  afterAll(() => server.close());
  enableAutoUnmount(afterEach);
}

/** Monta la app completa, con el cliente creado después de `listen`. */
export function mountApp(props: { mocksEnabled?: boolean } = {}) {
  return mount(App, {
    props,
    attachTo: document.body,
    global: { plugins: [createHttpClientPlugin(createAppHttpClient(API_URL))] },
  });
}

/** Texto visible con los espacios normalizados (Intl usa espacios duros). */
export function textOf(element: Element | null | undefined): string {
  return (element?.textContent ?? '').replaceAll(/\s+/g, ' ').trim();
}

export async function waitForText(text: string): Promise<void> {
  await vi.waitFor(() => expect(textOf(document.body)).toContain(text), { timeout: 3000 });
}

export function getButton(name: string): HTMLButtonElement {
  const button = [...document.body.querySelectorAll('button')].find(
    (element) => textOf(element) === name || element.getAttribute('aria-label') === name,
  );
  if (!button) throw new Error(`Button "${name}" not found`);
  return button;
}

export function getDialog(): HTMLElement | null {
  return document.body.querySelector('[role="dialog"]');
}

/** Descripciones de los movimientos en el orden en que se muestran. */
export function listedDescriptions(): string[] {
  return [...document.body.querySelectorAll('ul[aria-label="Movimientos"] li')].map((item) =>
    textOf(item.querySelector('.truncate')),
  );
}

export function getById<TElement extends HTMLElement>(id: string): TElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Element #${id} not found`);
  return element as TElement;
}

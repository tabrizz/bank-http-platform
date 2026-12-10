import { createMockDb } from '@fe-platform/mock-api';
import { createMockServer } from '@fe-platform/mock-api/node';
import { render } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { App } from '../src/app/App';
import { createAppHttpClient } from '../src/app/http-client';
import { ScenarioSwitcher } from '../src/dev/ScenarioSwitcher';

// URL absoluta: en Node `fetch` no tiene un origen contra el cual resolver `/api`.
export const TEST_BASE_URL = 'http://localhost/api';

export const db = createMockDb();
export const server = createMockServer({ baseUrl: TEST_BASE_URL, db });

/**
 * Monta la app completa, igual que `main.tsx`, con el cliente real
 * apuntando al servidor MSW de Node. El cliente se crea en cada test
 * para que ninguno herede estado del anterior.
 */
export function renderApp(): { user: UserEvent } {
  const user = userEvent.setup();
  const client = createAppHttpClient(TEST_BASE_URL);
  render(<App client={client} toolbar={<ScenarioSwitcher />} />);
  return { user };
}

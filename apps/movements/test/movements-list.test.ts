import { MOCK_SCENARIO, setScenario } from '@fe-platform/mock-api';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import {
  API_URL,
  db,
  getButton,
  getById,
  getDialog,
  listedDescriptions,
  mountApp,
  server,
  setupMockApi,
  textOf,
  waitForText,
} from './support';

setupMockApi();

const SEEDED_NEWEST_FIRST = [
  'Compra en supermercado',
  'Pago a proveedor',
  'Pago de servicios - luz',
  'Transferencia recibida',
  'Abono de sueldo',
];

async function waitForList(expected: string[]): Promise<void> {
  await vi.waitFor(() => expect(listedDescriptions()).toEqual(expected), { timeout: 3000 });
}

describe('Header', () => {
  it('links to the accounts app, which runs as a separate application', () => {
    mountApp();

    const link = [...document.body.querySelectorAll('a')].find((anchor) =>
      textOf(anchor).startsWith('Ver cuentas'),
    );
    expect(link?.getAttribute('href')).toBe('http://localhost:5173');
  });
});

describe('Movements list', () => {
  it('announces loading and then shows the seeded movements newest first', async () => {
    mountApp();

    const status = document.body.querySelector('[role="status"][aria-busy="true"]');
    expect(textOf(status)).toBe('Cargando movimientos…');

    await waitForList(SEEDED_NEWEST_FIRST);
    const items = document.body.querySelectorAll('ul[aria-label="Movimientos"] li');
    expect(textOf(items[0])).toContain('-S/ 89.90');
    expect(textOf(items[0])).toContain('Cargo');
    expect(textOf(items[4])).toContain('+S/ 3,500.00');
    expect(textOf(items[4])).toContain('Abono');
    expect(textOf(items[4])).toContain('Cuenta sueldo');
    expect(document.body.querySelector('[aria-busy="true"]')).toBeNull();
  });

  it('shows the skeleton instead of the previous list when retrying after an error', async () => {
    const user = userEvent.setup();
    mountApp();
    await waitForList(SEEDED_NEWEST_FIRST);
    server.use(
      http.get(`${API_URL}/movements`, () =>
        HttpResponse.json({ code: 'INTERNAL_ERROR', message: 'boom' }, { status: 500 }),
      ),
    );
    await user.selectOptions(getById<HTMLSelectElement>('account-filter'), 'ACC-002');
    await waitForText('No pudimos cargar tus movimientos');
    expect(listedDescriptions()).toEqual([]);

    let releaseResponse: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => {
      releaseResponse = resolve;
    });
    server.resetHandlers();
    server.use(
      http.get(`${API_URL}/movements`, async () => {
        await gate;
        return undefined;
      }),
    );
    await user.click(getButton('Reintentar'));

    await waitForText('Cargando movimientos…');
    expect(listedDescriptions()).toEqual([]);
    expect(textOf(document.body)).not.toContain('Actualizando movimientos…');

    releaseResponse?.();
    await waitForList(['Transferencia recibida']);
  });

  it('keeps the current list visible and announces the update while it reloads', async () => {
    const user = userEvent.setup();
    mountApp();
    await waitForList(SEEDED_NEWEST_FIRST);
    let releaseResponse: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => {
      releaseResponse = resolve;
    });
    server.use(
      http.get(`${API_URL}/movements`, async () => {
        await gate;
        return undefined;
      }),
    );

    await user.selectOptions(getById<HTMLSelectElement>('account-filter'), 'ACC-002');

    await waitForText('Actualizando movimientos…');
    expect(listedDescriptions()).toEqual(SEEDED_NEWEST_FIRST);
    expect(textOf(document.body)).not.toContain('Cargando movimientos…');

    releaseResponse?.();
    await waitForList(['Transferencia recibida']);
    expect(textOf(document.body)).not.toContain('Actualizando movimientos…');
  });

  it('re-fetches and shows only the movements of the selected account', async () => {
    const user = userEvent.setup();
    mountApp();
    await waitForList(SEEDED_NEWEST_FIRST);

    await user.selectOptions(getById<HTMLSelectElement>('account-filter'), 'ACC-002');
    await waitForList(['Transferencia recibida']);

    await user.selectOptions(getById<HTMLSelectElement>('account-filter'), '');
    await waitForList(SEEDED_NEWEST_FIRST);
  });

  it('shows a Spanish error message, reports it once and recovers with "Reintentar"', async () => {
    const user = userEvent.setup();
    setScenario(MOCK_SCENARIO.SERVER_ERROR);
    mountApp();

    await waitForText('No pudimos cargar tus movimientos');
    expect(textOf(document.body.querySelector('[role="alert"]'))).toContain(
      'El servicio no está disponible en este momento. Intenta nuevamente en unos minutos.',
    );
    expect(console.warn).toHaveBeenCalledWith(
      '[http-error]',
      expect.objectContaining({ kind: 'http', status: 500, method: 'GET' }),
    );

    setScenario(MOCK_SCENARIO.NORMAL);
    await user.click(getButton('Reintentar'));

    await waitForList(SEEDED_NEWEST_FIRST);
    expect(document.body.querySelector('[role="alert"]')).toBeNull();
    // Las cuentas también se recuperan: el filtro vuelve a tener opciones.
    await vi.waitFor(() =>
      expect(getById<HTMLSelectElement>('account-filter').options).toHaveLength(4),
    );
  });

  it('shows an empty state when the selected account has no movements', async () => {
    const user = userEvent.setup();
    mountApp();
    await waitForList(SEEDED_NEWEST_FIRST);
    // Se simula una cuenta sin movimientos.
    vi.spyOn(db, 'listMovements').mockReturnValue([]);

    await user.selectOptions(getById<HTMLSelectElement>('account-filter'), 'ACC-003');

    await waitForText('No hay movimientos para mostrar.');
  });

  it('opens an accessible dialog with the movement detail and closes it', async () => {
    const user = userEvent.setup();
    mountApp();
    await waitForList(SEEDED_NEWEST_FIRST);

    await user.click(getButton(textOf(document.body.querySelectorAll('li button')[1])));

    await vi.waitFor(() => expect(textOf(getDialog())).toContain('MOV-005'));
    const dialog = getDialog();
    expect(textOf(dialog)).toContain('Detalle del movimiento');
    expect(textOf(dialog)).toContain('Pago a proveedor');
    expect(textOf(dialog)).toContain('Cuenta corriente negocio');
    expect(textOf(dialog)).toContain('-S/ 2,400.00');
    expect(dialog?.getAttribute('aria-labelledby')).toBeTruthy();

    await user.click(getButton('Cerrar'));
    await vi.waitFor(() => expect(getDialog()).toBeNull());
  });

  it('shows the detail error inside the dialog when the movement cannot be loaded', async () => {
    const user = userEvent.setup();
    mountApp();
    await waitForList(SEEDED_NEWEST_FIRST);

    setScenario(MOCK_SCENARIO.SERVER_ERROR);
    await user.click(
      document.body.querySelectorAll<HTMLButtonElement>('li button')[0] as HTMLButtonElement,
    );

    await vi.waitFor(() => expect(textOf(getDialog())).toContain('No pudimos cargar el detalle'));
    setScenario(MOCK_SCENARIO.NORMAL);
    await user.click(getButton('Reintentar'));
    await vi.waitFor(() => expect(textOf(getDialog())).toContain('MOV-003'));
  });

  it('lets the demo toolbar switch the mock scenario and reloads the screen', async () => {
    const user = userEvent.setup();
    mountApp({ mocksEnabled: true });
    await waitForList(SEEDED_NEWEST_FIRST);

    await user.selectOptions(getById<HTMLSelectElement>('mock-scenario'), 'server-error');

    await waitForText('No pudimos cargar tus movimientos');
  });

  it('hides the demo toolbar when mocks are disabled', () => {
    mountApp();
    expect(document.getElementById('mock-scenario')).toBeNull();
  });
});

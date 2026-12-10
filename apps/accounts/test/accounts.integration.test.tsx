import { setScenario } from '@fe-platform/mock-api';
import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { db, renderApp, server, TEST_BASE_URL } from './render-app';

// Los reintentos de red usan el backoff real (300 ms + 600 ms), así que esos
// casos esperan un poco más que el timeout por defecto de `findBy`.
const RETRY_TIMEOUT = { timeout: 3000 };

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
beforeEach(() => {
  // El reporter escribe en consola; se silencia y se espía para verificarlo.
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  server.resetHandlers();
  db.reset();
  setScenario('normal');
  vi.restoreAllMocks();
});
afterAll(() => server.close());

describe('header', () => {
  it('links to the movements app, which runs as a separate application', () => {
    renderApp();

    const link = screen.getByRole('link', { name: 'Ver movimientos' });
    expect(link.getAttribute('href')).toBe('http://localhost:5174');
  });
});

describe('accounts list', () => {
  it('offers a single retry action when the list fails', async () => {
    server.use(
      http.get(`${TEST_BASE_URL}/accounts`, () =>
        HttpResponse.json({ code: 'INTERNAL_ERROR', message: 'boom' }, { status: 500 }),
      ),
    );
    renderApp();

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByRole('button', { name: 'Reintentar' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Recargar' })).toBeNull();
  });

  it('shows the skeleton instead of the previous list when retrying after an error', async () => {
    const { user } = renderApp();
    await screen.findByRole('list', { name: 'Mis cuentas' });
    server.use(
      http.get(`${TEST_BASE_URL}/accounts`, () =>
        HttpResponse.json({ code: 'INTERNAL_ERROR', message: 'boom' }, { status: 500 }),
      ),
    );
    await user.click(screen.getByRole('button', { name: 'Recargar' }));
    const alert = await screen.findByRole('alert');
    expect(screen.queryByRole('list', { name: 'Mis cuentas' })).toBeNull();

    let releaseResponse: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => {
      releaseResponse = resolve;
    });
    server.resetHandlers();
    server.use(
      http.get(`${TEST_BASE_URL}/accounts`, async () => {
        await gate;
        return undefined;
      }),
    );
    await user.click(within(alert).getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('status', { name: 'Cargando cuentas…' })).toBeTruthy();
    expect(screen.queryByRole('list', { name: 'Mis cuentas' })).toBeNull();
    expect(screen.queryByText('Actualizando cuentas…')).toBeNull();

    releaseResponse?.();
    expect(await screen.findByRole('list', { name: 'Mis cuentas' })).toBeTruthy();
  });

  it('keeps the accounts visible and announces the update while reloading', async () => {
    const { user } = renderApp();
    const list = await screen.findByRole('list', { name: 'Mis cuentas' });
    let releaseResponse: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => {
      releaseResponse = resolve;
    });
    server.use(
      http.get(`${TEST_BASE_URL}/accounts`, async () => {
        await gate;
        return undefined;
      }),
    );

    await user.click(screen.getByRole('button', { name: 'Recargar' }));

    expect(await screen.findByText('Actualizando cuentas…')).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Mis cuentas' })).toBe(list);
    expect(screen.queryByRole('status', { name: 'Cargando cuentas…' })).toBeNull();

    releaseResponse?.();
    await waitFor(() => expect(screen.queryByText('Actualizando cuentas…')).toBeNull());
    expect(screen.getByRole('list', { name: 'Mis cuentas' })).toBeTruthy();
  });

  it('announces the loading state and then renders the seeded accounts', async () => {
    renderApp();

    const loading = screen.getByRole('status', { name: 'Cargando cuentas…' });
    expect(loading.getAttribute('aria-busy')).toBe('true');

    const list = await screen.findByRole('list', { name: 'Mis cuentas' });
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(screen.queryByRole('status', { name: 'Cargando cuentas…' })).toBeNull();

    const first = within(list).getByRole('button', { name: /Cuenta sueldo/ });
    expect(first.textContent).toContain('•••• 1001');
    expect(first.textContent).toMatch(/S\/\s4,850\.75/);
    expect(first.textContent).toContain('Cuenta de ahorros');
    expect(within(list).getByRole('button', { name: /Ahorro dólares/ }).textContent).toMatch(
      /USD\s1,200\.00/,
    );
    expect(
      within(list).getByRole('button', { name: /Cuenta corriente negocio/ }).textContent,
    ).toContain('Cuenta corriente');
  });

  it('shows the server error message and recovers with "Reintentar"', async () => {
    const { user } = renderApp();
    await screen.findByRole('list', { name: 'Mis cuentas' });

    await user.selectOptions(screen.getByLabelText('Simular respuesta'), 'server-error');
    // Cambiar de escenario no recarga nada por sí solo; el usuario reintenta.
    await user.click(screen.getByRole('button', { name: 'Recargar' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(
      'El servicio no está disponible en este momento. Intenta nuevamente en unos minutos.',
    );
    expect(console.warn).toHaveBeenCalledWith(
      '[http-error]',
      expect.objectContaining({ kind: 'http', status: 500, url: `${TEST_BASE_URL}/accounts` }),
    );

    await user.selectOptions(screen.getByLabelText('Simular respuesta'), 'normal');
    await user.click(within(alert).getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('list', { name: 'Mis cuentas' })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows the network message when the request never reaches the server', async () => {
    setScenario('network-error');
    renderApp();

    const alert = await screen.findByRole('alert', {}, RETRY_TIMEOUT);
    expect(alert.textContent).toContain(
      'No pudimos conectarnos. Revisa tu conexión e intenta nuevamente.',
    );
  });

  it('shows the empty state when the customer has no accounts', async () => {
    server.use(http.get(`${TEST_BASE_URL}/accounts`, () => HttpResponse.json([])));
    renderApp();

    expect(await screen.findByText('Aún no tienes cuentas registradas.')).toBeTruthy();
    expect(screen.queryByRole('list', { name: 'Mis cuentas' })).toBeNull();
  });
});

describe('account detail', () => {
  it('opens the detail dialog with the account data and closes it with Escape', async () => {
    const { user } = renderApp();
    const list = await screen.findByRole('list', { name: 'Mis cuentas' });
    // El mock de Node responde sin latencia; se retiene la respuesta para
    // poder observar el estado de carga dentro del diálogo.
    let releaseResponse: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => {
      releaseResponse = resolve;
    });
    server.use(
      http.get(`${TEST_BASE_URL}/accounts/:accountId`, async () => {
        await gate;
        // Sin respuesta propia, MSW sigue con el handler original del mock.
        return undefined;
      }),
    );

    await user.click(within(list).getByRole('button', { name: /Cuenta sueldo/ }));

    const dialog = await screen.findByRole('dialog', { name: 'Cuenta sueldo' });
    expect(within(dialog).getByRole('status', { name: 'Cargando detalle…' })).toBeTruthy();
    releaseResponse?.();
    expect(await within(dialog).findByText('191-0000001-0-01')).toBeTruthy();
    expect(within(dialog).getByText('Cliente Demo')).toBeTruthy();
    expect(within(dialog).getByText('15 de marzo de 2021')).toBeTruthy();
    expect(within(dialog).getByText(/S\/\s4,850\.75/)).toBeTruthy();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes the dialog with the "Cerrar" button', async () => {
    const { user } = renderApp();
    const list = await screen.findByRole('list', { name: 'Mis cuentas' });
    await user.click(within(list).getByRole('button', { name: /Ahorro dólares/ }));

    const dialog = await screen.findByRole('dialog', { name: 'Ahorro dólares' });
    await within(dialog).findByText('191-0000002-1-02');
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }));

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the API message inside the dialog when the account does not exist', async () => {
    const { user } = renderApp();
    const list = await screen.findByRole('list', { name: 'Mis cuentas' });
    // La cuenta desaparece entre el listado y el detalle, como en un backend real.
    server.use(
      http.get(`${TEST_BASE_URL}/accounts/:accountId`, () =>
        HttpResponse.json(
          { code: 'ACCOUNT_NOT_FOUND', message: 'La cuenta no existe.' },
          { status: 404 },
        ),
      ),
    );

    await user.click(within(list).getByRole('button', { name: /Cuenta sueldo/ }));

    const dialog = await screen.findByRole('dialog', { name: 'Cuenta sueldo' });
    const alert = await within(dialog).findByRole('alert');
    expect(alert.textContent).toContain('La cuenta no existe.');
    // La lista sigue visible detrás del diálogo: el error es local al detalle.
    expect(screen.queryByRole('status', { name: 'Cargando cuentas…' })).toBeNull();
  });

  it('retries the detail request from inside the dialog', async () => {
    const { user } = renderApp();
    const list = await screen.findByRole('list', { name: 'Mis cuentas' });
    setScenario('server-error');

    await user.click(within(list).getByRole('button', { name: /Cuenta corriente negocio/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Cuenta corriente negocio' });
    const alert = await within(dialog).findByRole('alert');

    setScenario('normal');
    await user.click(within(alert).getByRole('button', { name: 'Reintentar' }));

    expect(await within(dialog).findByText('193-0000003-0-03')).toBeTruthy();
    expect(within(dialog).queryByRole('alert')).toBeNull();
  });
});

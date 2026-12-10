import { http } from 'msw';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  API_URL,
  getButton,
  getById,
  getDialog,
  listedDescriptions,
  mountApp,
  server,
  textOf,
  setupMockApi,
  waitForText,
} from './support';

setupMockApi();

interface FormValues {
  accountId: string;
  type: 'Abono' | 'Cargo';
  amount: string;
  description: string;
}

/** Abre el diálogo y completa el formulario como lo haría una persona. */
async function fillForm(user: ReturnType<typeof userEvent.setup>, values: FormValues) {
  await vi.waitFor(() => expect(getButton('Registrar movimiento').disabled).toBe(false));
  await user.click(getButton('Registrar movimiento'));
  await vi.waitFor(() => expect(getDialog()).not.toBeNull());

  await user.selectOptions(getById<HTMLSelectElement>('movement-account'), values.accountId);
  const radio = [...document.body.querySelectorAll<HTMLInputElement>('input[type="radio"]')].find(
    (input) => textOf(input.parentElement) === values.type,
  );
  if (radio) await user.click(radio);
  if (values.amount) await user.type(getById('movement-amount'), values.amount);
  if (values.description) await user.type(getById('movement-description'), values.description);
}

function countPosts(): () => number {
  let posts = 0;
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'POST') posts += 1;
  });
  return () => posts;
}

describe('Register movement', () => {
  it('closes the dialog, announces success and shows the new movement first', async () => {
    const user = userEvent.setup();
    mountApp();
    await waitForText('Compra en supermercado');

    await fillForm(user, {
      accountId: 'ACC-001',
      type: 'Abono',
      amount: '250',
      description: 'Venta de prueba',
    });
    await user.click(getButton('Registrar'));

    await vi.waitFor(() => expect(getDialog()).toBeNull());
    const status = [...document.body.querySelectorAll('[role="status"]')].map(textOf);
    expect(status).toContain('Movimiento registrado: Venta de prueba.');
    await vi.waitFor(() => expect(listedDescriptions()[0]).toBe('Venta de prueba'));
    const first = document.body.querySelector('ul[aria-label="Movimientos"] li');
    expect(textOf(first)).toContain('+S/ 250.00');
    expect(listedDescriptions()).toHaveLength(6);
  });

  it('keeps the form open and shows the server field message on a 422', async () => {
    const user = userEvent.setup();
    mountApp();
    await waitForText('Compra en supermercado');

    await fillForm(user, {
      accountId: 'ACC-002',
      type: 'Cargo',
      amount: '5000',
      description: 'Retiro grande',
    });
    await user.click(getButton('Registrar'));

    await waitForText('Saldo insuficiente.');
    const amount = getById<HTMLInputElement>('movement-amount');
    expect(amount.getAttribute('aria-invalid')).toBe('true');
    expect(amount.getAttribute('aria-describedby')).toBe('movement-amount-error');
    expect(textOf(getById('movement-amount-error'))).toBe('Saldo insuficiente.');
    expect(textOf(getDialog()?.querySelector('[role="alert"]'))).toBe(
      'El saldo de la cuenta no alcanza para este cargo.',
    );
    expect(getDialog()).not.toBeNull();
    expect(listedDescriptions()).toHaveLength(5);
  });

  it('blocks an empty description on the client without calling the server', async () => {
    const user = userEvent.setup();
    const posts = countPosts();
    mountApp();
    await waitForText('Compra en supermercado');

    await fillForm(user, { accountId: 'ACC-001', type: 'Abono', amount: '10', description: '' });
    await user.click(getButton('Registrar'));

    const description = getById<HTMLInputElement>('movement-description');
    expect(textOf(getById('movement-description-error'))).toBe('Ingresa una descripción.');
    expect(description.getAttribute('aria-invalid')).toBe('true');
    expect(posts()).toBe(0);
    expect(getDialog()).not.toBeNull();
  });

  it('disables the submit button while the request is in flight', async () => {
    const user = userEvent.setup();
    let release: () => void = () => undefined;
    server.use(
      http.post(
        `${API_URL}/movements`,
        () =>
          new Promise<Response>((resolve) => {
            release = () =>
              resolve(Response.json({ code: 'X', message: 'Fallo' }, { status: 400 }));
          }),
      ),
    );
    mountApp();
    await waitForText('Compra en supermercado');

    await fillForm(user, {
      accountId: 'ACC-001',
      type: 'Abono',
      amount: '10',
      description: 'Pago',
    });
    await user.click(getButton('Registrar'));

    await vi.waitFor(() => expect(getButton('Registrando...').disabled).toBe(true));
    release();
    await waitForText('Fallo');
    expect(getButton('Registrar').disabled).toBe(false);
  });

  it('closes the dialog without registering when the user cancels', async () => {
    const user = userEvent.setup();
    mountApp();
    await waitForText('Compra en supermercado');

    await fillForm(user, { accountId: 'ACC-001', type: 'Abono', amount: '10', description: 'X' });
    await user.click(getButton('Cancelar'));

    await vi.waitFor(() => expect(getDialog()).toBeNull());
    expect(listedDescriptions()).toHaveLength(5);
  });
});

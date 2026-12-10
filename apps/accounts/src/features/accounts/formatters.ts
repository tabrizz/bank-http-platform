import { ACCOUNT_TYPE, type AccountType, type Currency } from './types';

const LOCALE = 'es-PE';

const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  [ACCOUNT_TYPE.SAVINGS]: 'Cuenta de ahorros',
  [ACCOUNT_TYPE.CHECKING]: 'Cuenta corriente',
};

// Se crea un formateador por moneda y se reutiliza; construirlos en cada
// render es caro y el resultado es siempre el mismo.
const currencyFormatters = new Map<Currency, Intl.NumberFormat>();

/** Da formato a un monto en su moneda, por ejemplo `S/ 4,850.75`. */
export function formatCurrency(amount: number, currency: Currency): string {
  let formatter = currencyFormatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat(LOCALE, { style: 'currency', currency });
    currencyFormatters.set(currency, formatter);
  }
  return formatter.format(amount);
}

/** Nombre del tipo de cuenta para mostrar en pantalla. */
export function formatAccountType(type: AccountType): string {
  return ACCOUNT_TYPE_LABEL[type];
}

/**
 * Oculta el número de cuenta y deja visibles los últimos cuatro dígitos,
 * suficientes para que la persona reconozca su cuenta en el listado.
 */
export function maskAccountNumber(accountNumber: string): string {
  const digits = accountNumber.replaceAll(/\D/g, '');
  return `•••• ${digits.slice(-4)}`;
}

// La fecha de apertura llega a medianoche UTC; formatearla en la zona local
// del navegador podría mostrar el día anterior.
const dateFormatter = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long', timeZone: 'UTC' });

/** Da formato a una fecha ISO como `15 de marzo de 2021`. */
export function formatDate(isoDate: string): string {
  return dateFormatter.format(new Date(isoDate));
}

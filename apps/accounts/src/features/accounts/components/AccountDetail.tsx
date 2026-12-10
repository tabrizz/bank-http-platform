import { formatAccountType, formatCurrency, formatDate } from '../formatters';
import type { Account } from '../types';

export interface AccountDetailProps {
  account: Account;
}

/** Datos completos de una cuenta, como lista de definiciones. */
export function AccountDetail({ account }: AccountDetailProps) {
  const rows = [
    { term: 'Saldo disponible', value: formatCurrency(account.balance, account.currency) },
    { term: 'Número de cuenta', value: account.number },
    { term: 'Tipo', value: formatAccountType(account.type) },
    { term: 'Moneda', value: account.currency },
    { term: 'Titular', value: account.holder },
    { term: 'Fecha de apertura', value: formatDate(account.openedAt) },
  ];

  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
      {rows.map((row) => (
        <div key={row.term} className="flex flex-col">
          <dt className="text-xs text-ink-muted">{row.term}</dt>
          <dd className="font-medium text-ink tabular-nums">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

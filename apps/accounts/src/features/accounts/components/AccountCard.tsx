import { formatAccountType, formatCurrency, maskAccountNumber } from '../formatters';
import type { Account } from '../types';

export interface AccountCardProps {
  account: Account;
  onSelect: (accountId: string) => void;
}

/**
 * Tarjeta de una cuenta en el listado. Toda la tarjeta es un `<button>`
 * nativo, así se puede abrir el detalle con teclado sin código extra.
 */
export function AccountCard({ account, onSelect }: AccountCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(account.id)}
      className="flex w-full flex-col gap-3 rounded-card border border-line bg-surface-raised p-5 text-left shadow-sm transition hover:border-brand-500 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
    >
      <span className="flex items-start justify-between gap-2">
        <span className="font-semibold text-ink">{account.alias}</span>
        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
          {account.currency}
        </span>
      </span>
      <span className="text-sm text-ink-muted">
        {formatAccountType(account.type)} · {maskAccountNumber(account.number)}
      </span>
      <span className="flex flex-col">
        <span className="text-xs text-ink-muted">Saldo disponible</span>
        <span className="text-xl font-semibold text-ink tabular-nums">
          {formatCurrency(account.balance, account.currency)}
        </span>
      </span>
    </button>
  );
}

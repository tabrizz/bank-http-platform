import type { Account } from '../types';
import { AccountCard } from './AccountCard';

export interface AccountListProps {
  accounts: Account[];
  onSelect: (accountId: string) => void;
}

/** Grilla de cuentas: una columna en móvil y hasta tres en pantallas anchas. */
export function AccountList({ accounts, onSelect }: AccountListProps) {
  return (
    <ul aria-label="Mis cuentas" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {accounts.map((account) => (
        <li key={account.id}>
          <AccountCard account={account} onSelect={onSelect} />
        </li>
      ))}
    </ul>
  );
}

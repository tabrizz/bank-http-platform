import { useQuery } from '@fe-platform/http-client-react';
import { useState } from 'react';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { ErrorState } from '../../../shared/ui/ErrorState';
import { LoadingState } from '../../../shared/ui/LoadingState';
import { useAccountsService } from '../api/accounts-service';
import { AccountList } from '../components/AccountList';
import { AccountDetailContainer } from './AccountDetailContainer';

/**
 * Pantalla "Mis cuentas". Es el único componente de la feature que consulta
 * el listado y decide entre carga, error, vacío o datos; los componentes de
 * `components/` solo pintan lo que reciben.
 */
export function AccountsContainer() {
  const { listAccounts } = useAccountsService();
  const accounts = useQuery(listAccounts, []);
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);

  const selected = accounts.data?.find((account) => account.id === selectedId);

  return (
    <section
      aria-labelledby="accounts-title"
      aria-busy={accounts.isLoading}
      className="flex flex-col gap-4"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id="accounts-title" className="text-xl font-semibold text-ink">
          Mis cuentas
        </h2>
        <button
          type="button"
          onClick={() => void accounts.refetch()}
          disabled={accounts.isLoading}
          className="rounded-md border border-line bg-surface-raised px-3 py-1.5 text-sm font-medium text-ink hover:border-brand-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Recargar
        </button>
      </div>

      {renderContent()}

      <AccountDetailContainer
        accountId={selected?.id}
        title={selected?.alias ?? ''}
        onClose={() => setSelectedId(undefined)}
      />
    </section>
  );

  // El error va antes que los datos: si una recarga falla, la persona debe
  // enterarse aunque haya un listado anterior en memoria.
  function renderContent() {
    if (accounts.isError) {
      return <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />;
    }
    if (!accounts.data) return <LoadingState label="Cargando cuentas…" />;
    if (accounts.data.length === 0) {
      return <EmptyState>Aún no tienes cuentas registradas.</EmptyState>;
    }
    return <AccountList accounts={accounts.data} onSelect={setSelectedId} />;
  }
}

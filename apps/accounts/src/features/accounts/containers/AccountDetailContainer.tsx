import { useQuery } from '@fe-platform/http-client-react';
import { ErrorState } from '../../../shared/ui/ErrorState';
import { LoadingState } from '../../../shared/ui/LoadingState';
import { useAccountsService } from '../api/accounts-service';
import { AccountDetail } from '../components/AccountDetail';
import { AccountDetailDialog } from '../components/AccountDetailDialog';

export interface AccountDetailContainerProps {
  /** Cuenta seleccionada; `undefined` mantiene el diálogo cerrado. */
  accountId: string | undefined;
  /** Alias que ya se conoce por el listado; titula el diálogo mientras carga el detalle. */
  title: string;
  onClose: () => void;
}

/**
 * Consulta el detalle de la cuenta seleccionada y decide qué mostrar dentro
 * del diálogo. La consulta queda en pausa (`enabled: false`) mientras no hay
 * selección, y al cambiar de cuenta se cancela la petición anterior.
 */
export function AccountDetailContainer({ accountId, title, onClose }: AccountDetailContainerProps) {
  const { getAccount } = useAccountsService();
  const detail = useQuery(getAccount, [accountId ?? ''], { enabled: accountId !== undefined });

  return (
    <AccountDetailDialog
      title={title}
      open={accountId !== undefined}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {renderContent()}
    </AccountDetailDialog>
  );

  // `isLoading` va primero a propósito: el store conserva el dato anterior
  // mientras recarga, y acá eso mostraría por un instante la cuenta previa.
  function renderContent() {
    if (detail.isLoading || detail.isIdle)
      return <LoadingState label="Cargando detalle…" rows={2} />;
    if (detail.isError || !detail.data) {
      return <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />;
    }
    return <AccountDetail account={detail.data} />;
  }
}

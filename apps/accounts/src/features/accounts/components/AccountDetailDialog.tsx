import { Dialog } from 'radix-ui';
import type { ReactNode } from 'react';

export interface AccountDetailDialogProps {
  /** Título visible y nombre accesible del diálogo (el alias de la cuenta). */
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}

/**
 * Marco del diálogo de detalle. Radix se encarga de lo difícil de un modal
 * accesible: atrapar el foco, cerrar con Escape, devolver el foco al botón
 * que lo abrió y enlazar el título como nombre del diálogo. El contenido
 * llega por `children`, así este componente no sabe nada de peticiones.
 */
export function AccountDetailDialog({
  title,
  open,
  onOpenChange,
  children,
}: AccountDetailDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-ink/40" />
        <Dialog.Content className="fixed inset-x-4 top-1/2 mx-auto flex max-w-lg -translate-y-1/2 flex-col gap-5 rounded-card bg-surface-raised p-6 shadow-xl focus:outline-none">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-lg font-semibold text-ink">{title}</Dialog.Title>
              <Dialog.Description className="text-sm text-ink-muted">
                Detalle de la cuenta
              </Dialog.Description>
            </div>
            <Dialog.Close className="rounded-md border border-line px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
              Cerrar
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

import type { ReactNode } from 'react';

export interface EmptyStateProps {
  children: ReactNode;
}

/** Mensaje para cuando la consulta salió bien pero no trajo resultados. */
export function EmptyState({ children }: EmptyStateProps) {
  return (
    <div className="rounded-card border border-dashed border-line bg-surface-raised p-8 text-center text-ink-muted">
      <p>{children}</p>
    </div>
  );
}

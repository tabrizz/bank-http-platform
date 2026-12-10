export interface LoadingStateProps {
  /** Texto que anuncian los lectores de pantalla, por ejemplo "Cargando cuentas…". */
  label: string;
  /** Cantidad de filas del esqueleto; conviene que se parezca al contenido real. */
  rows?: number;
}

/**
 * Esqueleto de carga accesible. `role="status"` hace que el lector de
 * pantalla anuncie `label`, y `aria-busy` indica que la región aún se está
 * llenando. Las barras grises son decorativas y quedan fuera del árbol accesible.
 */
export function LoadingState({ label, rows = 3 }: LoadingStateProps) {
  return (
    <div role="status" aria-label={label} aria-busy="true" className="flex flex-col gap-3">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="h-20 animate-pulse rounded-card border border-line bg-surface-raised motion-reduce:animate-none"
        />
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}

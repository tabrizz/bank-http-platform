export interface LoadingStateProps {
  /** Texto que anuncian los lectores de pantalla, por ejemplo "Cargando cuentas…". */
  label: string;
  /** Cantidad de bloques del esqueleto; conviene que se parezca al contenido real. */
  rows?: number;
  /**
   * Forma del contenido que reemplaza. `stack` son filas apiladas (un detalle);
   * `grid` imita la grilla de tarjetas de `AccountList`, así la pantalla no
   * "salta" de una columna a tres cuando llegan los datos.
   */
  layout?: 'stack' | 'grid';
}

const LAYOUT_CLASSES = {
  stack: { container: 'flex flex-col gap-3', block: 'h-20' },
  grid: { container: 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3', block: 'h-38' },
} as const;

/**
 * Esqueleto de carga accesible. `role="status"` hace que el lector de
 * pantalla anuncie `label`, y `aria-busy` indica que la región aún se está
 * llenando. Las barras grises son decorativas y quedan fuera del árbol accesible.
 */
export function LoadingState({ label, rows = 3, layout = 'stack' }: LoadingStateProps) {
  const classes = LAYOUT_CLASSES[layout];
  return (
    <div role="status" aria-label={label} aria-busy="true" className={classes.container}>
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className={`${classes.block} animate-pulse rounded-card border border-line bg-surface-raised motion-reduce:animate-none`}
        />
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}

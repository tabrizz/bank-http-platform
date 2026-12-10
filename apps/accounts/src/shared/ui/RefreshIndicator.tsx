export interface RefreshIndicatorProps {
  /** Si hay una recarga en curso. */
  active: boolean;
  /** Texto visible y anunciado, por ejemplo "Actualizando cuentas…". */
  label: string;
}

/**
 * Aviso discreto de que una lista que ya tiene datos se está actualizando.
 *
 * Acompaña el patrón stale-while-revalidate: los datos anteriores siguen en
 * pantalla y este indicador avisa que vienen datos nuevos, sin taparlos ni
 * bloquear la interacción. La región `role="status"` se renderiza siempre,
 * vacía cuando no hay recarga, porque los lectores de pantalla solo anuncian
 * cambios en regiones que ya estaban en el DOM.
 */
export function RefreshIndicator({ active, label }: RefreshIndicatorProps) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-sm text-ink-muted">
      {active && (
        <>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className="size-4 animate-spin motion-reduce:animate-none"
          >
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" opacity="0.25" />
            <path fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
          </svg>
          {label}
        </>
      )}
    </span>
  );
}

import type { HttpError } from '@fe-platform/http-client';
import { getErrorMessage } from '@fe-platform/error-messages';

export interface ErrorStateProps {
  error: HttpError | undefined;
  /** Acción del botón "Reintentar"; normalmente el `refetch` de la consulta. */
  onRetry: () => void;
}

/**
 * Bloque de error con un mensaje comprensible y la opción de reintentar.
 * `role="alert"` hace que el lector de pantalla lo anuncie apenas aparece.
 */
export function ErrorState({ error, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-card border border-danger-600/30 bg-danger-50 p-4 text-danger-700"
    >
      <p className="font-medium">{getErrorMessage(error)}</p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-md bg-danger-600 px-4 py-2 text-sm font-semibold text-white hover:bg-danger-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger-700"
      >
        Reintentar
      </button>
    </div>
  );
}

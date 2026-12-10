import type { PathParams, QueryParams } from './types';

const PATH_PARAM_PATTERN = /:([A-Za-z_]\w*)/g;

/**
 * Reemplaza los segmentos `:nombre` de la ruta con valores codificados.
 *
 * Si falta un parámetro se lanza un `TypeError`: es preferible fallar acá
 * que mandar al servidor una URL como `/accounts/:id`. No es un `HttpError`
 * porque no es una falla del servicio sino un error de programación del
 * consumidor; por eso tampoco se reintenta ni se reporta a `onError`.
 */
export function interpolatePath(path: string, params: PathParams = {}): string {
  return path.replaceAll(PATH_PARAM_PATTERN, (_match, key: string) => {
    const value = params[key];
    if (value === undefined) {
      throw new TypeError(`Missing value for path parameter ":${key}" in "${path}"`);
    }
    return encodeURIComponent(String(value));
  });
}

/** Arma el query string y descarta los valores `null` o `undefined`. */
export function buildQueryString(query: QueryParams = {}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== null && value !== undefined) {
      search.append(key, String(value));
    }
  }
  const serialized = search.toString();
  return serialized ? `?${serialized}` : '';
}

/**
 * Une la URL base con la ruta sin duplicar ni perder barras:
 * `https://api.test/v1/` + `/accounts` → `https://api.test/v1/accounts`.
 */
export function buildUrl(
  baseUrl: string,
  path: string,
  params?: PathParams,
  query?: QueryParams,
): string {
  const base = trimSlashes(baseUrl, 'end');
  const resolvedPath = trimSlashes(interpolatePath(path, params), 'start');
  const joined = resolvedPath ? `${base}/${resolvedPath}` : base;
  return `${joined}${buildQueryString(query)}`;
}

/**
 * Quita barras al inicio o al final recorriendo el string. Se evita la
 * regex `/\/+$/` porque tiene backtracking super-lineal: con una entrada
 * maliciosa llena de barras se vuelve lenta (riesgo de ReDoS, que la regla
 * `sonarjs/slow-regex` del lint marca como vulnerabilidad).
 */
function trimSlashes(value: string, side: 'start' | 'end'): string {
  let start = 0;
  let end = value.length;
  if (side === 'start') {
    while (start < end && value[start] === '/') start++;
  } else {
    while (end > start && value[end - 1] === '/') end--;
  }
  return value.slice(start, end);
}

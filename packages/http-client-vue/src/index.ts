// API pública del adaptador para Vue. El core no se reexporta a propósito:
// es una peerDependency y la app lo importa directo, así hay una sola copia
// de `HttpError` y del store en el bundle.
export {
  createHttpClientPlugin,
  HTTP_CLIENT_KEY,
  provideHttpClient,
  useHttpClient,
} from './injection';
export { useMutation, type MutationResult } from './use-mutation';
export { useQuery, type QueryOptions, type QueryResult } from './use-query';

// API pública del adaptador para React. No reexporta nada del núcleo: las
// aplicaciones lo importan directo de `@fe-platform/http-client`, que es
// peer dependency, para que exista una sola copia de `HttpError` y del store.
export { HttpClientProvider, useHttpClient, type HttpClientProviderProps } from './context';
export { useMutation } from './use-mutation';
export { useQuery } from './use-query';
export type { MutationResult, QueryOptions, QueryResult, RequestFlags } from './types';

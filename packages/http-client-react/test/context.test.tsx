import { createHttpClient } from '@fe-platform/http-client';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { HttpClientProvider, useHttpClient } from '../src';

describe('HttpClientProvider / useHttpClient', () => {
  it('exposes the client given to the provider', () => {
    const client = createHttpClient({ baseUrl: 'https://api.bank.test' });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <HttpClientProvider client={client}>{children}</HttpClientProvider>
    );

    const { result } = renderHook(() => useHttpClient(), { wrapper });

    expect(result.current).toBe(client);
  });

  it('throws a descriptive error when used outside the provider', () => {
    expect(() => renderHook(() => useHttpClient())).toThrow(
      'useHttpClient must be used inside an <HttpClientProvider>',
    );
  });
});

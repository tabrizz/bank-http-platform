import { createHttpClient } from '@fe-platform/http-client';
import { mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import { describe, expect, it } from 'vitest';
import { createHttpClientPlugin, HTTP_CLIENT_KEY, provideHttpClient, useHttpClient } from '../src';
import { withSetup } from './helpers';

const client = createHttpClient({ baseUrl: 'https://api.bank.test/v1' });

describe('client injection', () => {
  it('createHttpClientPlugin makes the client available to useHttpClient', () => {
    const { result } = withSetup(() => useHttpClient(), [createHttpClientPlugin(client)]);

    expect(result).toBe(client);
  });

  it('provideHttpClient exposes the client to descendant components', () => {
    let received: unknown;
    const Child = defineComponent({
      setup() {
        received = useHttpClient();
        return () => h('span');
      },
    });
    const Parent = defineComponent({
      setup() {
        provideHttpClient(client);
        return () => h(Child);
      },
    });

    mount(Parent);

    expect(received).toBe(client);
  });

  it('uses a typed injection key that can be read with plain inject', () => {
    expect(typeof HTTP_CLIENT_KEY).toBe('symbol');
  });

  it('useHttpClient throws a descriptive error when nothing was provided', () => {
    const { result } = withSetup(() => {
      try {
        useHttpClient();
        return undefined;
      } catch (error) {
        return error;
      }
    });

    expect(result).toBeInstanceOf(Error);
    expect((result as Error).message).toMatch(/no HttpClient was provided/i);
  });
});

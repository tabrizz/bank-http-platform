import { mount } from '@vue/test-utils';
import { defineComponent, h, type Plugin } from 'vue';

// Monta un componente mínimo para ejecutar el composable dentro de un
// `setup` real: así funcionan inject, el effect scope y el desmontaje.
export function withSetup<T>(composable: () => T, plugins: Plugin[] = []) {
  const box: { value?: T } = {};
  const wrapper = mount(
    defineComponent({
      setup() {
        box.value = composable();
        return () => h('div');
      },
    }),
    { global: { plugins } },
  );
  if (!('value' in box)) throw new Error('The composable did not run');
  return { result: box.value as T, unmount: () => wrapper.unmount() };
}

export interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
}

// Promesa controlable desde el test, para observar el estado `loading`.
export function deferred<T>(): Deferred<T> {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason: unknown) => void = () => undefined;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

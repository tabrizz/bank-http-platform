<script setup lang="ts">
import type { AccountOption } from '../types';

/**
 * Selector de cuenta para filtrar la lista. Cadena vacía significa
 * "todas las cuentas". Es un `v-model` porque el valor elegido pertenece
 * al contenedor, y este componente solo lo edita.
 */
defineProps<{ accounts: AccountOption[]; disabled: boolean }>();

const accountId = defineModel<string>({ required: true });
</script>

<template>
  <div class="flex flex-col gap-1">
    <label for="account-filter" class="text-sm font-medium text-ink">Cuenta</label>
    <select
      id="account-filter"
      v-model="accountId"
      :disabled="disabled"
      class="w-full rounded-lg border border-line bg-surface-raised px-3 py-2 text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600 disabled:opacity-60 sm:w-72"
    >
      <option value="">Todas las cuentas</option>
      <option v-for="account in accounts" :key="account.id" :value="account.id">
        {{ account.alias }} ({{ account.currency }})
      </option>
    </select>
  </div>
</template>

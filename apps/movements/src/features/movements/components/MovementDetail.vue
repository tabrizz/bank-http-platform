<script setup lang="ts">
import { computed } from 'vue';
import { formatDateTime, formatMovementType, formatSignedAmount } from '../formatters';
import type { Movement } from '../types';

/** Datos de un movimiento en formato de lista de definiciones. */
const { movement, accountAlias } = defineProps<{
  movement: Movement;
  accountAlias: string;
}>();

const rows = computed(() => [
  { term: 'Descripción', value: movement.description },
  { term: 'Tipo', value: formatMovementType(movement.type) },
  {
    term: 'Monto',
    value: formatSignedAmount(movement.amount, movement.currency, movement.type),
  },
  { term: 'Fecha', value: formatDateTime(movement.date) },
  { term: 'Cuenta', value: accountAlias },
  { term: 'Código', value: movement.id },
]);
</script>

<template>
  <dl class="divide-y divide-line">
    <div v-for="row in rows" :key="row.term" class="flex justify-between gap-4 py-2 text-sm">
      <dt class="text-ink-muted">{{ row.term }}</dt>
      <dd class="text-right font-medium text-ink">{{ row.value }}</dd>
    </div>
  </dl>
</template>

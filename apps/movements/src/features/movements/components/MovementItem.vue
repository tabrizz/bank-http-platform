<script setup lang="ts">
import { computed } from 'vue';
import { formatDateTime, formatMovementType, formatSignedAmount } from '../formatters';
import { MOVEMENT_TYPE, type Movement } from '../types';

/** Fila de la lista. Todo el renglón es un botón para abrir el detalle. */
const { movement, accountAlias } = defineProps<{
  movement: Movement;
  accountAlias: string;
}>();

const emit = defineEmits<{ select: [movementId: string] }>();

const isCredit = computed(() => movement.type === MOVEMENT_TYPE.CREDIT);
const amount = computed(() =>
  formatSignedAmount(movement.amount, movement.currency, movement.type),
);
</script>

<template>
  <li>
    <button
      type="button"
      class="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-brand-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600"
      @click="emit('select', movement.id)"
    >
      <span class="min-w-0">
        <span class="block truncate font-medium text-ink">{{ movement.description }}</span>
        <span class="block text-sm text-ink-muted">
          {{ formatDateTime(movement.date) }} · {{ accountAlias }}
        </span>
      </span>
      <span class="shrink-0 text-right">
        <span
          class="block font-semibold tabular-nums"
          :class="isCredit ? 'text-success-700' : 'text-danger-700'"
        >
          {{ amount }}
        </span>
        <span class="block text-xs text-ink-muted">{{ formatMovementType(movement.type) }}</span>
      </span>
    </button>
  </li>
</template>

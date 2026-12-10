<script setup lang="ts">
import type { Movement } from '../types';
import MovementItem from './MovementItem.vue';

/**
 * Lista de movimientos ya ordenada por el backend (más reciente primero).
 * Recibe los alias por id para no repetir la búsqueda en cada fila.
 */
defineProps<{
  movements: Movement[];
  accountNames: Record<string, string>;
}>();

const emit = defineEmits<{ select: [movementId: string] }>();
</script>

<template>
  <ul
    aria-label="Movimientos"
    class="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface-raised"
  >
    <MovementItem
      v-for="movement in movements"
      :key="movement.id"
      :movement="movement"
      :account-alias="accountNames[movement.accountId] ?? movement.accountId"
      @select="emit('select', $event)"
    />
  </ul>
</template>

<script setup lang="ts">
/**
 * Esqueleto de carga. El texto oculto en `role="status"` es lo que
 * anuncia un lector de pantalla; las barras grises son solo visuales.
 */
const { label = 'Cargando...', rows = 3 } = defineProps<{
  label?: string;
  rows?: number;
}>();
</script>

<template>
  <div role="status" aria-busy="true" aria-live="polite" class="space-y-3">
    <span class="sr-only">{{ label }}</span>
    <div
      v-for="row in rows"
      :key="row"
      aria-hidden="true"
      class="h-14 animate-pulse rounded-card bg-line motion-reduce:animate-none"
    />
  </div>
</template>

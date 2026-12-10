<script setup lang="ts">
/** Mensaje para cuando una consulta responde bien pero sin resultados. */
defineProps<{ message: string }>();
</script>

<template>
  <p class="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-muted">
    {{ message }}
  </p>
</template>

<script setup lang="ts">
import type { HttpError } from '@fe-platform/http-client';
import { computed } from 'vue';
import { getErrorMessage } from '@fe-platform/error-messages';

/**
 * Bloque de error con opción de reintentar. Solo muestra y avisa: quién
 * reintenta y cómo lo decide el contenedor que escucha `retry`.
 */
const { error, title = 'No pudimos cargar la información' } = defineProps<{
  error: HttpError | undefined;
  title?: string;
}>();

const emit = defineEmits<{ retry: [] }>();

const message = computed(() => getErrorMessage(error));
</script>

<template>
  <div role="alert" class="rounded-card border border-danger-600/30 bg-danger-50 p-4">
    <p class="font-semibold text-danger-700">{{ title }}</p>
    <p class="mt-1 text-sm text-ink">{{ message }}</p>
    <button
      type="button"
      class="mt-3 rounded-lg border border-danger-600 px-3 py-1.5 text-sm font-medium text-danger-700 hover:bg-danger-600 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger-600"
      @click="emit('retry')"
    >
      Reintentar
    </button>
  </div>
</template>

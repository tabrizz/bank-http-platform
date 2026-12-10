<script setup lang="ts">
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui';

/**
 * Diálogo modal con el estilo de la app. Reka UI resuelve la parte difícil
 * de accesibilidad: atrapa el foco, cierra con Escape, devuelve el foco al
 * salir y vincula título y descripción con `aria-labelledby`/`aria-describedby`.
 */
defineProps<{ title: string; description: string }>();

const open = defineModel<boolean>('open', { required: true });
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-40 bg-ink/40" />
      <DialogContent
        class="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-card bg-surface-raised p-6 text-ink shadow-xl focus:outline-none"
      >
        <DialogTitle class="pr-8 text-lg font-semibold">{{ title }}</DialogTitle>
        <DialogDescription class="mt-1 mb-4 text-sm text-ink-muted">
          {{ description }}
        </DialogDescription>
        <slot />
        <DialogClose
          aria-label="Cerrar"
          class="absolute top-4 right-4 rounded-md px-2 text-xl leading-none text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-600"
        >
          <span aria-hidden="true">×</span>
        </DialogClose>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

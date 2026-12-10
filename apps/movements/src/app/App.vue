<script setup lang="ts">
import { ref } from 'vue';
import ScenarioSwitcher from '../dev/ScenarioSwitcher.vue';
import MovementsPage from '../features/movements/containers/MovementsPage.vue';

/**
 * Raíz de la app: arma el layout y compone las features. No pide datos;
 * eso lo hacen los contenedores de cada feature.
 */
const { mocksEnabled = false } = defineProps<{ mocksEnabled?: boolean }>();

// Son dos aplicaciones independientes (cada una con su build y su puerto),
// así que se enlazan con un link común y no con un router compartido.
const ACCOUNTS_APP_URL = import.meta.env.VITE_ACCOUNTS_APP_URL ?? 'http://localhost:5173';

// Cambiar de escenario remonta la pantalla para que vuelva a pedir todo
// con el comportamiento nuevo de la API simulada.
const reloadKey = ref(0);
</script>

<template>
  <div class="min-h-screen">
    <ScenarioSwitcher v-if="mocksEnabled" @change="reloadKey += 1" />
    <header class="border-b border-line bg-surface-raised">
      <div class="mx-auto flex max-w-3xl items-start justify-between gap-4 px-4 py-5">
        <div>
          <h1 class="text-2xl font-semibold text-ink">Movimientos</h1>
          <p class="text-sm text-ink-muted">Consulta y registra los movimientos de tus cuentas.</p>
        </div>
        <a
          :href="ACCOUNTS_APP_URL"
          class="shrink-0 text-sm font-medium text-brand-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          Ver cuentas <span aria-hidden="true">→</span>
        </a>
      </div>
    </header>
    <main class="mx-auto max-w-3xl px-4 py-6">
      <MovementsPage :key="reloadKey" />
    </main>
  </div>
</template>

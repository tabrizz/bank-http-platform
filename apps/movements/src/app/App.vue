<script setup lang="ts">
import { ref } from 'vue';
import ScenarioSwitcher from '../dev/ScenarioSwitcher.vue';
import MovementsPage from '../features/movements/containers/MovementsPage.vue';

/**
 * Raíz de la app: arma el layout y compone las features. No pide datos;
 * eso lo hacen los contenedores de cada feature.
 */
const { mocksEnabled = false } = defineProps<{ mocksEnabled?: boolean }>();

// Cambiar de escenario remonta la pantalla para que vuelva a pedir todo
// con el comportamiento nuevo de la API simulada.
const reloadKey = ref(0);
</script>

<template>
  <div class="min-h-screen">
    <ScenarioSwitcher v-if="mocksEnabled" @change="reloadKey += 1" />
    <header class="border-b border-line bg-surface-raised">
      <div class="mx-auto max-w-3xl px-4 py-5">
        <h1 class="text-2xl font-semibold text-ink">Movimientos</h1>
        <p class="text-sm text-ink-muted">Consulta y registra los movimientos de tus cuentas.</p>
      </div>
    </header>
    <main class="mx-auto max-w-3xl px-4 py-6">
      <MovementsPage :key="reloadKey" />
    </main>
  </div>
</template>

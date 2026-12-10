<script setup lang="ts">
import { getScenario, MOCK_SCENARIO, setScenario, type MockScenario } from '@fe-platform/mock-api';
import { ref } from 'vue';

/**
 * Modo demostración: cambia el comportamiento de la API simulada para
 * mostrar los estados de carga y error sin desconectar la red. Solo se
 * renderiza cuando los mocks están activos.
 */
const emit = defineEmits<{ change: [scenario: MockScenario] }>();

const options: { value: MockScenario; label: string }[] = [
  { value: MOCK_SCENARIO.NORMAL, label: 'Normal' },
  { value: MOCK_SCENARIO.SLOW, label: 'Respuesta lenta' },
  { value: MOCK_SCENARIO.SERVER_ERROR, label: 'Servicio no disponible' },
  { value: MOCK_SCENARIO.NETWORK_ERROR, label: 'Sin conexión' },
];

const scenario = ref<MockScenario>(getScenario());

function onChange(): void {
  setScenario(scenario.value);
  emit('change', scenario.value);
}
</script>

<template>
  <aside
    aria-label="Modo demostración"
    class="border-b border-warning-700/30 bg-warning-50 px-4 py-2 text-sm"
  >
    <div class="mx-auto flex max-w-3xl flex-wrap items-center gap-2">
      <span class="font-medium text-warning-700">Modo demostración</span>
      <label for="mock-scenario" class="text-ink-muted">Simular respuesta</label>
      <select
        id="mock-scenario"
        v-model="scenario"
        class="rounded-md border border-line bg-surface-raised px-2 py-1 text-ink focus-visible:outline-2 focus-visible:outline-brand-600"
        @change="onChange"
      >
        <option v-for="option in options" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
    </div>
  </aside>
</template>

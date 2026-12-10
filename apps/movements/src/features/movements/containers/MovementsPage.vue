<script setup lang="ts">
import { useQuery } from '@fe-platform/http-client-vue';
import { computed, ref } from 'vue';
import EmptyState from '../../../shared/ui/EmptyState.vue';
import ErrorState from '../../../shared/ui/ErrorState.vue';
import LoadingState from '../../../shared/ui/LoadingState.vue';
import RefreshIndicator from '../../../shared/ui/RefreshIndicator.vue';
import { useMovementsService } from '../api/movements-service';
import AccountFilter from '../components/AccountFilter.vue';
import MovementList from '../components/MovementList.vue';
import type { Movement } from '../types';
import MovementDetailDialog from './MovementDetailDialog.vue';
import RegisterMovementDialog from './RegisterMovementDialog.vue';

/**
 * Pantalla de movimientos. Es el contenedor principal: tiene el filtro, las
 * dos consultas y el movimiento elegido. Los componentes que renderiza
 * solo reciben datos y emiten eventos.
 */
const service = useMovementsService();

// Cadena vacía = todas las cuentas.
const accountId = ref('');
const selectedMovementId = ref<string | null>(null);
const successMessage = ref('');

const {
  data: accountData,
  isLoading: accountsLoading,
  isError: accountsFailed,
  refetch: refetchAccounts,
} = useQuery(service.listAccounts);

// El getter hace reactiva la consulta: cambiar el filtro vuelve a pedir la lista.
const {
  data: movementData,
  error: movementsError,
  isLoading: movementsLoading,
  isError: movementsFailed,
  refetch: refetchMovements,
} = useQuery(service.listMovements, (): [accountId?: string] =>
  accountId.value ? [accountId.value] : [],
);

const accounts = computed(() => accountData.value ?? []);
const movements = computed(() => movementData.value ?? []);
// El esqueleto solo se muestra si todavía no hay nada que mostrar. Al cambiar
// el filtro o refrescar después de registrar, la lista anterior queda visible
// (atenuada) y el indicador avisa que se está actualizando
// (stale-while-revalidate), igual que en la app de Cuentas.
const isFirstLoad = computed(() => movementsLoading.value && movementData.value === undefined);
const isRefreshing = computed(() => movementsLoading.value && movementData.value !== undefined);
const accountNames = computed(() =>
  Object.fromEntries(accounts.value.map((account) => [account.id, account.alias])),
);

function onRetry(): void {
  void refetchMovements();
  if (accountsFailed.value) void refetchAccounts();
}

function onCreated(movement: Movement): void {
  successMessage.value = `Movimiento registrado: ${movement.description}.`;
  void refetchMovements();
}
</script>

<template>
  <section aria-labelledby="movements-title" class="space-y-4">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <AccountFilter v-model="accountId" :accounts="accounts" :disabled="accountsLoading" />
      <RegisterMovementDialog
        :accounts="accounts"
        :default-account-id="accountId"
        @created="onCreated"
      />
    </div>

    <p
      role="status"
      class="text-sm font-medium text-success-700 empty:hidden"
      :class="successMessage ? 'rounded-lg bg-success-50 p-3' : ''"
    >
      {{ successMessage }}
    </p>

    <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
      <h2 id="movements-title" class="text-lg font-semibold">Últimos movimientos</h2>
      <RefreshIndicator :active="isRefreshing" label="Actualizando movimientos…" />
    </div>

    <LoadingState v-if="isFirstLoad" label="Cargando movimientos…" />
    <ErrorState
      v-else-if="movementsFailed"
      :error="movementsError"
      title="No pudimos cargar tus movimientos"
      @retry="onRetry"
    />
    <EmptyState v-else-if="movements.length === 0" message="No hay movimientos para mostrar." />
    <MovementList
      v-else
      class="transition-opacity"
      :class="{ 'opacity-60': isRefreshing }"
      :movements="movements"
      :account-names="accountNames"
      @select="selectedMovementId = $event"
    />

    <MovementDetailDialog
      :movement-id="selectedMovementId"
      :account-names="accountNames"
      @close="selectedMovementId = null"
    />
  </section>
</template>

<script setup lang="ts">
import { useQuery } from '@fe-platform/http-client-vue';
import { computed } from 'vue';
import BaseDialog from '../../../shared/ui/BaseDialog.vue';
import ErrorState from '../../../shared/ui/ErrorState.vue';
import LoadingState from '../../../shared/ui/LoadingState.vue';
import { useMovementsService } from '../api/movements-service';
import MovementDetail from '../components/MovementDetail.vue';

/**
 * Contenedor del detalle. Pide `GET /movements/:id` solo mientras hay un
 * movimiento elegido; al cerrar, `enabled` pasa a `false` y la petición
 * en curso se cancela sola.
 */
const { movementId, accountNames } = defineProps<{
  movementId: string | null;
  accountNames: Record<string, string>;
}>();

const emit = defineEmits<{ close: [] }>();

const service = useMovementsService();
const {
  data: movement,
  error,
  isLoading,
  isError,
  refetch,
} = useQuery(service.getMovement, (): [string] => [movementId ?? ''], {
  enabled: () => movementId !== null,
});

const open = computed({
  get: () => movementId !== null,
  set: (value: boolean) => {
    if (!value) emit('close');
  },
});

const accountAlias = computed(() => {
  const accountId = movement.value?.accountId ?? '';
  return accountNames[accountId] ?? accountId;
});
</script>

<template>
  <BaseDialog
    v-model:open="open"
    title="Detalle del movimiento"
    description="Información registrada para esta operación."
  >
    <LoadingState v-if="isLoading" label="Cargando detalle..." :rows="2" />
    <ErrorState
      v-else-if="isError"
      :error="error"
      title="No pudimos cargar el detalle"
      @retry="refetch"
    />
    <MovementDetail v-else-if="movement" :movement="movement" :account-alias="accountAlias" />
  </BaseDialog>
</template>

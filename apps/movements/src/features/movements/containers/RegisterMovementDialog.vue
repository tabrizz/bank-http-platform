<script setup lang="ts">
import { REQUEST_STATUS } from '@fe-platform/http-client';
import { useMutation } from '@fe-platform/http-client-vue';
import { computed, ref, watch } from 'vue';
import { getFieldErrors } from '../../../shared/http/api-error';
import BaseDialog from '../../../shared/ui/BaseDialog.vue';
import { getErrorMessage } from '../../../shared/ui/error-message';
import { useMovementsService } from '../api/movements-service';
import MovementForm from '../components/MovementForm.vue';
import type { AccountOption, Movement, NewMovement } from '../types';

/**
 * Contenedor del registro. Abre el diálogo, envía el `POST` y traduce el
 * resultado: si sale bien cierra y avisa con `created`; si el servidor
 * rechaza los datos (422), pasa sus mensajes por campo al formulario.
 */
const { accounts, defaultAccountId } = defineProps<{
  accounts: AccountOption[];
  defaultAccountId: string;
}>();

const emit = defineEmits<{ created: [movement: Movement] }>();

const service = useMovementsService();
const { error, isError, isLoading, mutate, reset } = useMutation(service.createMovement);

const open = ref(false);
const serverErrors = computed(() => getFieldErrors(error.value));
const formError = computed(() => (isError.value ? getErrorMessage(error.value) : ''));

// Cada apertura empieza limpia: sin el error del intento anterior.
watch(open, (isOpen) => {
  if (isOpen) reset();
});

async function onSubmit(input: NewMovement): Promise<void> {
  const result = await mutate(input);
  // No se cancela el POST si el diálogo se cierra a mitad de camino: el
  // servidor podría registrarlo igual. Por eso se avisa aunque ya esté cerrado.
  if (result.status === REQUEST_STATUS.SUCCESS && result.data) {
    open.value = false;
    emit('created', result.data);
  }
}
</script>

<template>
  <button
    type="button"
    :disabled="accounts.length === 0"
    class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-60"
    @click="open = true"
  >
    Registrar movimiento
  </button>
  <BaseDialog
    v-model:open="open"
    title="Registrar movimiento"
    description="Registra un abono o un cargo en una de tus cuentas."
  >
    <MovementForm
      :accounts="accounts"
      :initial-account-id="defaultAccountId"
      :submitting="isLoading"
      :server-errors="serverErrors"
      :form-error="formError"
      @submit="onSubmit"
      @cancel="open = false"
    />
  </BaseDialog>
</template>

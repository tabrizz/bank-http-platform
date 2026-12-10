<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { formatMovementType } from '../formatters';
import { MOVEMENT_TYPE, type AccountOption, type FieldErrors, type NewMovement } from '../types';
import { MAX_DESCRIPTION_LENGTH, validateMovementDraft, type MovementDraft } from '../validation';

/**
 * Formulario para registrar un movimiento. Es presentacional: valida en el
 * cliente para dar respuesta rápida y emite `submit` con datos ya limpios.
 * Los errores del servidor llegan por props, porque el envío lo hace el
 * contenedor y el backend tiene la última palabra (por ejemplo, el saldo).
 */
const {
  accounts,
  initialAccountId = '',
  submitting,
  serverErrors,
  formError = '',
} = defineProps<{
  accounts: AccountOption[];
  initialAccountId?: string;
  submitting: boolean;
  serverErrors: FieldErrors;
  formError?: string;
}>();

const emit = defineEmits<{ submit: [input: NewMovement]; cancel: [] }>();

const draft = reactive<MovementDraft>({
  accountId: initialAccountId,
  type: MOVEMENT_TYPE.CREDIT,
  amount: '',
  description: '',
});

// Los errores del cliente se muestran recién después del primer intento,
// para no marcar en rojo un formulario que la persona aún no terminó.
const attempted = ref(false);
// El monto usa `type="text"` con `inputmode="decimal"`: Vue convierte a número
// los `type="number"` y un campo vacío dejaría de ser texto. Así el borrador
// siempre es string y la conversión ocurre en un solo lugar, al enviar.
const clientErrors = computed(() => (attempted.value ? validateMovementDraft(draft) : {}));
const errors = computed<FieldErrors>(() => ({ ...serverErrors, ...clientErrors.value }));

const typeOptions = [MOVEMENT_TYPE.CREDIT, MOVEMENT_TYPE.DEBIT].map((value) => ({
  value,
  label: formatMovementType(value),
}));

/** Id del mensaje de error de un campo, solo si hay error que describir. */
function errorId(field: keyof NewMovement): string | undefined {
  return errors.value[field] ? `movement-${field}-error` : undefined;
}

function onSubmit(): void {
  attempted.value = true;
  if (Object.keys(clientErrors.value).length > 0 || draft.type === '') return;
  emit('submit', {
    accountId: draft.accountId,
    type: draft.type,
    amount: Number(draft.amount),
    description: draft.description.trim(),
  });
}
</script>

<template>
  <form novalidate class="space-y-4" @submit.prevent="onSubmit">
    <p v-if="formError" role="alert" class="rounded-lg bg-danger-50 p-3 text-sm text-danger-700">
      {{ formError }}
    </p>

    <div class="flex flex-col gap-1">
      <label for="movement-account" class="text-sm font-medium">Cuenta</label>
      <select
        id="movement-account"
        v-model="draft.accountId"
        :aria-invalid="errors.accountId ? 'true' : undefined"
        :aria-describedby="errorId('accountId')"
        class="rounded-lg border border-line bg-surface-raised px-3 py-2 focus-visible:outline-2 focus-visible:outline-brand-600 aria-invalid:border-danger-600"
      >
        <option value="" disabled>Selecciona una cuenta</option>
        <option v-for="account in accounts" :key="account.id" :value="account.id">
          {{ account.alias }} ({{ account.currency }})
        </option>
      </select>
      <p v-if="errors.accountId" :id="errorId('accountId')" class="text-sm text-danger-700">
        {{ errors.accountId }}
      </p>
    </div>

    <fieldset :aria-describedby="errorId('type')">
      <legend class="text-sm font-medium">Tipo de movimiento</legend>
      <div class="mt-1 flex gap-4">
        <label
          v-for="option in typeOptions"
          :key="option.value"
          class="flex items-center gap-2 text-sm"
        >
          <input
            v-model="draft.type"
            type="radio"
            name="movement-type"
            :value="option.value"
            class="size-4 accent-brand-600 focus-visible:outline-2 focus-visible:outline-brand-600"
          />
          {{ option.label }}
        </label>
      </div>
      <p v-if="errors.type" :id="errorId('type')" class="mt-1 text-sm text-danger-700">
        {{ errors.type }}
      </p>
    </fieldset>

    <div class="flex flex-col gap-1">
      <label for="movement-amount" class="text-sm font-medium">Monto</label>
      <input
        id="movement-amount"
        v-model="draft.amount"
        type="text"
        inputmode="decimal"
        autocomplete="off"
        :aria-invalid="errors.amount ? 'true' : undefined"
        :aria-describedby="errorId('amount')"
        class="rounded-lg border border-line bg-surface-raised px-3 py-2 tabular-nums focus-visible:outline-2 focus-visible:outline-brand-600 aria-invalid:border-danger-600"
      />
      <p v-if="errors.amount" :id="errorId('amount')" class="text-sm text-danger-700">
        {{ errors.amount }}
      </p>
    </div>

    <div class="flex flex-col gap-1">
      <label for="movement-description" class="text-sm font-medium">Descripción</label>
      <input
        id="movement-description"
        v-model="draft.description"
        type="text"
        :maxlength="MAX_DESCRIPTION_LENGTH"
        :aria-invalid="errors.description ? 'true' : undefined"
        :aria-describedby="errorId('description')"
        class="rounded-lg border border-line bg-surface-raised px-3 py-2 focus-visible:outline-2 focus-visible:outline-brand-600 aria-invalid:border-danger-600"
      />
      <p class="text-xs text-ink-muted">
        {{ draft.description.length }}/{{ MAX_DESCRIPTION_LENGTH }} caracteres
      </p>
      <p v-if="errors.description" :id="errorId('description')" class="text-sm text-danger-700">
        {{ errors.description }}
      </p>
    </div>

    <div class="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
      <button
        type="button"
        class="rounded-lg border border-line px-4 py-2 text-sm font-medium hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand-600"
        @click="emit('cancel')"
      >
        Cancelar
      </button>
      <button
        type="submit"
        :disabled="submitting"
        class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-60"
      >
        {{ submitting ? 'Registrando...' : 'Registrar' }}
      </button>
    </div>
  </form>
</template>

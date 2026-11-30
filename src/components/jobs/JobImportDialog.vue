<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { parseJobText } from '@/api/jobs';
import { buildParseRequest } from '@/domain/jobImport';
import { toApiError } from '@/domain/apiErrors';
import type { ParsedJob } from '@/types/api';

const props = defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'parsed', v: ParsedJob): void }>();

const tab = ref('text');
const text = ref('');
const url = ref('');
const sending = ref(false);
const error = ref('');
const fieldErrors = ref<Record<string, string>>({});

const canExtract = computed(() => !!buildParseRequest({ text: text.value }));

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      tab.value = 'text';
      text.value = url.value = error.value = '';
      fieldErrors.value = {};
    }
  }
);

async function extract() {
  const payload = buildParseRequest({ text: text.value, url: url.value });
  if (sending.value || !payload || !text.value.trim()) return;
  sending.value = true;
  error.value = '';
  fieldErrors.value = {};
  try {
    emit('parsed', await parseJobText(payload));
    emit('update:modelValue', false);
  } catch (e) {
    const err = toApiError(e, 'job-parse');
    error.value = err.message;
    fieldErrors.value = err.fieldErrors;
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <VDialog :model-value="modelValue" max-width="640" scrollable @update:model-value="emit('update:modelValue', $event)">
    <VCard aria-labelledby="job-import-title" data-testid="job-import-dialog">
      <VCardTitle id="job-import-title">Importar vaga</VCardTitle>
      <VTabs v-model="tab" density="compact">
        <VTab value="text" data-testid="tab-text">Colar texto</VTab>
      </VTabs>
      <VCardText>
        <VAlert v-if="error" type="error" variant="tonal" role="alert" class="mb-3" data-testid="import-error">
          {{ error }}
          <template #append>
            <VBtn size="small" variant="text" :disabled="sending" data-testid="import-retry" @click="extract">Tentar novamente</VBtn>
          </template>
        </VAlert>
        <template v-if="tab === 'text'">
          <p class="text-body-2 mb-3">Cole o texto da vaga. A extração é feita no seu computador, sem acessar nenhum site e sem IA. Nada é salvo antes da sua confirmação.</p>
          <VTextarea
            v-model="text"
            label="Texto da vaga"
            rows="8"
            auto-grow
            :error-messages="fieldErrors.text"
            data-testid="import-text"
          />
          <VTextField
            v-model="url"
            label="URL da vaga (opcional)"
            density="compact"
            :error-messages="fieldErrors.url"
            data-testid="import-url"
          />
        </template>
      </VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn @click="emit('update:modelValue', false)">Cancelar</VBtn>
        <VBtn color="primary" variant="flat" :loading="sending" :disabled="sending || !canExtract" data-testid="import-extract" @click="extract">Extrair</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

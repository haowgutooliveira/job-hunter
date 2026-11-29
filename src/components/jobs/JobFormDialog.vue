<script setup lang="ts">
import { reactive, ref, watch } from 'vue';
import { API_WORK_MODEL_LABELS } from '@/config/labels';
import { useJobsStore } from '@/store/jobsStore';
import type { ApiError } from '@/domain/apiErrors';
import type { ApiWorkModel } from '@/types/api';

const props = defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'saved'): void }>();
const store = useJobsStore();

const blank = () => ({ title: '', company: '', url: '', location: '', work_model: 'UNKNOWN' as ApiWorkModel, description: '' });
const form = reactive(blank());
const sending = ref(false);
const formError = ref('');
const fieldErrors = ref<Record<string, string>>({});
const modelItems = Object.entries(API_WORK_MODEL_LABELS).map(([value, title]) => ({ value, title }));

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      Object.assign(form, blank());
      formError.value = '';
      fieldErrors.value = {};
    }
  }
);

async function submit() {
  if (sending.value) return;
  sending.value = true;
  formError.value = '';
  fieldErrors.value = {};
  try {
    await store.create({
      title: form.title,
      company: form.company,
      url: form.url,
      source: 'MANUAL',
      location: form.location.trim() || null,
      work_model: form.work_model,
      description: form.description.trim() || null
    });
    emit('saved');
    emit('update:modelValue', false);
  } catch (e) {
    const err = e as ApiError;
    fieldErrors.value = err.fieldErrors ?? {};
    if (err.status !== 422) formError.value = err.message;
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <VDialog :model-value="modelValue" max-width="560" @update:model-value="emit('update:modelValue', $event)">
    <VCard aria-labelledby="job-form-title">
      <VCardTitle id="job-form-title">Adicionar vaga manualmente</VCardTitle>
      <VCardText>
        <VAlert v-if="formError" type="error" variant="tonal" role="alert" class="mb-3" data-testid="job-form-error">{{ formError }}</VAlert>
        <VTextField v-model="form.title" label="Cargo" :error-messages="fieldErrors.title" density="compact" data-testid="job-title" />
        <VTextField v-model="form.company" label="Empresa" :error-messages="fieldErrors.company" density="compact" data-testid="job-company" />
        <VTextField v-model="form.url" label="URL da vaga" :error-messages="fieldErrors.url" density="compact" data-testid="job-url" />
        <VTextField v-model="form.location" label="Local" :error-messages="fieldErrors.location" density="compact" data-testid="job-location" />
        <VSelect v-model="form.work_model" :items="modelItems" label="Modelo de trabalho" density="compact" data-testid="job-work-model" />
        <VTextarea v-model="form.description" label="Descrição" rows="3" density="compact" data-testid="job-description" />
      </VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn @click="emit('update:modelValue', false)">Cancelar</VBtn>
        <VBtn color="primary" variant="flat" :loading="sending" :disabled="sending" data-testid="job-submit" @click="submit">Adicionar</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

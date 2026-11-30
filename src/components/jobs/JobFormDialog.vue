<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { API_WORK_MODEL_LABELS } from '@/config/labels';
import { useJobsStore } from '@/store/jobsStore';
import type { ApiError } from '@/domain/apiErrors';
import { formFromParsed, type JobFormValues } from '@/domain/jobForm';
import type { ParsedJob } from '@/types/api';

const props = defineProps<{ modelValue: boolean; initial?: ParsedJob | null }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'saved'): void }>();
const store = useJobsStore();

const form = reactive<JobFormValues>(formFromParsed(null));
const sending = ref(false);
const formError = ref('');
const fieldErrors = ref<Record<string, string>>({});
const modelItems = Object.entries(API_WORK_MODEL_LABELS).map(([value, title]) => ({ value, title }));

const missing = computed(() => new Set<string>(props.initial?.missing ?? []));
const isMissing = (field: 'title' | 'company' | 'location' | 'url') => missing.value.has(field) && !form[field].trim();
const missingMsg = (field: 'title' | 'company' | 'location' | 'url') => (isMissing(field) ? 'Não encontrado no texto — preencha' : undefined);
const similar = computed(() => props.initial?.duplicates?.similar ?? []);
const exact = computed(() => props.initial?.duplicates?.exact ?? null);

watch(
  [() => props.modelValue, () => props.initial],
  ([open]) => {
    if (open) {
      Object.assign(form, formFromParsed(props.initial));
      formError.value = '';
      fieldErrors.value = {};
    }
  },
  { immediate: true }
);

async function submit() {
  if (sending.value || exact.value) return;
  sending.value = true;
  formError.value = '';
  fieldErrors.value = {};
  try {
    await store.create({
      title: form.title,
      company: form.company,
      url: form.url,
      source: form.source,
      external_id: form.external_id,
      location: form.location.trim() || null,
      work_model: form.work_model,
      description: form.description.trim() || null,
      salary_min: form.salary_min,
      salary_max: form.salary_max,
      salary_currency: form.salary_currency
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
      <VCardTitle id="job-form-title">{{ initial ? 'Revisar vaga importada' : 'Adicionar vaga manualmente' }}</VCardTitle>
      <VCardText>
        <VAlert v-if="formError" type="error" variant="tonal" role="alert" class="mb-3" data-testid="job-form-error">{{ formError }}</VAlert>
        <VAlert v-if="exact" type="error" variant="tonal" role="alert" class="mb-3" data-testid="job-exact">
          Vaga já cadastrada: <a :href="exact.url" target="_blank" rel="noopener noreferrer">{{ exact.title }} — {{ exact.company }}</a>. Não é possível salvar de novo.
        </VAlert>
        <VAlert v-else-if="similar.length" type="warning" variant="tonal" class="mb-3" data-testid="job-similar">
          Possível duplicata. Já existe vaga parecida com este cargo e empresa:
          <ul class="ml-4">
            <li v-for="j in similar" :key="j.id">{{ j.title }} — {{ j.company }}</li>
          </ul>
        </VAlert>
        <VTextField v-model="form.title" label="Cargo" :error-messages="fieldErrors.title" :messages="missingMsg('title')" :color="isMissing('title') ? 'warning' : undefined" density="compact" data-testid="job-title" />
        <VTextField v-model="form.company" label="Empresa" :error-messages="fieldErrors.company" :messages="missingMsg('company')" :color="isMissing('company') ? 'warning' : undefined" density="compact" data-testid="job-company" />
        <VTextField v-model="form.url" label="URL da vaga" :error-messages="fieldErrors.url" :messages="missingMsg('url')" :color="isMissing('url') ? 'warning' : undefined" density="compact" data-testid="job-url" />
        <VTextField v-model="form.location" label="Local" :error-messages="fieldErrors.location" :messages="missingMsg('location')" :color="isMissing('location') ? 'warning' : undefined" density="compact" data-testid="job-location" />
        <VSelect v-model="form.work_model" :items="modelItems" label="Modelo de trabalho" density="compact" data-testid="job-work-model" />
        <VTextarea v-model="form.description" label="Descrição" rows="3" density="compact" data-testid="job-description" />
      </VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn data-testid="job-cancel" @click="emit('update:modelValue', false)">Cancelar</VBtn>
        <VBtn color="primary" variant="flat" :loading="sending" :disabled="sending || !!exact" data-testid="job-submit" @click="submit">
          {{ similar.length ? 'Salvar mesmo assim' : 'Adicionar' }}
        </VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

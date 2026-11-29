<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import JobSearchSummary from '@/components/jobs/JobSearchSummary.vue';
import { API_WORK_MODEL_LABELS } from '@/config/labels';
import { buildSearchPayload } from '@/domain/jobSearch';
import type { ApiError } from '@/domain/apiErrors';
import type { ApiJob, ApiWorkModel } from '@/types/api';
import { useCompanySourcesStore } from '@/store/companySourcesStore';
import { useJobSearchStore } from '@/store/jobSearchStore';

const props = defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'done'): void }>();
const companies = useCompanySourcesStore();
const search = useJobSearchStore();

const tab = ref<'search' | 'url'>('search');
const selected = ref<number[]>([]);
const keywords = ref('');
const location = ref('');
const workModel = ref<ApiWorkModel | null>(null);
const workModelItems = (['REMOTE', 'HYBRID', 'ONSITE'] as ApiWorkModel[]).map((value) => ({ value, title: API_WORK_MODEL_LABELS[value] }));

const url = ref('');
const importing = ref(false);
const imported = ref<ApiJob | null>(null);
const importError = ref('');

watch(
  () => props.modelValue,
  async (open) => {
    if (!open) return;
    search.reset();
    tab.value = 'search';
    keywords.value = location.value = url.value = importError.value = '';
    workModel.value = null;
    imported.value = null;
    await companies.load();
    selected.value = companies.active.map((c) => c.id);
  },
  { immediate: true }
);

const noCompanies = computed(() => companies.state !== 'loading' && companies.state !== 'error' && companies.active.length === 0);
const count = computed(() => selected.value.length);
const runningText = computed(() => `Buscando em ${count.value} ${count.value === 1 ? 'empresa' : 'empresas'}…`);

const run = () =>
  search.run(buildSearchPayload({ companyIds: selected.value, keywordsText: keywords.value, location: location.value, workModel: workModel.value }));

async function importUrl() {
  if (importing.value || !url.value.trim()) return;
  importing.value = true;
  importError.value = '';
  imported.value = null;
  try {
    imported.value = await search.importUrl(url.value.trim());
  } catch (e) {
    importError.value = (e as ApiError).message;
  } finally {
    importing.value = false;
  }
}

function close() {
  if (search.changed) emit('done');
  emit('update:modelValue', false);
}
</script>

<template>
  <VDialog :model-value="modelValue" max-width="720" scrollable @update:model-value="(v: boolean) => (v ? emit('update:modelValue', true) : close())">
    <VCard aria-labelledby="job-search-title" data-testid="job-search-dialog">
      <VCardTitle id="job-search-title">Buscar vagas</VCardTitle>
      <VTabs v-model="tab" density="compact">
        <VTab value="search" data-testid="tab-search">Buscar nas empresas</VTab>
        <VTab value="url" data-testid="tab-url">Importar por URL</VTab>
      </VTabs>
      <VCardText>
        <template v-if="tab === 'search'">
          <VAlert v-if="companies.state === 'error'" type="error" variant="tonal" role="alert">
            Não foi possível carregar as empresas. Verifique se o backend está em execução.
            <template #append>
              <VBtn variant="outlined" size="small" @click="companies.load()">Tentar novamente</VBtn>
            </template>
          </VAlert>
          <div v-else-if="companies.state === 'loading'" role="status" aria-busy="true" aria-label="Carregando"><VSkeletonLoader type="list-item-two-line" /></div>
          <div v-else-if="noCompanies" class="text-center pa-6" role="status">
            <p class="text-subtitle-1">Nenhuma empresa monitorada.</p>
            <p class="text-body-2 text-medium-emphasis mb-3">Cadastre empresas (Greenhouse, Lever ou Ashby) em Configurações para poder buscar vagas.</p>
            <VBtn color="primary" to="/settings" data-testid="go-settings" @click="close">Ir para Configurações</VBtn>
          </div>
          <template v-else>
            <fieldset class="mb-3 border-0 pa-0">
              <legend class="text-subtitle-2">Empresas</legend>
              <div class="d-flex flex-wrap ga-4">
                <VCheckbox v-for="c in companies.active" :key="c.id" v-model="selected" :value="c.id" :label="c.name" density="compact" hide-details :data-testid="`search-company-${c.id}`" />
              </div>
            </fieldset>
            <VRow dense>
              <VCol cols="12" md="5">
                <VTextField v-model="keywords" label="Palavras-chave (separadas por vírgula)" hint="Ex.: product manager, growth" density="compact" data-testid="search-keywords" />
              </VCol>
              <VCol cols="12" md="4">
                <VTextField v-model="location" label="Localização" density="compact" data-testid="search-location" />
              </VCol>
              <VCol cols="12" md="3">
                <VSelect v-model="workModel" :items="workModelItems" label="Modelo" density="compact" clearable data-testid="search-work-model" />
              </VCol>
            </VRow>
            <VAlert v-if="search.error" type="error" variant="tonal" role="alert" class="mb-3" data-testid="search-error">
              {{ search.error.message }}
              <template #append>
                <VBtn variant="outlined" size="small" :disabled="search.running" data-testid="search-retry" @click="search.retryLast()">Tentar novamente</VBtn>
              </template>
            </VAlert>
            <p v-if="search.running" role="status" class="text-body-2 mb-3" data-testid="search-running">{{ runningText }}</p>
            <JobSearchSummary v-if="search.summary" :summary="search.summary" :busy="search.running" @retry="search.retryCompany($event)" />
          </template>
        </template>

        <template v-else>
          <p class="text-body-2 mb-3">Cole o link de uma vaga do Greenhouse, Lever ou Ashby. Outros sites: use "Adicionar vaga manualmente".</p>
          <VTextField v-model="url" label="URL da vaga" density="compact" data-testid="import-url-input" @keyup.enter="importUrl" />
          <VAlert v-if="importError" type="error" variant="tonal" role="alert" class="mb-3" data-testid="import-error">{{ importError }}</VAlert>
          <VAlert v-if="imported" type="success" variant="tonal" role="status" class="mb-3" data-testid="import-success">Vaga salva: {{ imported.title }} — {{ imported.company }}</VAlert>
          <VBtn color="primary" variant="flat" :loading="importing" :disabled="importing || !url.trim()" data-testid="import-url-submit" @click="importUrl">Importar</VBtn>
        </template>
      </VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn data-testid="search-close" @click="close">Fechar</VBtn>
        <VBtn v-if="tab === 'search' && !noCompanies && companies.state === 'ready'" color="primary" variant="flat" prepend-icon="mdi-magnify" :loading="search.running" :disabled="search.running || !count" data-testid="search-run" @click="run">Buscar</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

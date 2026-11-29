<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PageState from '@/components/shared/PageState.vue';
import { mockJobs } from '@/data/mock';
import { APPLICATION_STATUSES } from '@/config/status';
import {
  EMPTY_FILTERS,
  SENIORITY_LABELS,
  SOURCE_LABELS,
  WORK_MODEL_LABELS,
  activeFilterChips,
  filterJobs,
  type JobFilters
} from '@/domain/jobFilters';
import type { Job } from '@/types/jobhunter';

const state = ref<'loading' | 'empty' | 'error' | 'ready'>('loading');
const jobs = ref<Job[]>([]);
const filters = ref<JobFilters>({ ...EMPTY_FILTERS });

// Dados mock locais; a busca real entra na Fase 4.
async function load() {
  state.value = 'loading';
  try {
    jobs.value = mockJobs;
    state.value = jobs.value.length ? 'ready' : 'empty';
  } catch {
    state.value = 'error';
  }
}
onMounted(load);

const toItems = (labels: Record<string, string>) => Object.entries(labels).map(([value, title]) => ({ value, title }));
const sourceItems = toItems(SOURCE_LABELS);
const modelItems = toItems(WORK_MODEL_LABELS);
const seniorityItems = toItems(SENIORITY_LABELS);

const visible = computed(() => filterJobs(jobs.value, filters.value));
const chips = computed(() => activeFilterChips(filters.value));
const statusOf = (code: string) => APPLICATION_STATUSES.find((s) => s.code === code);
const clearFilter = (key: keyof JobFilters) => {
  filters.value = { ...filters.value, [key]: key === 'search' ? '' : null };
};
const clearAll = () => (filters.value = { ...EMPTY_FILTERS });
</script>

<template>
  <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-4">
    <h1 class="text-h4">Descoberta de vagas</h1>
    <div class="d-flex align-center ga-3">
      <span id="search-jobs-hint" class="text-body-2 text-medium-emphasis">Disponível na Fase 4</span>
      <VTooltip text="Disponível na Fase 4" location="bottom">
        <template #activator="{ props }">
          <span v-bind="props" tabindex="0">
            <VBtn
              color="primary"
              prepend-icon="mdi-magnify"
              disabled
              data-testid="search-jobs"
              aria-describedby="search-jobs-hint"
            >
              Buscar vagas
            </VBtn>
          </span>
        </template>
      </VTooltip>
    </div>
  </div>

  <PageState
    :state="state"
    empty-message="Nenhuma vaga ainda."
    empty-hint="Use Buscar vagas quando estiver disponível (Fase 4)."
    error-message="Não foi possível carregar as vagas. Tente novamente."
    @retry="load"
  >
    <VCard variant="outlined" class="mb-4">
      <VCardText>
        <VRow dense>
          <VCol cols="12" md="4">
            <VTextField v-model="filters.search" label="Buscar por cargo ou empresa" density="compact" hide-details clearable />
          </VCol>
          <VCol cols="12" sm="4" md="2">
            <VSelect v-model="filters.source" :items="sourceItems" label="Fonte" density="compact" hide-details clearable />
          </VCol>
          <VCol cols="12" sm="4" md="3">
            <VSelect v-model="filters.workModel" :items="modelItems" label="Modelo de trabalho" density="compact" hide-details clearable />
          </VCol>
          <VCol cols="12" sm="4" md="3">
            <VSelect v-model="filters.seniority" :items="seniorityItems" label="Senioridade" density="compact" hide-details clearable />
          </VCol>
        </VRow>
        <div class="d-flex flex-wrap align-center ga-2 mt-3">
          <span class="text-body-2" data-testid="job-count" role="status">{{ visible.length }} de {{ jobs.length }} vagas</span>
          <span data-testid="filter-chips" class="d-flex flex-wrap ga-2">
            <VChip v-for="c in chips" :key="c.key" closable size="small" @click:close="clearFilter(c.key)">{{ c.label }}</VChip>
          </span>
          <VBtn v-if="chips.length" variant="text" size="small" @click="clearAll">Limpar filtros</VBtn>
        </div>
      </VCardText>
    </VCard>

    <PageState v-if="!visible.length" state="empty" empty-message="Nenhuma vaga encontrada." empty-hint="Ajuste ou limpe os filtros." />
    <VTable v-else density="comfortable">
      <thead>
        <tr>
          <th scope="col">Cargo</th>
          <th scope="col">Empresa</th>
          <th scope="col">Fonte</th>
          <th scope="col">Modelo</th>
          <th scope="col">Senioridade</th>
          <th scope="col">Local</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="j in visible" :key="j.id" data-testid="job-row">
          <td>{{ j.title }}</td>
          <td>{{ j.company }}</td>
          <td>{{ SOURCE_LABELS[j.source] }}</td>
          <td>{{ WORK_MODEL_LABELS[j.workModel] }}</td>
          <td>{{ SENIORITY_LABELS[j.seniority] }}</td>
          <td>{{ j.location }}</td>
          <td>
            <VChip v-if="statusOf(j.status)" size="small" :color="statusOf(j.status)!.color" :prepend-icon="statusOf(j.status)!.icon">
              {{ statusOf(j.status)!.label }}
            </VChip>
          </td>
        </tr>
      </tbody>
    </VTable>
  </PageState>
</template>

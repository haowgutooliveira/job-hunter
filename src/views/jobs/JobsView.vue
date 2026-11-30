<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import PageState from '@/components/shared/PageState.vue';
import ConfirmDialog from '@/components/shared/ConfirmDialog.vue';
import JobFormDialog from '@/components/jobs/JobFormDialog.vue';
import JobImportDialog from '@/components/jobs/JobImportDialog.vue';
import { APPLICATION_STATUSES } from '@/config/status';
import { API_SOURCE_LABELS, API_WORK_MODEL_LABELS } from '@/config/labels';
import type { ApiError } from '@/domain/apiErrors';
import type { ApiJob, ApiJobSource, ParsedJob } from '@/types/api';
import { useApplicationsStore } from '@/store/applicationsStore';
import { useJobsStore } from '@/store/jobsStore';
import { useSnackbarStore } from '@/store/snackbarStore';

const jobs = useJobsStore();
const apps = useApplicationsStore();
const snackbar = useSnackbarStore();

const search = ref('');
const source = ref<ApiJobSource | null>(null);
const sourceItems = Object.entries(API_SOURCE_LABELS).map(([value, title]) => ({ value, title }));
const formOpen = ref(false);
const importOpen = ref(false);
const formInitial = ref<ParsedJob | null>(null);
function openManual() {
  formInitial.value = null;
  formOpen.value = true;
}
function onParsed(parsed: ParsedJob) {
  formInitial.value = parsed;
  formOpen.value = true;
}

const applyFilters = () => jobs.load({ q: search.value || undefined, source: source.value ?? undefined });
let timer: ReturnType<typeof setTimeout> | undefined;
watch([search, source], () => {
  clearTimeout(timer);
  timer = setTimeout(applyFilters, 250);
});
onBeforeUnmount(() => clearTimeout(timer));

onMounted(() => {
  jobs.load({});
  apps.load();
});

const statusOf = (code: string) => APPLICATION_STATUSES.find((s) => s.code === code);
const fail = (e: unknown) => snackbar.showMessage((e as ApiError).message, 'error');

async function shortlist(job: ApiJob) {
  try {
    await apps.shortlist(job.id);
    snackbar.showMessage(`"${job.title}" adicionada à lista de interesse.`, 'success');
  } catch (e) {
    fail(e);
  }
}

const removing = ref<ApiJob | null>(null);
const removeOpen = ref(false);
function askRemove(job: ApiJob) {
  removing.value = job;
  removeOpen.value = true;
}
async function confirmRemove() {
  const job = removing.value;
  removeOpen.value = false;
  if (!job) return;
  try {
    await jobs.remove(job.id);
    snackbar.showMessage('Vaga excluída.', 'success');
  } catch (e) {
    fail(e);
  }
}
const onSaved = () => snackbar.showMessage('Vaga adicionada.', 'success');
async function loadMore() {
  try {
    await jobs.loadMore();
  } catch (e) {
    fail(e);
  }
}
</script>

<template>
  <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-4">
    <h1 class="text-h4">Descoberta de vagas</h1>
    <div class="d-flex align-center ga-3">
      <VBtn variant="outlined" prepend-icon="mdi-plus" data-testid="add-job" @click="openManual">Adicionar vaga manualmente</VBtn>
      <VBtn color="primary" prepend-icon="mdi-tray-arrow-down" data-testid="import-job" @click="importOpen = true">Importar vaga</VBtn>
    </div>
  </div>

  <PageState
    :state="jobs.state === 'empty' && (search || source) ? 'ready' : jobs.state"
    empty-message="Nenhuma vaga ainda."
    empty-hint="Importe uma vaga colando o texto ou o link, ou adicione manualmente."
    error-message="Não foi possível carregar as vagas. Tente novamente."
    @retry="applyFilters"
  >
    <VCard variant="outlined" class="mb-4">
      <VCardText>
        <VRow dense>
          <VCol cols="12" md="6">
            <VTextField v-model="search" label="Buscar por cargo, empresa ou descrição" density="compact" hide-details clearable />
          </VCol>
          <VCol cols="12" md="3">
            <VSelect v-model="source" :items="sourceItems" label="Fonte" density="compact" hide-details clearable />
          </VCol>
        </VRow>
        <div class="d-flex flex-wrap align-center ga-2 mt-3">
          <span class="text-body-2" data-testid="job-count" role="status">{{ jobs.items.length }} de {{ jobs.total }} vagas</span>
        </div>
      </VCardText>
    </VCard>

    <PageState v-if="!jobs.items.length" state="empty" empty-message="Nenhuma vaga encontrada." empty-hint="Ajuste ou limpe os filtros." />
    <VTable v-else density="comfortable">
      <thead>
        <tr>
          <th scope="col">Cargo</th>
          <th scope="col">Empresa</th>
          <th scope="col">Fonte</th>
          <th scope="col">Modelo</th>
          <th scope="col">Local</th>
          <th scope="col">Status</th>
          <th scope="col">Ações</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="j in jobs.items" :key="j.id" data-testid="job-row">
          <td>
            <a :href="j.url" target="_blank" rel="noopener noreferrer">{{ j.title }}</a>
          </td>
          <td>{{ j.company }}</td>
          <td>{{ API_SOURCE_LABELS[j.source] }}</td>
          <td>{{ API_WORK_MODEL_LABELS[j.work_model] }}</td>
          <td>{{ j.location }}</td>
          <td>
            <VChip
              v-if="apps.byJobId(j.id)"
              size="small"
              :color="statusOf(apps.byJobId(j.id)!.status)?.color"
              :prepend-icon="statusOf(apps.byJobId(j.id)!.status)?.icon"
              data-testid="job-status"
            >
              {{ statusOf(apps.byJobId(j.id)!.status)?.label }}
            </VChip>
            <VBtn
              v-else
              size="small"
              variant="outlined"
              prepend-icon="mdi-star-outline"
              :disabled="apps.isBusy(j.id)"
              :loading="apps.isBusy(j.id)"
              data-testid="shortlist-job"
              @click="shortlist(j)"
            >
              Adicionar à shortlist
            </VBtn>
          </td>
          <td>
            <VBtn icon="mdi-delete-outline" variant="text" size="small" :aria-label="`Excluir vaga ${j.title}`" data-testid="delete-job" @click="askRemove(j)" />
          </td>
        </tr>
      </tbody>
    </VTable>
    <div v-if="jobs.items.length < jobs.total" class="text-center mt-3">
      <VBtn variant="text" data-testid="load-more" @click="loadMore">Carregar mais</VBtn>
    </div>
  </PageState>

  <JobImportDialog v-model="importOpen" @parsed="onParsed" />
  <JobFormDialog v-model="formOpen" :initial="formInitial" @saved="onSaved" />
  <ConfirmDialog
    v-model="removeOpen"
    title="Excluir vaga"
    :text="removing ? `Excluir a vaga &quot;${removing.title}&quot;? Esta ação não pode ser desfeita.` : ''"
    confirm-label="Excluir"
    @confirm="confirmRemove"
  />
</template>

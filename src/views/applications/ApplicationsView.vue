<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PageState from '@/components/shared/PageState.vue';
import ApplicationsBoard from '@/components/shared/ApplicationsBoard.vue';
import ConfirmDialog from '@/components/shared/ConfirmDialog.vue';
import ApplicationHistoryPanel from '@/components/applications/ApplicationHistoryPanel.vue';
import { APPLICATION_STATUSES } from '@/config/status';
import { toBoardItems, type BoardItem } from '@/domain/applications';
import type { ApiError } from '@/domain/apiErrors';
import type { ApiHistory } from '@/types/api';
import { useApplicationsStore } from '@/store/applicationsStore';
import { useJobsStore } from '@/store/jobsStore';
import { useSnackbarStore } from '@/store/snackbarStore';

const apps = useApplicationsStore();
const jobs = useJobsStore();
const snackbar = useSnackbarStore();
const catalogFailed = ref(false);

async function load() {
  catalogFailed.value = false;
  await Promise.all([
    apps.load(),
    jobs.loadCatalog().catch(() => {
      catalogFailed.value = true;
    })
  ]);
}
onMounted(load);

const state = computed(() => (catalogFailed.value ? 'error' : apps.state));
const items = computed(() => toBoardItems(apps.items, jobs.catalog));
const statusLabel = (code: string) => APPLICATION_STATUSES.find((s) => s.code === code)?.label ?? code;
const fail = (e: unknown) => snackbar.showMessage((e as ApiError).message, 'error');

async function onMove(item: BoardItem, status: string) {
  try {
    const previous = await apps.changeStatus(item.id, status);
    snackbar.showMessage(`${item.title}: movida para "${statusLabel(status)}".`, 'success', {
      label: 'Desfazer',
      handler: () => void apps.changeStatus(item.id, previous).catch(fail)
    });
  } catch (e) {
    fail(e);
  }
}

// Histórico
const historyOpen = ref(false);
const historyItem = ref<BoardItem | null>(null);
const historyEntries = ref<ApiHistory[]>([]);
const historyState = ref<'loading' | 'error' | 'ready'>('loading');
async function openHistory(item?: BoardItem) {
  if (item) historyItem.value = item;
  if (!historyItem.value) return;
  historyOpen.value = true;
  historyState.value = 'loading';
  try {
    historyEntries.value = await apps.history(historyItem.value.id);
    historyState.value = 'ready';
  } catch {
    historyState.value = 'error';
  }
}

// Exclusão com confirmação
const removing = ref<BoardItem | null>(null);
const removeOpen = computed({
  get: () => removing.value !== null,
  set: (v) => {
    if (!v) removing.value = null;
  }
});
async function confirmRemove() {
  const item = removing.value;
  removing.value = null;
  if (!item) return;
  try {
    await apps.remove(item.id);
    snackbar.showMessage('Candidatura excluída.', 'success');
  } catch (e) {
    fail(e);
  }
}
</script>

<template>
  <h1 class="text-h4 mb-4">Candidaturas</h1>
  <PageState
    :state="state"
    empty-message="Nenhuma candidatura ainda."
    empty-hint="Adicione vagas à lista de interesse para começar."
    error-message="Não foi possível carregar as candidaturas. Tente novamente."
    @retry="load"
  >
    <ApplicationsBoard :items="items" @move="onMove" @history="openHistory" @remove="(i) => (removing = i)" />
  </PageState>

  <ApplicationHistoryPanel
    v-model="historyOpen"
    :title="historyItem?.title ?? ''"
    :entries="historyEntries"
    :state="historyState"
    @retry="openHistory()"
  />
  <ConfirmDialog
    v-model="removeOpen"
    title="Excluir candidatura"
    :text="removing ? `Excluir a candidatura de &quot;${removing.title}&quot;? O histórico será apagado e os documentos vinculados serão mantidos.` : ''"
    confirm-label="Excluir"
    @confirm="confirmRemove"
  />
</template>

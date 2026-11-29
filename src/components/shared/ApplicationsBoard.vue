<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { APPLICATION_STATUSES } from '@/config/status';
import { groupByStatus, moveStatus, needsConfirmation } from '@/domain/pipeline';
import { useSnackbarStore } from '@/store';
import type { Job } from '@/types/jobhunter';

const props = defineProps<{ jobs: Job[] }>();
const snackbar = useSnackbarStore();
const view = ref<'kanban' | 'table'>('kanban');
const items = ref<Job[]>([...props.jobs]);
watch(() => props.jobs, (j) => (items.value = [...j]));

const columns = computed(() => groupByStatus(items.value));
const statusOf = (code: string) => APPLICATION_STATUSES.find((s) => s.code === code)!;

const pending = ref<{ job: Job; status: string } | null>(null);
const confirmOpen = computed({
  get: () => pending.value !== null,
  set: (v) => {
    if (!v) pending.value = null;
  }
});

function requestMove(job: Job, status: string) {
  if (job.status === status) return;
  if (needsConfirmation(status)) pending.value = { job, status };
  else applyMove(job, status);
}

function applyMove(job: Job, status: string) {
  const { next, previous } = moveStatus(items.value, job.id, status);
  items.value = next;
  snackbar.showMessage(`${job.title}: movida para "${statusOf(status).label}".`, 'success', {
    label: 'Desfazer',
    handler: () => {
      items.value = moveStatus(items.value, job.id, previous).next;
    }
  });
}

function confirmPending() {
  if (pending.value) applyMove(pending.value.job, pending.value.status);
  pending.value = null;
}
</script>

<template>
  <VBtnToggle v-model="view" mandatory density="comfortable" variant="outlined" class="mb-4" aria-label="Modo de visualização">
    <VBtn value="kanban" prepend-icon="mdi-view-column-outline" data-testid="view-kanban">Kanban</VBtn>
    <VBtn value="table" prepend-icon="mdi-table" data-testid="view-table">Tabela</VBtn>
  </VBtnToggle>

  <div v-if="view === 'kanban'" class="d-flex ga-3 overflow-x-auto pb-2" data-testid="kanban">
    <section
      v-for="col in columns"
      :key="col.status.code"
      class="flex-shrink-0"
      style="width: 240px"
      :aria-labelledby="`col-${col.status.code}`"
      data-testid="kanban-column"
    >
      <h2 :id="`col-${col.status.code}`" class="text-subtitle-1 d-flex align-center ga-2 mb-2">
        <VIcon :icon="col.status.icon" size="18" aria-hidden="true" />
        {{ col.status.label }}
        <VChip size="x-small">{{ col.items.length }}</VChip>
      </h2>
      <ul class="pa-0 ma-0" style="list-style: none">
        <li v-for="j in col.items" :key="j.id" class="mb-2">
          <VCard variant="outlined">
            <VCardText class="pa-3 d-flex align-start ga-1">
              <div class="flex-grow-1">
                <div class="text-body-1 font-weight-medium">{{ j.title }}</div>
                <div class="text-body-2 text-medium-emphasis">{{ j.company }}</div>
              </div>
              <VMenu>
                <template #activator="{ props: menu }">
                  <VBtn
                    v-bind="menu"
                    icon="mdi-dots-vertical"
                    variant="text"
                    size="small"
                    :aria-label="`Mover ${j.title} para outro status`"
                    data-testid="move-button"
                  />
                </template>
                <VList density="compact" aria-label="Mover para">
                  <VListItem
                    v-for="s in APPLICATION_STATUSES"
                    :key="s.code"
                    :prepend-icon="s.icon"
                    :title="s.label"
                    :disabled="s.code === j.status"
                    :data-testid="`move-${s.code}`"
                    @click="requestMove(j, s.code)"
                  />
                </VList>
              </VMenu>
            </VCardText>
          </VCard>
        </li>
        <li v-if="!col.items.length" class="text-body-2 text-medium-emphasis">Nenhuma vaga</li>
      </ul>
    </section>
  </div>

  <VTable v-else data-testid="applications-table">
    <thead>
      <tr>
        <th scope="col">Cargo</th>
        <th scope="col">Empresa</th>
        <th scope="col">Status</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="j in items" :key="j.id">
        <td>{{ j.title }}</td>
        <td>{{ j.company }}</td>
        <td>
          <VChip size="small" :color="statusOf(j.status).color" :prepend-icon="statusOf(j.status).icon">{{ statusOf(j.status).label }}</VChip>
        </td>
      </tr>
    </tbody>
  </VTable>

  <VDialog v-model="confirmOpen" max-width="420">
    <VCard v-if="pending" role="alertdialog" aria-labelledby="confirm-title" data-testid="confirm-dialog">
      <VCardTitle id="confirm-title">Confirmar mudança de status</VCardTitle>
      <VCardText>
        Marcar "{{ pending.job.title }}" como "{{ statusOf(pending.status).label }}"? Você poderá desfazer logo em seguida.
      </VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn data-testid="confirm-cancel" @click="confirmOpen = false">Cancelar</VBtn>
        <VBtn color="primary" variant="flat" data-testid="confirm-ok" @click="confirmPending">Confirmar</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

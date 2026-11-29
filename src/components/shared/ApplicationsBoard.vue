<script setup lang="ts">
import { computed, ref } from 'vue';
import ConfirmDialog from '@/components/shared/ConfirmDialog.vue';
import { APPLICATION_STATUSES } from '@/config/status';
import { groupByStatus, needsConfirmation } from '@/domain/pipeline';
import type { BoardItem } from '@/domain/applications';

const props = defineProps<{ items: BoardItem[] }>();
const emit = defineEmits<{
  (e: 'move', item: BoardItem, status: string): void;
  (e: 'history', item: BoardItem): void;
  (e: 'remove', item: BoardItem): void;
}>();
const view = ref<'kanban' | 'table'>('kanban');

const columns = computed(() => groupByStatus(props.items));
const statusOf = (code: string) => APPLICATION_STATUSES.find((s) => s.code === code)!;

const pending = ref<{ job: BoardItem; status: string } | null>(null);
const confirmOpen = computed({
  get: () => pending.value !== null,
  set: (v) => {
    if (!v) pending.value = null;
  }
});

function requestMove(job: BoardItem, status: string) {
  if (job.status === status) return;
  if (needsConfirmation(status)) pending.value = { job, status };
  else emit('move', job, status);
}

function confirmPending() {
  if (pending.value) emit('move', pending.value.job, pending.value.status);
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
              <VBtn
                icon="mdi-history"
                variant="text"
                size="small"
                :aria-label="`Histórico de ${j.title}`"
                data-testid="history-button"
                @click="emit('history', j)"
              />
              <VBtn
                icon="mdi-delete-outline"
                variant="text"
                size="small"
                :aria-label="`Excluir candidatura de ${j.title}`"
                data-testid="delete-application"
                @click="emit('remove', j)"
              />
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

  <ConfirmDialog
    v-model="confirmOpen"
    title="Confirmar mudança de status"
    :text="pending ? `Marcar &quot;${pending.job.title}&quot; como &quot;${statusOf(pending.status).label}&quot;? Você poderá desfazer logo em seguida.` : ''"
    @confirm="confirmPending"
  />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { groupByStatus } from '@/domain/pipeline';
import type { Job } from '@/types/jobhunter';

const props = defineProps<{ jobs: Job[] }>();
const view = ref<'kanban' | 'table'>('kanban');
const columns = computed(() => groupByStatus(props.jobs));
const statusOf = (code: string) => columns.value.find((c) => c.status.code === code)!.status;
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
            <VCardText class="pa-3">
              <div class="text-body-1 font-weight-medium">{{ j.title }}</div>
              <div class="text-body-2 text-medium-emphasis">{{ j.company }}</div>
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
      <tr v-for="j in jobs" :key="j.id">
        <td>{{ j.title }}</td>
        <td>{{ j.company }}</td>
        <td>
          <VChip size="small" :color="statusOf(j.status).color" :prepend-icon="statusOf(j.status).icon">{{ statusOf(j.status).label }}</VChip>
        </td>
      </tr>
    </tbody>
  </VTable>
</template>

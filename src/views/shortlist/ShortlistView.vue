<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PageState from '@/components/shared/PageState.vue';
import { toBoardItems } from '@/domain/applications';
import { useApplicationsStore } from '@/store/applicationsStore';
import { useJobsStore } from '@/store/jobsStore';

const apps = useApplicationsStore();
const jobs = useJobsStore();
const failed = ref(false);

async function load() {
  failed.value = false;
  await Promise.all([
    apps.load(),
    jobs.loadCatalog().catch(() => {
      failed.value = true;
    })
  ]);
}
onMounted(load);

const rows = computed(() => toBoardItems(apps.items, jobs.catalog).filter((i) => i.status === 'SHORTLISTED'));
const state = computed(() => (failed.value || apps.state === 'error' ? 'error' : rows.value.length ? 'ready' : apps.state === 'loading' ? 'loading' : 'empty'));
</script>

<template>
  <h1 class="text-h4 mb-4">Lista de interesse</h1>
  <PageState
    :state="state"
    empty-message="Nenhuma vaga na lista de interesse."
    empty-hint="Vagas marcadas como de interesse aparecem aqui."
    error-message="Não foi possível carregar a lista. Tente novamente."
    @retry="load"
  >
    <VTable>
      <thead>
        <tr>
          <th scope="col">Cargo</th>
          <th scope="col">Empresa</th>
          <th scope="col">Pontuação</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in rows" :key="r.id" data-testid="shortlist-row">
          <td>{{ r.title }}</td>
          <td>{{ r.company }}</td>
          <td>Não avaliado</td>
        </tr>
      </tbody>
    </VTable>
  </PageState>
</template>

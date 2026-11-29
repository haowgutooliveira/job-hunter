<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PageState from '@/components/shared/PageState.vue';
import { mockJobs } from '@/data/mock';
import { rankByScore } from '@/domain/scoring';
import type { Job } from '@/types/jobhunter';

const state = ref<'loading' | 'empty' | 'error' | 'ready'>('loading');
const jobs = ref<Job[]>([]);

async function load() {
  state.value = 'loading';
  try {
    jobs.value = mockJobs.filter((j) => j.status === 'SHORTLISTED');
    state.value = jobs.value.length ? 'ready' : 'empty';
  } catch {
    state.value = 'error';
  }
}
onMounted(load);

const ranked = computed(() => rankByScore(jobs.value));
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
        <tr v-for="r in ranked" :key="r.job.id" data-testid="shortlist-row">
          <td>{{ r.job.title }}</td>
          <td>{{ r.job.company }}</td>
          <td>{{ r.result.score === null ? 'Sem avaliação' : `${r.result.score} / 100` }}</td>
        </tr>
      </tbody>
    </VTable>
  </PageState>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import PageState from '@/components/shared/PageState.vue';
import ApplicationsBoard from '@/components/shared/ApplicationsBoard.vue';
import { mockJobs } from '@/data/mock';
import type { Job } from '@/types/jobhunter';

const state = ref<'loading' | 'empty' | 'error' | 'ready'>('loading');
const jobs = ref<Job[]>([]);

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
    <ApplicationsBoard :jobs="jobs" />
  </PageState>
</template>

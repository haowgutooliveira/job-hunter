<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PageState from '@/components/shared/PageState.vue';
import { mockJobs } from '@/data/mock';
import { SCORE_CRITERIA, rankByScore, type ScoredJob } from '@/domain/scoring';
import type { Job } from '@/types/jobhunter';

const state = ref<'loading' | 'empty' | 'error' | 'ready'>('loading');
const ranked = ref<ScoredJob<Job>[]>([]);
const selectedId = ref<string | null>(null);

// Dados mock locais; o cálculo é determinístico (sem LLM).
async function load() {
  state.value = 'loading';
  try {
    ranked.value = rankByScore(mockJobs);
    selectedId.value = ranked.value[0]?.job.id ?? null;
    state.value = ranked.value.length ? 'ready' : 'empty';
  } catch {
    state.value = 'error';
  }
}
onMounted(load);

const selected = computed(() => ranked.value.find((r) => r.job.id === selectedId.value) ?? null);
const totalWeight = SCORE_CRITERIA.reduce((n, c) => n + c.max, 0);
const scoreText = (s: number | null) => (s === null ? 'Sem avaliação' : `${s} / 100`);
</script>

<template>
  <div class="d-flex align-center ga-2 mb-4">
    <h1 class="text-h4">Pontuação</h1>
    <VTooltip location="bottom" max-width="320">
      <template #activator="{ props }">
        <VBtn v-bind="props" icon="mdi-information-outline" variant="text" size="small" aria-label="Como a pontuação é calculada" />
      </template>
      Cálculo determinístico sobre os critérios avaliados. Informação desconhecida não penaliza: o critério fica "Não avaliado".
    </VTooltip>
  </div>

  <PageState
    :state="state"
    empty-message="Nenhuma vaga para pontuar."
    error-message="Não foi possível carregar as pontuações. Tente novamente."
    @retry="load"
  >
    <VRow>
      <VCol cols="12" md="5">
        <VCard variant="outlined">
          <VCardTitle class="text-h6">Vagas por pontuação</VCardTitle>
          <VList density="comfortable" aria-label="Vagas ordenadas por pontuação">
            <VListItem
              v-for="r in ranked"
              :key="r.job.id"
              :active="r.job.id === selectedId"
              :title="r.job.title"
              :subtitle="r.job.company"
              data-testid="score-job"
              @click="selectedId = r.job.id"
            >
              <template #append>
                <VChip size="small" :color="r.result.score === null ? undefined : 'primary'" prepend-icon="mdi-chart-bar">
                  {{ scoreText(r.result.score) }}
                </VChip>
              </template>
            </VListItem>
          </VList>
        </VCard>
      </VCol>

      <VCol v-if="selected" cols="12" md="7">
        <VCard variant="outlined">
          <VCardTitle class="text-h6" tag="h2">{{ selected.job.title }} · {{ selected.job.company }}</VCardTitle>
          <VCardText>
            <p class="text-h5 mb-4" data-testid="score-total">{{ scoreText(selected.result.score) }}</p>
            <VTable>
              <thead>
                <tr>
                  <th scope="col">Critério</th>
                  <th scope="col">Pontos</th>
                  <th scope="col">Peso</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="b in selected.result.breakdown" :key="b.key" data-testid="criterion-row">
                  <td>{{ b.label }}</td>
                  <td>
                    <span v-if="b.evaluated">{{ b.points }}</span>
                    <VChip v-else size="small" prepend-icon="mdi-help-circle-outline">Não avaliado</VChip>
                  </td>
                  <td>{{ b.max }}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" colspan="2">Soma dos pesos</th>
                  <th data-testid="weights-total">{{ totalWeight }}</th>
                </tr>
              </tfoot>
            </VTable>
          </VCardText>
        </VCard>
      </VCol>
    </VRow>
  </PageState>
</template>

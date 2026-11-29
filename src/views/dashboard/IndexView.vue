<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PageState from '@/components/shared/PageState.vue';
import { APPLICATION_STATUSES } from '@/config/status';
import { buildDashboard, formatDueDate, pendingFollowups } from '@/domain/dashboard';
import { mockFollowups, mockJobs } from '@/data/mock';
import type { Followup, Job } from '@/types/jobhunter';

const state = ref<'loading' | 'empty' | 'error' | 'ready'>('loading');
const jobs = ref<Job[]>([]);
const followups = ref<Followup[]>([]);

// Dados mock locais; na Fase 3 a chamada passa para a camada de API.
async function load() {
  state.value = 'loading';
  try {
    jobs.value = mockJobs;
    followups.value = mockFollowups;
    state.value = jobs.value.length ? 'ready' : 'empty';
  } catch {
    state.value = 'error';
  }
}
onMounted(load);

const dashboard = computed(() => buildDashboard(jobs.value, followups.value));
const upcoming = computed(() => pendingFollowups(followups.value, jobs.value));
const maxCount = computed(() => Math.max(1, ...Object.values(dashboard.value.byStatus)));
const pipeline = computed(() =>
  APPLICATION_STATUSES.map((s) => ({ ...s, count: dashboard.value.byStatus[s.code] }))
);
</script>

<template>
  <h1 class="text-h4 mb-4">Painel</h1>
  <PageState
    :state="state"
    empty-message="Nenhuma vaga ainda."
    empty-hint="Use Buscar vagas quando estiver disponível (Fase 4)."
    error-message="Não foi possível carregar o painel. Tente novamente."
    @retry="load"
  >
    <VRow>
      <VCol v-for="kpi in dashboard.kpis" :key="kpi.key" cols="12" sm="6" lg="3">
        <VCard variant="outlined" :data-testid="`kpi-${kpi.key}`">
          <VCardText class="d-flex align-center ga-4">
            <VIcon :icon="kpi.icon" size="32" color="primary" aria-hidden="true" />
            <div>
              <div class="text-h4">{{ kpi.value }}</div>
              <div class="text-body-2 text-medium-emphasis">{{ kpi.label }}</div>
            </div>
          </VCardText>
        </VCard>
      </VCol>

      <VCol cols="12" lg="8">
        <VCard variant="outlined">
          <VCardTitle class="text-h6">Pipeline por status</VCardTitle>
          <VCardText>
            <ul class="list-unstyled pa-0 ma-0" style="list-style: none">
              <li
                v-for="s in pipeline"
                :key="s.code"
                class="d-flex align-center ga-3 mb-2"
                :data-testid="`pipeline-${s.code}`"
                :data-count="s.count"
              >
                <span class="d-flex align-center ga-2" style="width: 200px">
                  <VIcon :icon="s.icon" size="18" aria-hidden="true" />
                  <span class="text-body-2">{{ s.label }}</span>
                </span>
                <VProgressLinear
                  :model-value="(s.count / maxCount) * 100"
                  :color="s.color"
                  height="12"
                  rounded
                  :aria-label="`${s.label}: ${s.count}`"
                />
                <span class="text-body-2 font-weight-bold" style="width: 24px">{{ s.count }}</span>
              </li>
            </ul>
          </VCardText>
        </VCard>
      </VCol>

      <VCol cols="12" lg="4">
        <VCard variant="outlined">
          <VCardTitle class="text-h6">Follow-ups pendentes</VCardTitle>
          <VCardText>
            <p v-if="!upcoming.length" class="text-body-2" role="status">Nenhum follow-up pendente.</p>
            <ul v-else class="pa-0 ma-0" style="list-style: none">
              <li v-for="f in upcoming" :key="f.id" class="mb-3" data-testid="followup-item">
                <div class="text-body-1">{{ f.title }}</div>
                <div class="text-body-2 text-medium-emphasis">
                  {{ f.jobTitle }}<template v-if="f.company"> · {{ f.company }}</template> · até {{ formatDueDate(f.dueDate) }}
                </div>
              </li>
            </ul>
          </VCardText>
        </VCard>
      </VCol>
    </VRow>
  </PageState>
</template>

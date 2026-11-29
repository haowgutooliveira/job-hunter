<script setup lang="ts">
import { computed, onMounted } from 'vue';
import PageState from '@/components/shared/PageState.vue';
import { APPLICATION_STATUSES } from '@/config/status';
import { buildApplicationsDashboard } from '@/domain/dashboard';
import { useApplicationsStore } from '@/store/applicationsStore';

const apps = useApplicationsStore();
const load = () => apps.load();
onMounted(load);

const dashboard = computed(() => buildApplicationsDashboard(apps.items));
const followupCount = computed(() => dashboard.value.kpis.find((k) => k.key === 'followups')?.value ?? 0);
const maxCount = computed(() => Math.max(1, ...Object.values(dashboard.value.byStatus)));
const pipeline = computed(() =>
  APPLICATION_STATUSES.map((s) => ({ ...s, count: dashboard.value.byStatus[s.code] }))
);
</script>

<template>
  <h1 class="text-h4 mb-4">Painel</h1>
  <PageState
    :state="apps.state"
    empty-message="Nenhuma candidatura ainda."
    empty-hint="Adicione vagas à lista de interesse na página de vagas."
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
            <p class="text-body-2" role="status">
              {{ followupCount }} {{ followupCount === 1 ? 'candidatura com data de retorno' : 'candidaturas com data de retorno' }}.
            </p>
            <RouterLink to="/followups">Ver follow-ups</RouterLink>
          </VCardText>
        </VCard>
      </VCol>
    </VRow>
  </PageState>
</template>

<script setup lang="ts">
import { mockProfile as p } from '@/data/mock';
import SalaryField from '@/components/shared/SalaryField.vue';
import { SENIORITY_LABELS, WORK_MODEL_LABELS } from '@/domain/jobFilters';
</script>

<template>
  <h1 class="text-h4 mb-4">Perfil profissional</h1>
  <VRow>
    <VCol cols="12" md="7">
      <VCard variant="outlined" class="mb-4">
        <VCardTitle class="text-h6" tag="h2">{{ p.name }}</VCardTitle>
        <VCardText>
          <p class="text-subtitle-1">{{ p.headline }}</p>
          <p class="mt-2">{{ p.summary }}</p>
          <p class="mt-2 text-body-2">Idiomas: {{ p.languages.join(', ') }}</p>
        </VCardText>
      </VCard>
      <VCard variant="outlined">
        <VCardTitle class="text-h6" tag="h2">Experiências</VCardTitle>
        <VCardText>
          <ul class="pa-0" style="list-style: none">
            <li v-for="e in p.experiences" :key="e.company + e.period" class="mb-3">
              <div class="text-body-1">{{ e.role }}</div>
              <div class="text-body-2 text-medium-emphasis">{{ e.company }} · {{ e.period }}</div>
            </li>
          </ul>
        </VCardText>
      </VCard>
    </VCol>
    <VCol cols="12" md="5">
      <VCard variant="outlined" class="mb-4">
        <VCardTitle class="text-h6" tag="h2">Skills</VCardTitle>
        <VCardText class="d-flex flex-wrap ga-2"><VChip v-for="s in p.skills" :key="s" size="small">{{ s }}</VChip></VCardText>
      </VCard>
      <VCard variant="outlined" class="mb-4">
        <VCardTitle class="text-h6" tag="h2">Busca-alvo</VCardTitle>
        <VCardText>
          <p>Cargos: {{ p.targetRoles.join(', ') }}</p>
          <p>Senioridade: {{ p.targetSeniority.map((s) => SENIORITY_LABELS[s]).join(', ') }}</p>
          <p>Modelos: {{ p.workModels.map((m) => WORK_MODEL_LABELS[m]).join(', ') }}</p>
        </VCardText>
      </VCard>
      <SalaryField />
    </VCol>
  </VRow>
</template>

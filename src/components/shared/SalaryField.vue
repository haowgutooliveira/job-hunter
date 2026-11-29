<script setup lang="ts">
import { ref } from 'vue';
import { loadSalary, saveSalary } from '@/domain/salaryStore';

const value = ref(loadSalary());
const status = ref<'idle' | 'saved' | 'unavailable'>('idle');

function save() {
  status.value = saveSalary(value.value) ? 'saved' : 'unavailable';
}
</script>

<template>
  <VCard variant="outlined">
    <VCardTitle class="text-h6" tag="h2">Pretensão salarial</VCardTitle>
    <VCardText>
      <VTextField
        v-model="value"
        label="Pretensão salarial"
        hint="Fica apenas neste navegador. Não é enviada nem versionada."
        persistent-hint
        density="compact"
        data-testid="salary-input"
        @update:model-value="status = 'idle'"
      />
      <VBtn class="mt-4" color="primary" data-testid="salary-save" @click="save">Salvar</VBtn>
      <p v-if="status === 'saved'" role="status" class="text-body-2 mt-2" data-testid="salary-saved">Salvo neste navegador.</p>
      <VAlert v-if="status === 'unavailable'" type="warning" variant="tonal" role="alert" class="mt-3" data-testid="salary-unavailable">
        Não foi possível salvar: o armazenamento do navegador está indisponível. O valor vale só até fechar esta página.
      </VAlert>
    </VCardText>
  </VCard>
</template>

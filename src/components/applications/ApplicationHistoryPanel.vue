<script setup lang="ts">
import PageState from '@/components/shared/PageState.vue';
import { APPLICATION_STATUSES } from '@/config/status';
import { formatDateTime } from '@/domain/applications';
import type { ApiHistory } from '@/types/api';

defineProps<{ modelValue: boolean; title: string; entries: ApiHistory[]; state: 'loading' | 'error' | 'ready' }>();
defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'retry'): void }>();
const label = (code: string | null) => (code ? APPLICATION_STATUSES.find((s) => s.code === code)?.label ?? code : 'Criada');
</script>

<template>
  <VDialog :model-value="modelValue" max-width="420" scrollable @update:model-value="$emit('update:modelValue', $event)">
    <VCard data-testid="history-panel" aria-labelledby="history-title">
      <VCardTitle id="history-title">Histórico: {{ title }}</VCardTitle>
      <VCardText>
        <PageState :state="state" error-message="Não foi possível carregar o histórico." @retry="$emit('retry')">
          <ol class="pa-0 ma-0" style="list-style: none">
            <li v-for="h in entries" :key="h.id" class="mb-3" data-testid="history-entry">
              <div class="text-body-1">{{ label(h.from_status) }} → {{ label(h.to_status) }}</div>
              <div class="text-body-2 text-medium-emphasis">{{ formatDateTime(h.changed_at) }}</div>
              <div v-if="h.note" class="text-body-2">{{ h.note }}</div>
            </li>
          </ol>
        </PageState>
      </VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn @click="$emit('update:modelValue', false)">Fechar</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

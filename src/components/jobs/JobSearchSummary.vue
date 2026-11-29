<script setup lang="ts">
import type { JobSearchResponse } from '@/types/api';

defineProps<{ summary: JobSearchResponse; busy?: boolean }>();
defineEmits<{ (e: 'retry', id: number): void }>();

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
</script>

<template>
  <div aria-live="polite">
    <p class="text-subtitle-2 mb-2" data-testid="summary-totals">
      Total: {{ plural(summary.totals.new, 'nova', 'novas') }}, {{ plural(summary.totals.updated, 'atualizada', 'atualizadas') }},
      {{ plural(summary.totals.ignored, 'ignorada', 'ignoradas') }}<template v-if="summary.totals.errors">, {{ plural(summary.totals.errors, 'empresa com erro', 'empresas com erro') }}</template>
    </p>
    <VList density="compact" lines="two" aria-label="Resultado por empresa">
      <VListItem v-for="c in summary.companies" :key="c.company_source_id" data-testid="summary-row">
        <template #prepend>
          <VIcon :icon="c.status === 'ok' ? 'mdi-check-circle-outline' : 'mdi-alert-circle-outline'" :color="c.status === 'ok' ? 'success' : 'error'" :aria-label="c.status === 'ok' ? 'Concluída' : 'Com erro'" />
        </template>
        <VListItemTitle>{{ c.name }}</VListItemTitle>
        <VListItemSubtitle v-if="c.status === 'ok'">
          {{ plural(c.new, 'nova', 'novas') }} · {{ plural(c.updated, 'atualizada', 'atualizadas') }} · {{ plural(c.ignored, 'ignorada', 'ignoradas') }}
        </VListItemSubtitle>
        <VListItemSubtitle v-else class="text-error">{{ c.error }}</VListItemSubtitle>
        <template v-if="c.status === 'error'" #append>
          <VBtn size="small" variant="outlined" :disabled="busy" :data-testid="`retry-company-${c.company_source_id}`" @click="$emit('retry', c.company_source_id)">Tentar de novo</VBtn>
        </template>
      </VListItem>
    </VList>
  </div>
</template>

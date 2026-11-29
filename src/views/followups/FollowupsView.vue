<script setup lang="ts">
import { computed } from 'vue';
import { mockFollowups, mockJobs } from '@/data/mock';
import { formatDueDate, pendingFollowups } from '@/domain/dashboard';

const pending = computed(() => pendingFollowups(mockFollowups, mockJobs));
const done = computed(() => mockFollowups.filter((f) => f.done));
</script>

<template>
  <h1 class="text-h4 mb-4">Follow-ups</h1>
  <h2 class="text-h6 mb-2">Pendentes</h2>
  <p v-if="!pending.length" role="status" class="mb-4">Nenhum follow-up pendente.</p>
  <ul v-else class="pa-0 mb-6" style="list-style: none">
    <li v-for="f in pending" :key="f.id" class="mb-3" data-testid="followup-pending">
      <div class="text-body-1">{{ f.title }}</div>
      <div class="text-body-2 text-medium-emphasis">{{ f.jobTitle }} · até {{ formatDueDate(f.dueDate) }}</div>
    </li>
  </ul>
  <h2 class="text-h6 mb-2">Concluídos</h2>
  <ul class="pa-0" style="list-style: none">
    <li v-for="f in done" :key="f.id" class="mb-2 d-flex align-center ga-2" data-testid="followup-done">
      <VIcon icon="mdi-check-circle-outline" color="success" aria-hidden="true" />{{ f.title }}
    </li>
  </ul>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { mockGmailMessages } from '@/data/mock';
import { MESSAGE_KIND_LABELS } from '@/config/labels';
import { formatDueDate } from '@/domain/dashboard';

const messages = ref(mockGmailMessages);
</script>

<template>
  <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-4">
    <h1 class="text-h4">Gmail</h1>
    <VChip prepend-icon="mdi-eye-outline">Somente leitura</VChip>
  </div>
  <VAlert type="info" variant="tonal" class="mb-4">
    A integração com o Gmail (Fase 7) será somente leitura e iniciada manualmente. Abaixo, mensagens de exemplo.
  </VAlert>
  <VTable>
    <thead>
      <tr>
        <th scope="col">Remetente</th>
        <th scope="col">Assunto</th>
        <th scope="col">Tipo</th>
        <th scope="col">Recebida em</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="m in messages" :key="m.id" data-testid="gmail-row">
        <td>{{ m.from }}</td>
        <td>{{ m.subject }}</td>
        <td><VChip size="small">{{ MESSAGE_KIND_LABELS[m.kind] }}</VChip></td>
        <td>{{ formatDueDate(m.receivedAt) }}</td>
      </tr>
    </tbody>
  </VTable>
</template>

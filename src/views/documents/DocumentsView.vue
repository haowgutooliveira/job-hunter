<script setup lang="ts">
import { mockDocuments } from '@/data/mock';
import { DOCUMENT_TYPE_LABELS } from '@/config/labels';
import { formatDueDate } from '@/domain/dashboard';
</script>

<template>
  <h1 class="text-h4 mb-4">Documentos</h1>
  <p class="text-body-2 text-medium-emphasis mb-4">Os arquivos ficam armazenados localmente. Nesta fase, a lista é de exemplo.</p>
  <VTable>
    <thead>
      <tr>
        <th scope="col">Nome</th>
        <th scope="col">Tipo</th>
        <th scope="col">Atualizado em</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="d in mockDocuments" :key="d.id" data-testid="document-row">
        <td>{{ d.name }}</td>
        <td>{{ DOCUMENT_TYPE_LABELS[d.type] }}</td>
        <td>{{ formatDueDate(d.updatedAt) }}</td>
      </tr>
    </tbody>
  </VTable>
</template>

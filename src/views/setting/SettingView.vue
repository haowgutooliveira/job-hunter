<script setup lang="ts">
const items = [
  { icon: 'mdi-email-outline', title: 'Gmail', text: 'Somente leitura, com autorização manual (Fase 7).' },
  { icon: 'mdi-robot-outline', title: 'IA opcional', text: 'Desativada. Só será usada sob demanda (Fase 8).' },
  { icon: 'mdi-database-outline', title: 'Armazenamento', text: 'Local: SQLite e arquivos na sua máquina.' }
];
</script>

<template>
  <h1 class="text-h4 mb-4">Configurações</h1>
  <VList lines="two" aria-label="Configurações">
    <VListItem v-for="i in items" :key="i.title" :prepend-icon="i.icon" :title="i.title" :subtitle="i.text" />
  </VList>
</template>

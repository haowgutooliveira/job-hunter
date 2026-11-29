<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useSnackbarStore } from '@/store';
const store = useSnackbarStore();
const { showSnackbar, message, color, action } = storeToRefs(store);
</script>
<template>
  <VSnackbar v-model="showSnackbar" :timeout="action ? 8000 : 3000" location="top" :color="color" role="status">
    {{ message }}
    <template v-slot:actions>
      <VBtn v-if="action" variant="text" data-testid="snackbar-action" @click="store.runAction()">{{ action.label }}</VBtn>
      <VBtn density="comfortable" icon="mdi-close" color="white" aria-label="Fechar aviso" @click="showSnackbar = false" />
    </template>
  </VSnackbar>
</template>

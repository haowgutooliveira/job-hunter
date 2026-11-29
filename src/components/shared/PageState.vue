<script setup lang="ts">
withDefaults(
  defineProps<{
    state: 'loading' | 'empty' | 'error' | 'ready';
    emptyMessage?: string;
    emptyHint?: string;
    errorMessage?: string;
  }>(),
  {
    emptyMessage: 'Nada por aqui ainda.',
    emptyHint: '',
    errorMessage: 'Não foi possível carregar os dados.'
  }
);
defineEmits<{ (e: 'retry'): void }>();
</script>

<template>
  <div v-if="state === 'loading'" aria-busy="true" role="status" aria-label="Carregando">
    <VSkeletonLoader type="heading, list-item-two-line, list-item-two-line, list-item-two-line" />
  </div>
  <VAlert v-else-if="state === 'error'" type="error" variant="tonal" role="alert">
    {{ errorMessage }}
    <template #append>
      <VBtn variant="outlined" size="small" @click="$emit('retry')">Tentar novamente</VBtn>
    </template>
  </VAlert>
  <div v-else-if="state === 'empty'" class="text-center pa-8" role="status">
    <VIcon icon="mdi-tray-remove" size="40" color="grey" aria-hidden="true" />
    <p class="text-subtitle-1 mt-2">{{ emptyMessage }}</p>
    <p v-if="emptyHint" class="text-body-2 text-medium-emphasis">{{ emptyHint }}</p>
  </div>
  <slot v-else />
</template>

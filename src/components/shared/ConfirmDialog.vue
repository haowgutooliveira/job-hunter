<script setup lang="ts">
defineProps<{ modelValue: boolean; title: string; text: string; confirmLabel?: string }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'confirm'): void }>();
</script>

<template>
  <VDialog :model-value="modelValue" max-width="420" @update:model-value="emit('update:modelValue', $event)">
    <VCard role="alertdialog" aria-labelledby="confirm-title" data-testid="confirm-dialog">
      <VCardTitle id="confirm-title">{{ title }}</VCardTitle>
      <VCardText>{{ text }}</VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn data-testid="confirm-cancel" @click="emit('update:modelValue', false)">Cancelar</VBtn>
        <VBtn color="primary" variant="flat" data-testid="confirm-ok" @click="emit('confirm')">{{ confirmLabel ?? 'Confirmar' }}</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

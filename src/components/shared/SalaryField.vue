<script setup lang="ts">
defineProps<{ modelValue: string; errorMessages?: string }>();
defineEmits<{ (e: 'update:modelValue', v: string): void }>();
</script>

<template>
  <VCard variant="outlined">
    <VCardTitle class="text-h6" tag="h2">Pretensão salarial</VCardTitle>
    <VCardText>
      <VTextField
        :model-value="modelValue"
        type="number"
        label="Pretensão salarial"
        hint="Guardada apenas no banco local. Nunca é versionada."
        persistent-hint
        density="compact"
        :error-messages="errorMessages"
        data-testid="salary-input"
        @update:model-value="$emit('update:modelValue', String($event ?? ''))"
      />
    </VCardText>
  </VCard>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue';
import PageState from '@/components/shared/PageState.vue';
import SalaryField from '@/components/shared/SalaryField.vue';
import { API_WORK_MODEL_LABELS } from '@/config/labels';
import { emptyProfileForm, formToProfile, profileToForm } from '@/domain/profileForm';
import type { ApiError } from '@/domain/apiErrors';
import { useProfileStore } from '@/store/profileStore';
import { useSnackbarStore } from '@/store/snackbarStore';

const store = useProfileStore();
const snackbar = useSnackbarStore();
const form = reactive(emptyProfileForm());
const fieldErrors = ref<Record<string, string>>({});
const saving = ref(false);

const SENIORITY_LABELS: Record<string, string> = {
  JUNIOR: 'Júnior', MID: 'Pleno', SENIOR: 'Sênior', STAFF: 'Staff', LEAD: 'Líder', DIRECTOR: 'Diretor', EXECUTIVE: 'Executivo'
};
const toItems = (labels: Record<string, string>) => Object.entries(labels).map(([value, title]) => ({ value, title }));
const seniorityItems = toItems(SENIORITY_LABELS);
const modelItems = toItems(API_WORK_MODEL_LABELS).filter((i) => i.value !== 'UNKNOWN');

watch(() => store.profile, (p) => Object.assign(form, profileToForm(p)), { immediate: true });
onMounted(() => store.load());

async function save() {
  if (saving.value) return;
  saving.value = true;
  fieldErrors.value = {};
  try {
    await store.save(formToProfile(form));
    snackbar.showMessage('Perfil salvo.', 'success');
  } catch (e) {
    const err = e as ApiError;
    fieldErrors.value = err.fieldErrors ?? {};
    snackbar.showMessage(err.message, 'error');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <h1 class="text-h4 mb-4">Perfil profissional</h1>
  <PageState :state="store.state" error-message="Não foi possível carregar o perfil. Tente novamente." @retry="store.load()">
    <VRow>
      <VCol cols="12" md="7">
        <VCard variant="outlined">
          <VCardTitle class="text-h6" tag="h2">Dados profissionais</VCardTitle>
          <VCardText>
            <VTextField v-model="form.full_name" label="Nome completo" :error-messages="fieldErrors.full_name" density="compact" data-testid="profile-name" />
            <VTextField v-model="form.headline" label="Título profissional" :error-messages="fieldErrors.headline" density="compact" data-testid="profile-headline" />
            <VTextarea v-model="form.summary" label="Resumo" rows="3" :error-messages="fieldErrors.summary" density="compact" data-testid="profile-summary" />
            <VTextField v-model="form.skills" label="Skills (separadas por vírgula)" :error-messages="fieldErrors.skills" density="compact" data-testid="profile-skills" />
            <VTextField v-model="form.years_experience" type="number" label="Anos de experiência" :error-messages="fieldErrors.years_experience" density="compact" data-testid="profile-years" />
            <VSelect v-model="form.seniority" :items="seniorityItems" label="Senioridade" clearable density="compact" data-testid="profile-seniority" />
            <VSelect v-model="form.preferred_work_model" :items="modelItems" label="Modelo de trabalho preferido" clearable density="compact" data-testid="profile-workmodel" />
          </VCardText>
        </VCard>
      </VCol>
      <VCol cols="12" md="5">
        <SalaryField v-model="form.salary_expectation" :error-messages="fieldErrors.salary_expectation" />
        <VBtn class="mt-4" color="primary" :loading="saving" :disabled="saving" data-testid="profile-save" @click="save">Salvar perfil</VBtn>
      </VCol>
    </VRow>
  </PageState>
</template>

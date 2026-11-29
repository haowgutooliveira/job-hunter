<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PageState from '@/components/shared/PageState.vue';
import CompanySourcesPanel from '@/components/settings/CompanySourcesPanel.vue';
import { listSettings, saveSetting } from '@/api/settings';
import { toApiError } from '@/domain/apiErrors';
import { settingToText, textToSetting } from '@/domain/settingsForm';
import { useSnackbarStore } from '@/store/snackbarStore';

const snackbar = useSnackbarStore();
const state = ref<'loading' | 'error' | 'ready'>('loading');
const values = ref<Record<string, unknown>>({});
const drafts = ref<Record<string, string>>({});
const newKey = ref('');
const newValue = ref('');

const keys = computed(() => Object.keys(values.value).sort());

function apply(v: Record<string, unknown>) {
  values.value = v;
  drafts.value = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, settingToText(x)]));
}

async function load() {
  state.value = 'loading';
  try {
    apply(await listSettings());
    state.value = 'ready';
  } catch {
    state.value = 'error';
  }
}
onMounted(load);

async function save(key: string, text: string, original: unknown) {
  const parsed = textToSetting(text, original);
  if (!parsed.ok) {
    snackbar.showMessage('Valor inválido: informe um JSON válido.', 'error');
    return;
  }
  try {
    apply(await saveSetting(key, parsed.value));
    snackbar.showMessage('Configuração salva.', 'success');
  } catch (e) {
    snackbar.showMessage(toApiError(e, 'setting').message, 'error');
  }
}
async function addNew() {
  await save(newKey.value.trim(), newValue.value, undefined);
  if (values.value[newKey.value.trim()] !== undefined) newKey.value = newValue.value = '';
}

const info = [
  { icon: 'mdi-email-outline', title: 'Gmail', text: 'Somente leitura, com autorização manual (Fase 7).' },
  { icon: 'mdi-robot-outline', title: 'IA opcional', text: 'Desativada. Só será usada sob demanda (Fase 8).' },
  { icon: 'mdi-database-outline', title: 'Armazenamento', text: 'Local: SQLite e arquivos na sua máquina.' }
];
</script>

<template>
  <h1 class="text-h4 mb-4">Configurações</h1>
  <VList lines="two" aria-label="Informações" class="mb-4">
    <VListItem v-for="i in info" :key="i.title" :prepend-icon="i.icon" :title="i.title" :subtitle="i.text" />
  </VList>

  <CompanySourcesPanel />

  <PageState :state="state" error-message="Não foi possível carregar as configurações. Tente novamente." @retry="load">
    <VCard variant="outlined">
      <VCardTitle class="text-h6" tag="h2">Preferências salvas</VCardTitle>
      <VCardText>
        <p v-if="!keys.length" class="text-body-2 mb-3" role="status">Nenhuma configuração salva.</p>
        <div v-for="k in keys" :key="k" class="d-flex align-center ga-3 mb-2" data-testid="setting-row">
          <VTextField v-model="drafts[k]" :label="k" density="compact" hide-details :data-testid="`setting-value-${k}`" />
          <VBtn color="primary" variant="outlined" :data-testid="`setting-save-${k}`" @click="save(k, drafts[k], values[k])">Salvar</VBtn>
        </div>
        <div class="d-flex align-center ga-3 mt-4">
          <VTextField v-model="newKey" label="Nova chave" density="compact" hide-details data-testid="setting-new-key" />
          <VTextField v-model="newValue" label="Valor" density="compact" hide-details data-testid="setting-new-value" />
          <VBtn variant="outlined" :disabled="!newKey.trim()" data-testid="setting-add" @click="addNew">Adicionar</VBtn>
        </div>
      </VCardText>
    </VCard>
  </PageState>
</template>

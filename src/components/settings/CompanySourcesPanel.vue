<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import PageState from '@/components/shared/PageState.vue';
import ConfirmDialog from '@/components/shared/ConfirmDialog.vue';
import { API_SOURCE_LABELS } from '@/config/labels';
import type { ApiError } from '@/domain/apiErrors';
import type { ApiCompanySource, ApiSearchableSource } from '@/types/api';
import { useCompanySourcesStore } from '@/store/companySourcesStore';
import { useSnackbarStore } from '@/store/snackbarStore';

const store = useCompanySourcesStore();
const snackbar = useSnackbarStore();
const sources: ApiSearchableSource[] = ['GREENHOUSE', 'LEVER', 'ASHBY'];

const form = reactive({ name: '', source: 'GREENHOUSE' as ApiSearchableSource, board_token: '' });
const sending = ref(false);
const formError = ref('');
const fieldErrors = ref<Record<string, string>>({});

onMounted(() => store.load());

async function add() {
  if (sending.value) return;
  sending.value = true;
  formError.value = '';
  fieldErrors.value = {};
  try {
    await store.create({ name: form.name.trim(), source: form.source, board_token: form.board_token.trim(), active: true });
    form.name = form.board_token = '';
    snackbar.showMessage('Empresa adicionada.', 'success');
  } catch (e) {
    const err = e as ApiError;
    fieldErrors.value = err.fieldErrors ?? {};
    if (err.status !== 422) formError.value = err.message;
  } finally {
    sending.value = false;
  }
}

async function toggle(c: ApiCompanySource, active: boolean | null) {
  try {
    await store.update(c.id, { active: !!active });
  } catch (e) {
    snackbar.showMessage((e as ApiError).message, 'error');
  }
}

const removing = ref<ApiCompanySource | null>(null);
const removeOpen = ref(false);
function askRemove(c: ApiCompanySource) {
  removing.value = c;
  removeOpen.value = true;
}
async function confirmRemove() {
  const c = removing.value;
  removeOpen.value = false;
  if (!c) return;
  try {
    await store.remove(c.id);
    snackbar.showMessage('Empresa excluída.', 'success');
  } catch (e) {
    snackbar.showMessage((e as ApiError).message, 'error');
  }
}
</script>

<template>
  <VCard variant="outlined" class="mb-4">
    <VCardTitle class="text-h6" tag="h2">Empresas monitoradas</VCardTitle>
    <VCardSubtitle class="text-wrap">A busca de vagas consulta apenas estas empresas, e só quando você clica em "Buscar vagas".</VCardSubtitle>
    <VCardText>
      <VAlert v-if="formError" type="error" variant="tonal" role="alert" class="mb-3" data-testid="company-form-error">{{ formError }}</VAlert>
      <div class="d-flex flex-wrap align-start ga-3 mb-4">
        <VTextField v-model="form.name" label="Nome da empresa" :error-messages="fieldErrors.name" density="compact" data-testid="company-name" />
        <VTextField v-model="form.board_token" label="Board token" hint="Ex.: o trecho 'acme' em boards.greenhouse.io/acme" :error-messages="fieldErrors.board_token" density="compact" data-testid="company-token" />
        <VRadioGroup v-model="form.source" inline hide-details label="Fonte" density="compact" data-testid="company-source">
          <VRadio v-for="s in sources" :key="s" :label="API_SOURCE_LABELS[s]" :value="s" />
        </VRadioGroup>
        <VBtn color="primary" variant="flat" prepend-icon="mdi-plus" :loading="sending" :disabled="sending || !form.name.trim() || !form.board_token.trim()" data-testid="company-add" @click="add">
          Adicionar
        </VBtn>
      </div>

      <PageState
        :state="store.state === 'ready' ? 'ready' : store.state"
        empty-message="Nenhuma empresa monitorada."
        empty-hint="Cadastre empresas acima para poder buscar vagas."
        error-message="Não foi possível carregar as empresas. Tente novamente."
        @retry="store.load"
      >
        <VTable density="comfortable">
          <thead>
            <tr>
              <th scope="col">Empresa</th>
              <th scope="col">Fonte</th>
              <th scope="col">Token</th>
              <th scope="col">Ativa</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in store.items" :key="c.id" data-testid="company-row">
              <td>{{ c.name }}</td>
              <td>{{ API_SOURCE_LABELS[c.source] }}</td>
              <td>{{ c.board_token }}</td>
              <td>
                <VSwitch :model-value="c.active" hide-details density="compact" :aria-label="`Busca ativa para ${c.name}`" :data-testid="`company-active-${c.id}`" @update:model-value="toggle(c, $event)" />
              </td>
              <td>
                <VBtn icon="mdi-delete-outline" variant="text" size="small" :aria-label="`Excluir empresa ${c.name}`" :data-testid="`company-delete-${c.id}`" @click="askRemove(c)" />
              </td>
            </tr>
          </tbody>
        </VTable>
      </PageState>
    </VCardText>
  </VCard>

  <ConfirmDialog
    v-model="removeOpen"
    title="Excluir empresa"
    :text="removing ? `Excluir &quot;${removing.name}&quot; da lista? As vagas já importadas continuam salvas.` : ''"
    confirm-label="Excluir"
    @confirm="confirmRemove"
  />
</template>

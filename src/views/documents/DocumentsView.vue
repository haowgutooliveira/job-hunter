<script setup lang="ts">
import { onMounted, ref } from 'vue';
import PageState from '@/components/shared/PageState.vue';
import ConfirmDialog from '@/components/shared/ConfirmDialog.vue';
import { API_DOCUMENT_KIND_LABELS } from '@/config/labels';
import { formatDateTime } from '@/domain/applications';
import { formatSize, validateUpload } from '@/domain/documents';
import { toApiError, type ApiError } from '@/domain/apiErrors';
import { deleteDocument, downloadUrl, listDocuments, updateDocument, uploadDocument } from '@/api/documents';
import { useSnackbarStore } from '@/store/snackbarStore';
import type { ApiDocument, ApiDocumentKind } from '@/types/api';

const snackbar = useSnackbarStore();
const state = ref<'loading' | 'empty' | 'error' | 'ready'>('loading');
const docs = ref<ApiDocument[]>([]);
const file = ref<File[] | File | null>(null);
const kind = ref<ApiDocumentKind>('RESUME');
const uploading = ref(false);
const uploadError = ref('');
const kindItems = Object.entries(API_DOCUMENT_KIND_LABELS).map(([value, title]) => ({ value, title }));

async function load() {
  state.value = 'loading';
  try {
    docs.value = (await listDocuments({ limit: 100 })).items;
    state.value = docs.value.length ? 'ready' : 'empty';
  } catch {
    state.value = 'error';
  }
}
onMounted(load);

const chosen = () => (Array.isArray(file.value) ? file.value[0] : file.value) ?? null;

async function upload() {
  if (uploading.value) return;
  const f = chosen();
  const problem = validateUpload(f);
  if (problem) {
    uploadError.value = problem;
    return;
  }
  uploading.value = true;
  uploadError.value = '';
  try {
    await uploadDocument(f!, { kind: kind.value });
    file.value = null;
    snackbar.showMessage('Documento enviado.', 'success');
    await load();
  } catch (e) {
    uploadError.value = toApiError(e, 'document').message;
  } finally {
    uploading.value = false;
  }
}

async function changeKind(d: ApiDocument, value: ApiDocumentKind) {
  try {
    const updated = await updateDocument(d.id, { kind: value });
    Object.assign(d, updated ?? { kind: value });
  } catch (e) {
    snackbar.showMessage(toApiError(e, 'document').message, 'error');
  }
}

const removing = ref<ApiDocument | null>(null);
const removeOpen = ref(false);
function askRemove(d: ApiDocument) {
  removing.value = d;
  removeOpen.value = true;
}
async function confirmRemove() {
  const d = removing.value;
  removeOpen.value = false;
  if (!d) return;
  try {
    await deleteDocument(d.id);
    snackbar.showMessage('Documento excluído.', 'success');
    await load();
  } catch (e) {
    snackbar.showMessage((toApiError(e, 'document') as ApiError).message, 'error');
  }
}
</script>

<template>
  <h1 class="text-h4 mb-4">Documentos</h1>
  <p class="text-body-2 text-medium-emphasis mb-4">Os arquivos ficam armazenados localmente (pdf, docx, md ou txt).</p>

  <VCard variant="outlined" class="mb-4">
    <VCardText>
      <VAlert v-if="uploadError" type="error" variant="tonal" role="alert" class="mb-3" data-testid="document-error">{{ uploadError }}</VAlert>
      <VRow dense align="center">
        <VCol cols="12" md="6">
          <VFileInput v-model="file" label="Arquivo" density="compact" hide-details data-testid="document-file" />
        </VCol>
        <VCol cols="12" md="3">
          <VSelect v-model="kind" :items="kindItems" label="Tipo" density="compact" hide-details />
        </VCol>
        <VCol cols="12" md="3">
          <VBtn color="primary" prepend-icon="mdi-upload" :loading="uploading" :disabled="uploading" data-testid="document-upload" @click="upload">Enviar</VBtn>
        </VCol>
      </VRow>
    </VCardText>
  </VCard>

  <PageState
    :state="state"
    empty-message="Nenhum documento ainda."
    empty-hint="Envie um currículo para começar."
    error-message="Não foi possível carregar os documentos. Tente novamente."
    @retry="load"
  >
    <VTable>
      <thead>
        <tr>
          <th scope="col">Nome</th>
          <th scope="col">Tipo</th>
          <th scope="col">Tamanho</th>
          <th scope="col">Enviado em</th>
          <th scope="col">Ações</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="d in docs" :key="d.id" data-testid="document-row">
          <td>{{ d.original_name }}</td>
          <td style="min-width: 190px">
            <VSelect
              :model-value="d.kind"
              :items="kindItems"
              density="compact"
              hide-details
              :aria-label="`Tipo de ${d.original_name}`"
              @update:model-value="changeKind(d, $event)"
            />
          </td>
          <td>{{ formatSize(d.size_bytes) }}</td>
          <td>{{ formatDateTime(d.created_at) }}</td>
          <td>
            <VBtn
              icon="mdi-download"
              variant="text"
              size="small"
              :href="downloadUrl(d.id)"
              :aria-label="`Baixar ${d.original_name}`"
              data-testid="download-document"
            />
            <VBtn icon="mdi-delete-outline" variant="text" size="small" :aria-label="`Excluir ${d.original_name}`" data-testid="delete-document" @click="askRemove(d)" />
          </td>
        </tr>
      </tbody>
    </VTable>
  </PageState>

  <ConfirmDialog
    v-model="removeOpen"
    title="Excluir documento"
    :text="removing ? `Excluir &quot;${removing.original_name}&quot;? O arquivo será removido do disco.` : ''"
    confirm-label="Excluir"
    @confirm="confirmRemove"
  />
</template>

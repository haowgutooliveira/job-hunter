import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('@/api/profile');
vi.mock('@/api/documents');
vi.mock('@/api/settings');

import * as profileApi from '@/api/profile';
import * as docsApi from '@/api/documents';
import * as settingsApi from '@/api/settings';
import ProfileView from '@/views/profile/ProfileView.vue';
import DocumentsView from '@/views/documents/DocumentsView.vue';
import SettingView from '@/views/setting/SettingView.vue';
import { apiProfile, apiDocument, httpError, networkError } from '../helpers/fixtures';

const profile = vi.mocked(profileApi);
const docs = vi.mocked(docsApi);
const settings = vi.mocked(settingsApi);
const body = () => document.body;
let pinia: ReturnType<typeof createPinia>;

const mountView = async (c: any) => {
  const w = mount(c, { global: { plugins: [createVuetify(), pinia] }, attachTo: document.body });
  await flushPromises();
  return w;
};
const setInput = async (w: any, testid: string, value: string) => {
  await w.find(`[data-testid="${testid}"] input`).setValue(value);
};

beforeEach(() => {
  vi.resetAllMocks();
  document.body.innerHTML = '';
  localStorage.clear();
  pinia = createPinia();
  setActivePinia(pinia);
});

describe('ProfileView conectada (CF-08, CI-04)', () => {
  it('preenche o formulário com o perfil da API', async () => {
    profile.getProfile.mockResolvedValue(apiProfile() as any);
    const w = await mountView(ProfileView);
    expect((w.find('[data-testid="profile-name"] input').element as HTMLInputElement).value).toBe('Pessoa Teste');
  });

  it('perfil inexistente mostra formulário vazio, sem erro', async () => {
    profile.getProfile.mockResolvedValue(null as any);
    const w = await mountView(ProfileView);
    expect((w.find('[data-testid="profile-name"] input').element as HTMLInputElement).value).toBe('');
    // O hint do campo de salário (VMessages) também usa role="alert"; o erro de carga é um VAlert.
    expect(w.find('.v-alert[role="alert"]').exists()).toBe(false);
  });

  it('salvar faz PUT com o salário numérico e não toca o localStorage', async () => {
    profile.getProfile.mockResolvedValue(apiProfile() as any);
    profile.saveProfile.mockResolvedValue(apiProfile({ salary_expectation: 1 }) as any);
    const w = await mountView(ProfileView);
    await setInput(w, 'salary-input', '1');
    await w.find('[data-testid="profile-save"]').trigger('click');
    await flushPromises();
    expect(profile.saveProfile).toHaveBeenCalledWith(expect.objectContaining({ full_name: 'Pessoa Teste', salary_expectation: 1 }));
    expect(localStorage.length).toBe(0);
  });

  it('422 mostra o erro no campo', async () => {
    profile.getProfile.mockResolvedValue(apiProfile() as any);
    profile.saveProfile.mockRejectedValue(
      httpError(422, { detail: [{ loc: ['body', 'years_experience'], msg: 'deve ser >= 0' }], code: 'VALIDATION_ERROR' })
    );
    const w = await mountView(ProfileView);
    await w.find('[data-testid="profile-save"]').trigger('click');
    await flushPromises();
    expect(w.find('[data-testid="profile-years"]').text()).toContain('deve ser >= 0');
  });

  it('API offline mostra alerta com retry', async () => {
    profile.getProfile.mockRejectedValue(networkError());
    const w = await mountView(ProfileView);
    expect(w.find('[role="alert"]').exists()).toBe(true);
  });
});

describe('DocumentsView conectada (CF-09, CI-05)', () => {
  const pick = async (w: any, file: File) => {
    const input = w.find('[data-testid="document-file"] input').element as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    await w.find('[data-testid="document-file"] input').trigger('change');
    await flushPromises();
  };

  it('lista os documentos da API', async () => {
    docs.listDocuments.mockResolvedValue({ items: [apiDocument(), apiDocument({ id: 6, original_name: 'carta.md' })], total: 2 } as any);
    const w = await mountView(DocumentsView);
    expect(w.findAll('[data-testid="document-row"]')).toHaveLength(2);
    expect(w.text()).toContain('carta.md');
  });

  it('upload envia o arquivo e recarrega a lista', async () => {
    docs.listDocuments.mockResolvedValue({ items: [], total: 0 } as any);
    docs.uploadDocument.mockResolvedValue(apiDocument() as any);
    const w = await mountView(DocumentsView);
    const file = new File(['abc'], 'cv.pdf', { type: 'application/pdf' });
    await pick(w, file);
    await w.find('[data-testid="document-upload"]').trigger('click');
    await flushPromises();
    expect(docs.uploadDocument).toHaveBeenCalledWith(file, expect.objectContaining({ kind: expect.any(String) }));
    expect(docs.listDocuments).toHaveBeenCalledTimes(2);
  });

  it('arquivo vazio é bloqueado antes do envio', async () => {
    docs.listDocuments.mockResolvedValue({ items: [], total: 0 } as any);
    const w = await mountView(DocumentsView);
    await pick(w, new File([], 'vazio.pdf', { type: 'application/pdf' }));
    await w.find('[data-testid="document-upload"]').trigger('click');
    await flushPromises();
    expect(docs.uploadDocument).not.toHaveBeenCalled();
    expect(w.text()).toMatch(/vazio/i);
  });

  it.each([
    [413, 'PAYLOAD_TOO_LARGE', /grande/i],
    [415, 'UNSUPPORTED_MEDIA_TYPE', /formato/i]
  ])('erro %i mostra mensagem específica', async (status, code, rx) => {
    docs.listDocuments.mockResolvedValue({ items: [], total: 0 } as any);
    docs.uploadDocument.mockRejectedValue(httpError(status as number, { detail: 'x', code }));
    const w = await mountView(DocumentsView);
    await pick(w, new File(['abc'], 'cv.pdf', { type: 'application/pdf' }));
    await w.find('[data-testid="document-upload"]').trigger('click');
    await flushPromises();
    expect(w.find('[data-testid="document-error"]').text()).toMatch(rx);
  });

  it('excluir exige confirmação', async () => {
    docs.listDocuments.mockResolvedValue({ items: [apiDocument()], total: 1 } as any);
    docs.deleteDocument.mockResolvedValue(undefined as any);
    const w = await mountView(DocumentsView);
    await w.find('[data-testid="delete-document"]').trigger('click');
    await flushPromises();
    expect(docs.deleteDocument).not.toHaveBeenCalled();
    (body().querySelector('[data-testid="confirm-ok"]') as HTMLElement).click();
    await flushPromises();
    expect(docs.deleteDocument).toHaveBeenCalledWith(5);
  });

  it('baixar aponta para a URL de download da API', async () => {
    docs.listDocuments.mockResolvedValue({ items: [apiDocument()], total: 1 } as any);
    docs.downloadUrl.mockReturnValue('http://api.test/api/documents/5/download');
    const w = await mountView(DocumentsView);
    expect(w.find('[data-testid="download-document"]').attributes('href')).toBe('http://api.test/api/documents/5/download');
  });

  it('API offline mostra alerta com retry', async () => {
    docs.listDocuments.mockRejectedValue(networkError());
    const w = await mountView(DocumentsView);
    expect(w.find('[role="alert"]').exists()).toBe(true);
  });
});

describe('SettingView conectada (CF-10)', () => {
  it('lista as configurações e salva por chave', async () => {
    settings.listSettings.mockResolvedValue({ densidade: 'compacta' } as any);
    settings.saveSetting.mockResolvedValue({ densidade: 'confortavel' } as any);
    const w = await mountView(SettingView);
    expect(w.findAll('[data-testid="setting-row"]')).toHaveLength(1);
    await w.find('[data-testid="setting-value-densidade"] input').setValue('confortavel');
    await w.find('[data-testid="setting-save-densidade"]').trigger('click');
    await flushPromises();
    expect(settings.saveSetting).toHaveBeenCalledWith('densidade', 'confortavel');
  });

  it('mostra só as preferências, sem o painel de empresas monitoradas (FE-01)', async () => {
    settings.listSettings.mockResolvedValue({ densidade: 'compacta' } as any);
    const w = await mountView(SettingView);
    expect(w.text()).toContain('Preferências salvas');
    expect(w.text()).not.toContain('Empresas monitoradas');
    expect(w.find('[data-testid="company-sources-panel"]').exists()).toBe(false);
  });

  it('API offline mostra alerta com retry', async () => {
    settings.listSettings.mockRejectedValue(networkError());
    const w = await mountView(SettingView);
    expect(w.find('[role="alert"]').exists()).toBe(true);
  });
});

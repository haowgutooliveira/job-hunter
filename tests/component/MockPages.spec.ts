import { describe, it, expect } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import GmailView from '@/views/gmail/GmailView.vue';
import FollowupsView from '@/views/followups/FollowupsView.vue';
import ProfileView from '@/views/profile/ProfileView.vue';
import DocumentsView from '@/views/documents/DocumentsView.vue';
import SettingView from '@/views/setting/SettingView.vue';
import { mockGmailMessages, mockDocuments, mockFollowups } from '@/data/mock';

const render = async (c: any) => {
  const w = mount(c, { global: { plugins: [createVuetify()] } });
  await flushPromises();
  return w;
};

describe('páginas mock da Fase 1', () => {
  it.each([
    ['Gmail', GmailView],
    ['Follow-ups', FollowupsView],
    ['Perfil profissional', ProfileView],
    ['Documentos', DocumentsView],
    ['Configurações', SettingView]
  ])('%s renderiza com um único h1', async (title, c) => {
    const w = await render(c);
    expect(w.findAll('h1')).toHaveLength(1);
    expect(w.find('h1').text()).toBe(title);
  });

  it('Gmail é somente leitura: lista mensagens e não tem ação de envio', async () => {
    const w = await render(GmailView);
    expect(w.findAll('[data-testid="gmail-row"]')).toHaveLength(mockGmailMessages.length);
    expect(w.text()).toContain('Somente leitura');
    expect(w.findAll('button')).toHaveLength(0);
    expect(w.text()).not.toMatch(/enviar|responder|escrever/i);
  });

  it('Follow-ups separa pendentes de concluídos', async () => {
    const w = await render(FollowupsView);
    expect(w.findAll('[data-testid="followup-pending"]')).toHaveLength(mockFollowups.filter((f) => !f.done).length);
    expect(w.findAll('[data-testid="followup-done"]')).toHaveLength(mockFollowups.filter((f) => f.done).length);
  });

  it('Documentos lista os mocks', async () => {
    const w = await render(DocumentsView);
    expect(w.findAll('[data-testid="document-row"]')).toHaveLength(mockDocuments.length);
  });
});

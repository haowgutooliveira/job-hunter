import { describe, it, expect, vi } from 'vitest';
import { createPinia } from 'pinia';

vi.mock('@/api/profile', () => ({ getProfile: vi.fn().mockResolvedValue(null), saveProfile: vi.fn() }));
vi.mock('@/api/documents', () => ({ listDocuments: vi.fn().mockResolvedValue({ items: [], total: 0 }), downloadUrl: vi.fn() }));
vi.mock('@/api/settings', () => ({ listSettings: vi.fn().mockResolvedValue({}), saveSetting: vi.fn() }));

import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import GmailView from '@/views/gmail/GmailView.vue';
import FollowupsView from '@/views/followups/FollowupsView.vue';
import ProfileView from '@/views/profile/ProfileView.vue';
import DocumentsView from '@/views/documents/DocumentsView.vue';
import SettingView from '@/views/setting/SettingView.vue';
import { mockGmailMessages, mockFollowups } from '@/data/mock';

const render = async (c: any) => {
  const w = mount(c, { global: { plugins: [createVuetify(), createPinia()] } });
  await flushPromises();
  return w;
};

describe('páginas da Fase 1 (Gmail/Follow-ups mock; demais via API mockada)', () => {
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
});

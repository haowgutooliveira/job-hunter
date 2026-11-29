import { describe, it, expect } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import { createPinia } from 'pinia';
import ApplicationsView from '@/views/applications/ApplicationsView.vue';
import ShortlistView from '@/views/shortlist/ShortlistView.vue';
import { APPLICATION_STATUSES } from '@/config/status';
import { mockJobs } from '@/data/mock';

const mountView = async (c: any) => {
  const w = mount(c, { global: { plugins: [createVuetify(), createPinia()] } });
  await flushPromises();
  return w;
};

describe('Applications', () => {
  it('kanban tem 11 colunas na ordem do CLAUDE.md', async () => {
    const w = await mountView(ApplicationsView);
    const cols = w.findAll('[data-testid="kanban-column"]');
    expect(cols).toHaveLength(11);
    cols.forEach((c, i) => expect(c.find('h2').text()).toContain(APPLICATION_STATUSES[i].label));
  });

  it('toggle alterna entre kanban e tabela', async () => {
    const w = await mountView(ApplicationsView);
    expect(w.find('[data-testid="kanban"]').exists()).toBe(true);
    await w.find('[data-testid="view-table"]').trigger('click');
    expect(w.find('[data-testid="kanban"]').exists()).toBe(false);
    expect(w.findAll('[data-testid="applications-table"] tbody tr')).toHaveLength(mockJobs.length);
    await w.find('[data-testid="view-kanban"]').trigger('click');
    expect(w.find('[data-testid="kanban"]').exists()).toBe(true);
  });

  it('tem um único h1', async () => {
    const w = await mountView(ApplicationsView);
    expect(w.findAll('h1')).toHaveLength(1);
  });
});

describe('Shortlist', () => {
  it('lista só vagas SHORTLISTED com pontuação', async () => {
    const w = await mountView(ShortlistView);
    const expected = mockJobs.filter((j) => j.status === 'SHORTLISTED').length;
    expect(w.findAll('[data-testid="shortlist-row"]')).toHaveLength(expected);
  });
});

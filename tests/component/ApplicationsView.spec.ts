import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('@/api/jobs');
vi.mock('@/api/applications');

import * as jobsApi from '@/api/jobs';
import * as appsApi from '@/api/applications';
import ApplicationsView from '@/views/applications/ApplicationsView.vue';
import ShortlistView from '@/views/shortlist/ShortlistView.vue';
import DashboardView from '@/views/dashboard/IndexView.vue';
import { APPLICATION_STATUSES } from '@/config/status';
import { apiJob, apiApplication } from '../helpers/fixtures';

const mountView = async (c: any) => {
  const pinia = createPinia();
  setActivePinia(pinia);
  const w = mount(c, { global: { plugins: [createVuetify(), pinia] } });
  await flushPromises();
  return w;
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(jobsApi.listJobs).mockResolvedValue({ items: [apiJob(), apiJob({ id: 2, title: 'Growth Lead' })], total: 2 } as any);
  vi.mocked(appsApi.listApplications).mockResolvedValue({
    items: [apiApplication({ id: 10, job_id: 1, status: 'SHORTLISTED' }), apiApplication({ id: 11, job_id: 2 })],
    total: 2
  } as any);
});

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
    expect(w.findAll('[data-testid="applications-table"] tbody tr')).toHaveLength(2);
    await w.find('[data-testid="view-kanban"]').trigger('click');
    expect(w.find('[data-testid="kanban"]').exists()).toBe(true);
  });

  it('botão de mover tem nome acessível', async () => {
    const w = await mountView(ApplicationsView);
    expect(w.find('[data-testid="move-button"]').attributes('aria-label')).toMatch(/^Mover .+ para outro status$/);
  });

  it('tem um único h1', async () => {
    const w = await mountView(ApplicationsView);
    expect(w.findAll('h1')).toHaveLength(1);
  });
});

describe('Shortlist', () => {
  it('lista só candidaturas SHORTLISTED, sem pontuação (Fase 5)', async () => {
    const w = await mountView(ShortlistView);
    const rows = w.findAll('[data-testid="shortlist-row"]');
    expect(rows).toHaveLength(1);
    expect(rows[0].text()).toContain('Analista de Parcerias');
    expect(rows[0].text()).toContain('Não avaliado');
  });
});

describe('Dashboard', () => {
  it('tem um único h1 e não oferece ação externa', async () => {
    const w = await mountView(DashboardView);
    expect(w.findAll('h1')).toHaveLength(1);
    expect(w.text()).not.toMatch(/enviar candidatura|enviar e-mail/i);
  });
});

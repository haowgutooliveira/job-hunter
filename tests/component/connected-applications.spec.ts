import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('@/api/jobs');
vi.mock('@/api/applications');

import * as jobsApi from '@/api/jobs';
import * as appsApi from '@/api/applications';
import ApplicationsView from '@/views/applications/ApplicationsView.vue';
import DashboardView from '@/views/dashboard/IndexView.vue';
import { useSnackbarStore } from '@/store/snackbarStore';
import { apiJob, apiApplication, httpError, networkError } from '../helpers/fixtures';

const jobs = vi.mocked(jobsApi);
const apps = vi.mocked(appsApi);
const body = () => document.body;
let pinia: ReturnType<typeof createPinia>;

const mountView = async (c: any = ApplicationsView) => {
  const w = mount(c, { global: { plugins: [createVuetify(), pinia] }, attachTo: document.body });
  await flushPromises();
  return w;
};
const colCount = (w: any, code: string) => Number(w.find(`#col-${code}`).find('.v-chip').text());
async function move(w: any, from: string, to: string) {
  const col = w.findAll('[data-testid="kanban-column"]').find((c: any) => c.attributes('aria-labelledby') === `col-${from}`);
  await col.find('[data-testid="move-button"]').trigger('click');
  await flushPromises();
  (body().querySelector(`[data-testid="move-${to}"]`) as HTMLElement).click();
  await flushPromises();
}

beforeEach(() => {
  vi.resetAllMocks();
  document.body.innerHTML = '';
  pinia = createPinia();
  setActivePinia(pinia);
  jobs.listJobs.mockResolvedValue({ items: [apiJob(), apiJob({ id: 2, title: 'Growth Lead' })], total: 2 } as any);
  apps.listApplications.mockResolvedValue({
    items: [apiApplication({ id: 10, job_id: 1 }), apiApplication({ id: 11, job_id: 2, status: 'APPLIED' })],
    total: 2
  } as any);
});

describe('ApplicationsView conectada (CF-06)', () => {
  it('renderiza 11 colunas com as candidaturas reais e o título da vaga', async () => {
    const w = await mountView();
    expect(w.findAll('[data-testid="kanban-column"]')).toHaveLength(11);
    expect(colCount(w, 'DISCOVERED')).toBe(1);
    expect(colCount(w, 'APPLIED')).toBe(1);
    expect(w.text()).toContain('Growth Lead');
  });

  it('mover chama POST /status e avisa com Desfazer', async () => {
    apps.changeStatus.mockResolvedValue(apiApplication({ status: 'PREPARING' }) as any);
    const w = await mountView();
    await move(w, 'DISCOVERED', 'PREPARING');
    expect(apps.changeStatus).toHaveBeenCalledWith(10, { status: 'PREPARING' });
    expect(colCount(w, 'PREPARING')).toBe(1);
    expect(useSnackbarStore().action?.label).toBe('Desfazer');
  });

  it('Desfazer envia novo POST com o status anterior', async () => {
    apps.changeStatus.mockResolvedValue(apiApplication() as any);
    const w = await mountView();
    await move(w, 'DISCOVERED', 'PREPARING');
    useSnackbarStore().runAction();
    await flushPromises();
    expect(apps.changeStatus).toHaveBeenLastCalledWith(10, { status: 'DISCOVERED' });
    expect(colCount(w, 'DISCOVERED')).toBe(1);
  });

  it('REJECTED exige confirmação antes de chamar a API', async () => {
    apps.changeStatus.mockResolvedValue(apiApplication({ status: 'REJECTED' }) as any);
    const w = await mountView();
    await move(w, 'DISCOVERED', 'REJECTED');
    expect(apps.changeStatus).not.toHaveBeenCalled();
    (body().querySelector('[data-testid="confirm-ok"]') as HTMLElement).click();
    await flushPromises();
    expect(apps.changeStatus).toHaveBeenCalledWith(10, { status: 'REJECTED' });
  });

  it('falha ao mover faz rollback do card e mostra snackbar de erro (CI-02)', async () => {
    apps.changeStatus.mockRejectedValue(networkError());
    const w = await mountView();
    await move(w, 'DISCOVERED', 'PREPARING');
    expect(colCount(w, 'DISCOVERED')).toBe(1);
    expect(colCount(w, 'PREPARING')).toBe(0);
    expect(useSnackbarStore().color).toBe('error');
  });

  it('histórico abre em painel lateral, na ordem da API', async () => {
    apps.getHistory.mockResolvedValue([
      { id: 1, from_status: null, to_status: 'DISCOVERED', note: null, changed_at: '2026-01-01T10:00:00' },
      { id: 2, from_status: 'DISCOVERED', to_status: 'PREPARING', note: 'preparando', changed_at: '2026-01-02T10:00:00' }
    ] as any);
    const w = await mountView();
    await w.find('[data-testid="history-button"]').trigger('click');
    await flushPromises();
    expect(apps.getHistory).toHaveBeenCalledWith(10);
    const entries = Array.from(body().querySelectorAll('[data-testid="history-entry"]'));
    expect(entries).toHaveLength(2);
    expect(entries[1].textContent).toContain('preparando');
  });

  it('excluir candidatura exige confirmação', async () => {
    apps.deleteApplication.mockResolvedValue(undefined as any);
    const w = await mountView();
    await w.find('[data-testid="delete-application"]').trigger('click');
    await flushPromises();
    expect(apps.deleteApplication).not.toHaveBeenCalled();
    (body().querySelector('[data-testid="confirm-ok"]') as HTMLElement).click();
    await flushPromises();
    expect(apps.deleteApplication).toHaveBeenCalledWith(10);
  });

  it('sem candidaturas mostra estado vazio', async () => {
    apps.listApplications.mockResolvedValue({ items: [], total: 0 } as any);
    const w = await mountView();
    expect(w.text()).toContain('Nenhuma candidatura');
  });

  it('API offline mostra alerta com "Tentar novamente" (CI-06)', async () => {
    apps.listApplications.mockRejectedValueOnce(networkError());
    const w = await mountView();
    expect(w.find('[role="alert"]').exists()).toBe(true);
    await w.findAll('button').find((b) => b.text().includes('Tentar novamente'))!.trigger('click');
    await flushPromises();
    expect(apps.listApplications).toHaveBeenCalledTimes(2);
  });
});

describe('Candidatura duplicada (CI-03)', () => {
  it('409 vira mensagem amigável via store', async () => {
    apps.createApplication.mockRejectedValue(httpError(409, { detail: 'dup', code: 'CONFLICT' }));
    const { useApplicationsStore } = await import('@/store/applicationsStore');
    await expect(useApplicationsStore().shortlist(1)).rejects.toMatchObject({ message: 'Já existe candidatura para esta vaga.' });
  });
});

describe('Dashboard conectado (CF-11)', () => {
  it('KPIs e pipeline vêm das candidaturas da API', async () => {
    const w = await mountView(DashboardView);
    expect(w.find('[data-testid="kpi-discovered"]').text()).toContain('1');
    const sum = w.findAll('[data-testid^="pipeline-"]').reduce((a, r) => a + Number(r.attributes('data-count')), 0);
    expect(sum).toBe(2);
  });

  it('sem candidaturas mostra estado vazio', async () => {
    apps.listApplications.mockResolvedValue({ items: [], total: 0 } as any);
    const w = await mountView(DashboardView);
    expect(w.text()).toMatch(/Nenhuma candidatura/);
  });

  it('API offline mostra alerta com retry', async () => {
    apps.listApplications.mockRejectedValue(networkError());
    const w = await mountView(DashboardView);
    expect(w.find('[role="alert"]').exists()).toBe(true);
  });
});

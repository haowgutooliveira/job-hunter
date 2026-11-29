import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('@/api/jobs');
vi.mock('@/api/applications');
vi.mock('@/api/companySources');
vi.mock('@/api/jobSearch');

import * as jobsApi from '@/api/jobs';
import * as appsApi from '@/api/applications';
import * as csApi from '@/api/companySources';
import * as searchApi from '@/api/jobSearch';
import JobsView from '@/views/jobs/JobsView.vue';
import JobFormDialog from '@/components/jobs/JobFormDialog.vue';
import { apiJob, apiApplication, apiCompanySource, searchResponse, deferred, httpError, networkError } from '../helpers/fixtures';

const jobs = vi.mocked(jobsApi);
vi.mocked(csApi);
vi.mocked(searchApi);
const apps = vi.mocked(appsApi);
const body = () => document.body;
let pinia: ReturnType<typeof createPinia>;

const mountView = async () => {
  const w = mount(JobsView, { global: { plugins: [createVuetify(), pinia] }, attachTo: document.body });
  await flushPromises();
  return w;
};

beforeEach(() => {
  vi.resetAllMocks();
  document.body.innerHTML = '';
  pinia = createPinia();
  setActivePinia(pinia);
  apps.listApplications.mockResolvedValue({ items: [], total: 0 } as any);
});

describe('JobsView conectada (CF-02)', () => {
  it('lista as vagas da API com contador "X de Y"', async () => {
    jobs.listJobs.mockResolvedValue({ items: [apiJob(), apiJob({ id: 2, title: 'Growth Lead' })], total: 2 } as any);
    const w = await mountView();
    expect(w.findAll('[data-testid="job-row"]')).toHaveLength(2);
    expect(w.find('[data-testid="job-count"]').text()).toContain('2 de 2');
    expect(w.text()).toContain('Growth Lead');
  });

  it('busca por texto chama a API com q', async () => {
    jobs.listJobs.mockResolvedValue({ items: [apiJob()], total: 1 } as any);
    const w = await mountView();
    await w.find('input[type="text"]').setValue('Acme');
    await vi.waitFor(() => expect(jobs.listJobs).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'Acme' })));
  });

  it('Buscar vagas está habilitado na Fase 4 e abre o dialog de busca', async () => {
    jobs.listJobs.mockResolvedValue({ items: [apiJob()], total: 1 } as any);
    const w = await mountView();
    const btn = w.find('[data-testid="search-jobs"]');
    expect(btn.attributes('disabled')).toBeUndefined();
    await btn.trigger('click');
    await flushPromises();
    expect(body().querySelector('[data-testid="job-search-dialog"]')).toBeTruthy();
  });

  it('fechar o dialog depois de uma busca recarrega a lista de vagas', async () => {
    jobs.listJobs.mockResolvedValue({ items: [apiJob()], total: 1 } as any);
    csApi.listCompanySources.mockResolvedValue({ items: [apiCompanySource()], total: 1 } as any);
    searchApi.runJobSearch.mockResolvedValue(searchResponse() as any);
    const w = await mountView();
    await w.find('[data-testid="search-jobs"]').trigger('click');
    await flushPromises();
    (body().querySelector('[data-testid="search-run"]') as HTMLElement).click();
    await flushPromises();
    const before = jobs.listJobs.mock.calls.length;
    (body().querySelector('[data-testid="search-close"]') as HTMLElement).click();
    await flushPromises();
    expect(jobs.listJobs.mock.calls.length).toBeGreaterThan(before);
  });

  it('lista vazia mostra estado vazio', async () => {
    jobs.listJobs.mockResolvedValue({ items: [], total: 0 } as any);
    const w = await mountView();
    expect(w.text()).toContain('Nenhuma vaga');
  });

  it('API offline mostra alerta e "Tentar novamente" refaz a chamada (CI-06)', async () => {
    jobs.listJobs.mockRejectedValueOnce(networkError());
    const w = await mountView();
    expect(w.find('[role="alert"]').exists()).toBe(true);
    jobs.listJobs.mockResolvedValue({ items: [apiJob()], total: 1 } as any);
    await w.findAll('button').find((b) => b.text().includes('Tentar novamente'))!.trigger('click');
    await flushPromises();
    expect(jobs.listJobs).toHaveBeenCalledTimes(2);
    expect(w.findAll('[data-testid="job-row"]')).toHaveLength(1);
  });
});

describe('Adicionar à shortlist (CF-05)', () => {
  it('cria a candidatura e move para SHORTLISTED', async () => {
    jobs.listJobs.mockResolvedValue({ items: [apiJob()], total: 1 } as any);
    apps.createApplication.mockResolvedValue(apiApplication() as any);
    apps.changeStatus.mockResolvedValue(apiApplication({ status: 'SHORTLISTED' }) as any);
    const w = await mountView();
    await w.find('[data-testid="shortlist-job"]').trigger('click');
    await flushPromises();
    expect(apps.createApplication).toHaveBeenCalledWith({ job_id: 1 });
    expect(apps.changeStatus).toHaveBeenCalledWith(10, { status: 'SHORTLISTED' });
  });

  it('vaga que já tem candidatura mostra o chip de status em vez do botão', async () => {
    jobs.listJobs.mockResolvedValue({ items: [apiJob()], total: 1 } as any);
    apps.listApplications.mockResolvedValue({ items: [apiApplication({ status: 'APPLIED' })], total: 1 } as any);
    const w = await mountView();
    expect(w.find('[data-testid="shortlist-job"]').exists()).toBe(false);
    expect(w.find('[data-testid="job-status"]').text()).toContain('Enviada');
  });

  it('duplo clique dispara só uma criação (CI-03)', async () => {
    jobs.listJobs.mockResolvedValue({ items: [apiJob()], total: 1 } as any);
    const d = deferred<any>();
    apps.createApplication.mockReturnValue(d.promise);
    apps.changeStatus.mockResolvedValue(apiApplication({ status: 'SHORTLISTED' }) as any);
    const w = await mountView();
    const btn = w.find('[data-testid="shortlist-job"]');
    await btn.trigger('click');
    await btn.trigger('click');
    expect(apps.createApplication).toHaveBeenCalledTimes(1);
    expect(btn.attributes('disabled')).toBeDefined();
    d.resolve(apiApplication());
    await flushPromises();
  });
});

describe('Excluir vaga (CF-07)', () => {
  it('só exclui depois de confirmar', async () => {
    jobs.listJobs.mockResolvedValue({ items: [apiJob()], total: 1 } as any);
    jobs.deleteJob.mockResolvedValue(undefined as any);
    const w = await mountView();
    await w.find('[data-testid="delete-job"]').trigger('click');
    await flushPromises();
    expect(jobs.deleteJob).not.toHaveBeenCalled();
    expect(body().querySelector('[data-testid="confirm-dialog"]')).toBeTruthy();
    (body().querySelector('[data-testid="confirm-ok"]') as HTMLElement).click();
    await flushPromises();
    expect(jobs.deleteJob).toHaveBeenCalledWith(1);
  });

  it('409 (vaga com candidatura) mantém o item e avisa', async () => {
    jobs.listJobs.mockResolvedValue({ items: [apiJob()], total: 1 } as any);
    jobs.deleteJob.mockRejectedValue(httpError(409, { detail: 'has application', code: 'CONFLICT' }));
    const { useSnackbarStore } = await import('@/store/snackbarStore');
    const w = await mountView();
    await w.find('[data-testid="delete-job"]').trigger('click');
    await flushPromises();
    (body().querySelector('[data-testid="confirm-ok"]') as HTMLElement).click();
    await flushPromises();
    expect(useSnackbarStore().showSnackbar).toBe(true);
    expect(w.findAll('[data-testid="job-row"]')).toHaveLength(1);
  });
});

describe('JobFormDialog (CF-03, CI-01)', () => {
  const mountForm = async () => {
    const w = mount(JobFormDialog, { props: { modelValue: true }, global: { plugins: [createVuetify(), pinia] }, attachTo: document.body });
    await flushPromises();
    return w;
  };
  const input = (id: string) => body().querySelector(`[data-testid="${id}"] input`) as HTMLInputElement;
  const fill = async (title = 'Analista', company = 'Acme', url = 'https://acme.example/1') => {
    for (const [id, v] of [['job-title', title], ['job-company', company], ['job-url', url]] as const) {
      input(id).value = v;
      input(id).dispatchEvent(new Event('input'));
    }
    await flushPromises();
  };
  const submit = async () => {
    (body().querySelector('[data-testid="job-submit"]') as HTMLElement).click();
    await flushPromises();
  };

  it('envia POST com o payload manual, emite saved e fecha', async () => {
    jobs.createJob.mockResolvedValue(apiJob() as any);
    jobs.listJobs.mockResolvedValue({ items: [], total: 0 } as any);
    const w = await mountForm();
    await fill();
    await submit();
    expect(jobs.createJob).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Analista', company: 'Acme', url: 'https://acme.example/1', source: 'MANUAL' })
    );
    expect(w.emitted('saved')).toBeTruthy();
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual([false]);
  });

  it('409 mostra "vaga duplicada" e mantém o formulário aberto', async () => {
    jobs.createJob.mockRejectedValue(httpError(409, { detail: 'dup', code: 'CONFLICT' }));
    const w = await mountForm();
    await fill();
    await submit();
    expect(body().querySelector('[data-testid="job-form-error"]')?.textContent).toMatch(/duplicada/i);
    expect(w.emitted('saved')).toBeFalsy();
  });

  it('422 mostra o erro no campo correspondente', async () => {
    jobs.createJob.mockRejectedValue(
      httpError(422, { detail: [{ loc: ['body', 'url'], msg: 'invalid url' }], code: 'VALIDATION_ERROR' })
    );
    await mountForm();
    await fill();
    await submit();
    expect(body().querySelector('[data-testid="job-url"]')?.textContent).toContain('invalid url');
  });

  it('botão fica desabilitado durante o envio (evita duplo POST)', async () => {
    const d = deferred<any>();
    jobs.createJob.mockReturnValue(d.promise);
    await mountForm();
    await fill();
    await submit();
    await submit();
    expect(jobs.createJob).toHaveBeenCalledTimes(1);
    expect((body().querySelector('[data-testid="job-submit"]') as HTMLButtonElement).disabled).toBe(true);
    d.reject(networkError());
    await flushPromises();
  });
});

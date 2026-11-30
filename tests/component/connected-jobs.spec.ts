import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('@/api/jobs');
vi.mock('@/api/applications');

import * as jobsApi from '@/api/jobs';
import * as appsApi from '@/api/applications';
import JobsView from '@/views/jobs/JobsView.vue';
import JobFormDialog from '@/components/jobs/JobFormDialog.vue';
import { apiJob, apiApplication, deferred, httpError, networkError, parsedJob } from '../helpers/fixtures';

const jobs = vi.mocked(jobsApi);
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

  it('não oferece mais a busca por conectores da Fase 4 (FE-01)', async () => {
    jobs.listJobs.mockResolvedValue({ items: [apiJob()], total: 1 } as any);
    const w = await mountView();
    expect(w.find('[data-testid="search-jobs"]').exists()).toBe(false);
    expect(w.text()).not.toContain('Buscar vagas');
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

describe('JobFormDialog — pré-preenchimento e duplicatas (FE-05)', () => {
  const mountPrefilled = async (initial: any) => {
    const w = mount(JobFormDialog, { props: { modelValue: true, initial }, global: { plugins: [createVuetify(), pinia] }, attachTo: document.body });
    await flushPromises();
    return w;
  };
  const input = (id: string) => body().querySelector(`[data-testid="${id}"] input`) as HTMLInputElement;
  const $ = (id: string) => body().querySelector(`[data-testid="${id}"]`) as HTMLElement;
  const click = async (id: string) => {
    $(id).click();
    await flushPromises();
  };
  const gupy = (over: Record<string, any> = {}) =>
    parsedJob({
      source: 'GUPY',
      external_id: '123',
      url: 'https://acme.gupy.io/jobs/123',
      salary_min: 8000,
      salary_max: 12000,
      salary_currency: 'BRL',
      missing: [],
      ...over
    });

  it('initial preenche os campos do formulário', async () => {
    await mountPrefilled(gupy());
    expect(input('job-title').value).toBe('Gerente de Produto');
    expect(input('job-company').value).toBe('Acme Tecnologia');
    expect(input('job-url').value).toBe('https://acme.gupy.io/jobs/123');
    expect(input('job-location').value).toBe('São Paulo, SP');
  });

  it('destaca só os campos que faltaram', async () => {
    await mountPrefilled(gupy({ title: null, company: null, missing: ['title', 'company'] }));
    expect($('job-title').textContent).toContain('Não encontrado');
    expect($('job-company').textContent).toContain('Não encontrado');
    expect($('job-url').textContent).not.toContain('Não encontrado');
  });

  it('salvar envia fonte, ID externo e faixa salarial vindos do parse', async () => {
    jobs.createJob.mockResolvedValue(apiJob() as any);
    jobs.listJobs.mockResolvedValue({ items: [], total: 0 } as any);
    const w = await mountPrefilled(gupy());
    await click('job-submit');
    expect(jobs.createJob).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Gerente de Produto',
        company: 'Acme Tecnologia',
        url: 'https://acme.gupy.io/jobs/123',
        source: 'GUPY',
        external_id: '123',
        work_model: 'HYBRID',
        salary_min: 8000,
        salary_max: 12000,
        salary_currency: 'BRL'
      })
    );
    expect(w.emitted('saved')).toHaveLength(1);
  });

  it('lista vagas parecidas e troca o botão para "Salvar mesmo assim"', async () => {
    const similar = apiJob({ id: 7, title: 'gerente de produto', company: 'ACME tecnologia' });
    await mountPrefilled(gupy({ duplicates: { exact: null, similar: [similar] } }));
    expect($('job-similar').textContent).toContain('gerente de produto');
    expect($('job-similar').textContent).toContain('ACME tecnologia');
    expect($('job-submit').textContent).toContain('Salvar mesmo assim');
  });

  it('"Salvar mesmo assim" cria a vaga', async () => {
    jobs.createJob.mockResolvedValue(apiJob() as any);
    jobs.listJobs.mockResolvedValue({ items: [], total: 0 } as any);
    await mountPrefilled(gupy({ duplicates: { exact: null, similar: [apiJob({ id: 7 })] } }));
    await click('job-submit');
    expect(jobs.createJob).toHaveBeenCalledTimes(1);
  });

  it('"Cancelar" não cria e fecha o formulário', async () => {
    const w = await mountPrefilled(gupy({ duplicates: { exact: null, similar: [apiJob({ id: 7 })] } }));
    await click('job-cancel');
    expect(jobs.createJob).not.toHaveBeenCalled();
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual([false]);
  });

  it('duplicata exata bloqueia o salvamento com mensagem e link para a vaga existente', async () => {
    await mountPrefilled(gupy({ duplicates: { exact: apiJob({ id: 9, title: 'Gerente de Produto' }), similar: [] } }));
    expect($('job-exact').textContent).toMatch(/já cadastrada/i);
    expect(($('job-submit') as HTMLButtonElement).disabled).toBe(true);
    await click('job-submit');
    expect(jobs.createJob).not.toHaveBeenCalled();
  });

  it('409 do servidor mostra mensagem de vaga duplicada e não fecha', async () => {
    jobs.createJob.mockRejectedValue(httpError(409, { detail: 'dup', code: 'CONFLICT' }));
    const w = await mountPrefilled(gupy());
    await click('job-submit');
    expect($('job-form-error').textContent).toMatch(/duplicada/i);
    expect(w.emitted('saved')).toBeUndefined();
  });

  it('sem initial o formulário manual continua igual (botão Adicionar, fonte MANUAL)', async () => {
    const w = mount(JobFormDialog, { props: { modelValue: true }, global: { plugins: [createVuetify(), pinia] }, attachTo: document.body });
    await flushPromises();
    expect($('job-submit').textContent).toContain('Adicionar');
    expect($('job-similar')).toBeFalsy();
    expect(w.emitted('saved')).toBeUndefined();
  });
});

describe('JobsView — Importar vaga (FE-06)', () => {
  const $ = (id: string) => body().querySelector(`[data-testid="${id}"]`) as HTMLElement;
  const setValue = async (el: HTMLInputElement, value: string) => {
    el.value = value;
    el.dispatchEvent(new Event('input'));
    await flushPromises();
  };
  const click = async (el: Element) => {
    (el as HTMLElement).click();
    await flushPromises();
  };

  it('o botão "Importar vaga" substitui "Buscar vagas" e abre o dialog de importação', async () => {
    jobs.listJobs.mockResolvedValue({ items: [apiJob()], total: 1 } as any);
    const w = await mountView();
    expect(w.find('[data-testid="import-job"]').text()).toContain('Importar vaga');
    expect(w.text()).not.toContain('Buscar vagas');
    await w.find('[data-testid="import-job"]').trigger('click');
    await flushPromises();
    expect($('job-import-dialog')).toBeTruthy();
  });

  it('colar texto → extrair → abre o formulário pré-preenchido → salvar cria e recarrega a lista', async () => {
    jobs.listJobs.mockResolvedValue({ items: [], total: 0 } as any);
    jobs.parseJobText.mockResolvedValue(parsedJob({ url: 'https://x.example/v/1', missing: [] }) as any);
    jobs.createJob.mockResolvedValue(apiJob() as any);
    const w = await mountView();
    await w.find('[data-testid="import-job"]').trigger('click');
    await flushPromises();
    await setValue($('import-text').querySelector('textarea')!, 'Cargo: Gerente de Produto');
    await click($('import-extract'));
    expect(($('job-title').querySelector('input') as HTMLInputElement).value).toBe('Gerente de Produto');
    const before = jobs.listJobs.mock.calls.length;
    await click($('job-submit'));
    expect(jobs.createJob).toHaveBeenCalledWith(expect.objectContaining({ title: 'Gerente de Produto', url: 'https://x.example/v/1' }));
    expect(jobs.listJobs.mock.calls.length).toBeGreaterThan(before);
  });

  it('cancelar o formulário importado não cria nada', async () => {
    jobs.listJobs.mockResolvedValue({ items: [], total: 0 } as any);
    jobs.parseJobText.mockResolvedValue(parsedJob() as any);
    const w = await mountView();
    await w.find('[data-testid="import-job"]').trigger('click');
    await flushPromises();
    await setValue($('import-text').querySelector('textarea')!, 'Cargo: X');
    await click($('import-extract'));
    await click($('job-cancel'));
    expect(jobs.createJob).not.toHaveBeenCalled();
  });

  it('"Adicionar vaga manualmente" depois de uma importação abre o formulário em branco', async () => {
    jobs.listJobs.mockResolvedValue({ items: [], total: 0 } as any);
    jobs.parseJobText.mockResolvedValue(parsedJob() as any);
    const w = await mountView();
    await w.find('[data-testid="import-job"]').trigger('click');
    await flushPromises();
    await setValue($('import-text').querySelector('textarea')!, 'Cargo: X');
    await click($('import-extract'));
    await click($('job-cancel'));
    await w.find('[data-testid="add-job"]').trigger('click');
    await flushPromises();
    expect(($('job-title').querySelector('input') as HTMLInputElement).value).toBe('');
    expect($('job-submit').textContent).toContain('Adicionar');
  });

  it('estado vazio orienta a importar a vaga', async () => {
    jobs.listJobs.mockResolvedValue({ items: [], total: 0 } as any);
    const w = await mountView();
    expect(w.text()).toMatch(/Importe uma vaga/);
  });
});

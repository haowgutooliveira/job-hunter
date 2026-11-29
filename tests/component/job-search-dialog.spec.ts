import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('@/api/companySources');
vi.mock('@/api/jobSearch');

import * as csApi from '@/api/companySources';
import * as searchApi from '@/api/jobSearch';
import JobSearchDialog from '@/components/jobs/JobSearchDialog.vue';
import { apiCompanySource, apiJob, companyResult, deferred, httpError, networkError, searchResponse } from '../helpers/fixtures';

const cs = vi.mocked(csApi);
const search = vi.mocked(searchApi);
const body = () => document.body;
const $ = (id: string) => body().querySelector(`[data-testid="${id}"]`) as HTMLElement;
const input = (id: string) => body().querySelector(`[data-testid="${id}"] input`) as HTMLInputElement;
let pinia: ReturnType<typeof createPinia>;

const companies = [apiCompanySource(), apiCompanySource({ id: 2, name: 'Globex', source: 'LEVER', board_token: 'globex' }), apiCompanySource({ id: 3, name: 'Off', board_token: 'off', active: false })];

const mountDialog = async () => {
  const w = mount(JobSearchDialog, { props: { modelValue: true }, global: { plugins: [createVuetify(), pinia] }, attachTo: document.body });
  await flushPromises();
  return w;
};

beforeEach(() => {
  vi.resetAllMocks();
  document.body.innerHTML = '';
  pinia = createPinia();
  setActivePinia(pinia);
  cs.listCompanySources.mockResolvedValue({ items: companies, total: 3 } as any);
});

describe('JobSearchDialog — busca (FE-03)', () => {
  it('sem empresas ativas mostra estado vazio com link para Configurações e sem botão Buscar', async () => {
    cs.listCompanySources.mockResolvedValue({ items: [], total: 0 } as any);
    await mountDialog();
    expect(body().textContent).toContain('Nenhuma empresa monitorada');
    expect($('go-settings')).toBeTruthy();
    expect($('search-run')).toBeFalsy();
  });

  it('lista só empresas ativas, todas marcadas por padrão', async () => {
    await mountDialog();
    expect($('search-company-1')).toBeTruthy();
    expect($('search-company-2')).toBeTruthy();
    expect($('search-company-3')).toBeFalsy();
    expect((input('search-company-1') as HTMLInputElement).checked).toBe(true);
  });

  it('envia payload com filtros e empresas selecionadas', async () => {
    search.runJobSearch.mockResolvedValue(searchResponse() as any);
    await mountDialog();
    input('search-keywords').value = 'product manager, growth';
    input('search-keywords').dispatchEvent(new Event('input'));
    input('search-location').value = 'brasil';
    input('search-location').dispatchEvent(new Event('input'));
    input('search-company-2').click();
    await flushPromises();
    $('search-run').click();
    await flushPromises();
    expect(search.runJobSearch).toHaveBeenCalledWith({ company_source_ids: [1], keywords: ['product manager', 'growth'], location: 'brasil' });
  });

  it('durante a busca mostra "Buscando em N empresas…" e bloqueia duplo envio', async () => {
    const d = deferred<any>();
    search.runJobSearch.mockReturnValue(d.promise);
    await mountDialog();
    $('search-run').click();
    await flushPromises();
    $('search-run').click();
    expect(search.runJobSearch).toHaveBeenCalledTimes(1);
    expect($('search-running').textContent).toContain('Buscando em 2 empresas');
    expect(($('search-run') as HTMLButtonElement).disabled).toBe(true);
    d.resolve(searchResponse());
    await flushPromises();
    expect($('search-running')).toBeFalsy();
  });

  it('409 SEARCH_IN_PROGRESS mostra mensagem amigável em alerta', async () => {
    search.runJobSearch.mockRejectedValue(httpError(409, { detail: 'x', code: 'SEARCH_IN_PROGRESS' }));
    await mountDialog();
    $('search-run').click();
    await flushPromises();
    expect($('search-error').textContent).toMatch(/busca em andamento/i);
  });
});

describe('JobSearchDialog — resumo e retry (FE-04)', () => {
  const failing = () =>
    searchResponse([
      companyResult(),
      companyResult({ company_source_id: 2, name: 'Globex', status: 'error', new: 0, updated: 0, error: 'Tempo esgotado', error_kind: 'TIMEOUT' })
    ]);

  it('mostra resumo por empresa com novas/atualizadas/ignoradas/erro', async () => {
    search.runJobSearch.mockResolvedValue(failing() as any);
    await mountDialog();
    $('search-run').click();
    await flushPromises();
    const rows = body().querySelectorAll('[data-testid="summary-row"]');
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain('2 novas');
    expect(rows[0].textContent).toContain('1 atualizada');
    expect(rows[1].textContent).toContain('Tempo esgotado');
    expect($('retry-company-2')).toBeTruthy();
    expect($('retry-company-1')).toBeFalsy();
  });

  it('"Tentar de novo" reenvia só aquela empresa, com os mesmos filtros, e atualiza o resumo', async () => {
    search.runJobSearch.mockResolvedValueOnce(failing() as any);
    await mountDialog();
    input('search-keywords').value = 'pm';
    input('search-keywords').dispatchEvent(new Event('input'));
    $('search-run').click();
    await flushPromises();
    search.runJobSearch.mockResolvedValueOnce(searchResponse([companyResult({ company_source_id: 2, name: 'Globex', new: 4, updated: 0 })]) as any);
    $('retry-company-2').click();
    await flushPromises();
    expect(search.runJobSearch).toHaveBeenLastCalledWith({ company_source_ids: [2], keywords: ['pm'] });
    expect(body().querySelectorAll('[data-testid="retry-company-2"]')).toHaveLength(0);
    expect($('summary-totals').textContent).toContain('6 novas');
  });

  it('fechar depois de buscar emite "done" para recarregar a lista de vagas', async () => {
    search.runJobSearch.mockResolvedValue(searchResponse() as any);
    const w = await mountDialog();
    $('search-run').click();
    await flushPromises();
    $('search-close').click();
    await flushPromises();
    expect(w.emitted('done')).toHaveLength(1);
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual([false]);
  });

  it('fechar sem buscar não emite "done"', async () => {
    const w = await mountDialog();
    $('search-close').click();
    await flushPromises();
    expect(w.emitted('done')).toBeUndefined();
  });
});

describe('JobSearchDialog — importar por URL e erros globais (FE-05)', () => {
  const openUrlTab = async () => {
    $('tab-url').click();
    await flushPromises();
  };

  it('importa a URL, informa o título e marca para recarregar a lista', async () => {
    search.importJobUrl.mockResolvedValue(apiJob({ title: 'Growth Manager' }) as any);
    const w = await mountDialog();
    await openUrlTab();
    input('import-url-input').value = 'https://jobs.lever.co/globex/abc';
    input('import-url-input').dispatchEvent(new Event('input'));
    await flushPromises();
    $('import-url-submit').click();
    await flushPromises();
    expect(search.importJobUrl).toHaveBeenCalledWith('https://jobs.lever.co/globex/abc');
    expect($('import-success').textContent).toContain('Growth Manager');
    $('search-close').click();
    await flushPromises();
    expect(w.emitted('done')).toHaveLength(1);
  });

  it.each([
    [422, 'VALIDATION_ERROR', /Greenhouse, Lever ou Ashby/],
    [404, 'NOT_FOUND', /Vaga não encontrada/],
    [502, 'SOURCE_UNAVAILABLE', /indispon/i]
  ])('erro %s mostra mensagem em alerta', async (status, code, re) => {
    search.importJobUrl.mockRejectedValue(httpError(status as number, { detail: 'x', code }));
    await mountDialog();
    await openUrlTab();
    input('import-url-input').value = 'https://jobs.lever.co/globex/abc';
    input('import-url-input').dispatchEvent(new Event('input'));
    await flushPromises();
    $('import-url-submit').click();
    await flushPromises();
    expect($('import-error').getAttribute('role')).toBe('alert');
    expect($('import-error').textContent).toMatch(re as RegExp);
  });

  it('API offline na busca mostra alerta com "Tentar novamente" e sem fallback mock', async () => {
    search.runJobSearch.mockRejectedValueOnce(networkError());
    await mountDialog();
    $('search-run').click();
    await flushPromises();
    expect($('search-error').getAttribute('role')).toBe('alert');
    search.runJobSearch.mockResolvedValue(searchResponse() as any);
    $('search-retry').click();
    await flushPromises();
    expect(search.runJobSearch).toHaveBeenCalledTimes(2);
    expect(body().querySelectorAll('[data-testid="summary-row"]')).toHaveLength(1);
  });

  it('falha ao carregar empresas mostra alerta com "Tentar novamente"', async () => {
    cs.listCompanySources.mockRejectedValueOnce(networkError());
    await mountDialog();
    expect(body().querySelector('[role="alert"]')).toBeTruthy();
  });
});

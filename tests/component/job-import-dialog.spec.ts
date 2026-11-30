import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';

vi.mock('@/api/jobs');

import * as jobsApi from '@/api/jobs';
import JobImportDialog from '@/components/jobs/JobImportDialog.vue';
import { deferred, httpError, networkError, parsedJob } from '../helpers/fixtures';

const jobs = vi.mocked(jobsApi);
const body = () => document.body;
const $ = (id: string) => body().querySelector(`[data-testid="${id}"]`) as HTMLElement;
const field = (id: string, tag = 'textarea') => body().querySelector(`[data-testid="${id}"] ${tag}`) as HTMLInputElement;
const type = async (el: HTMLInputElement, value: string) => {
  el.value = value;
  el.dispatchEvent(new Event('input'));
  await flushPromises();
};

const mountDialog = async () => {
  const w = mount(JobImportDialog, { props: { modelValue: true }, global: { plugins: [createVuetify()] }, attachTo: document.body });
  await flushPromises();
  return w;
};

beforeEach(() => {
  vi.resetAllMocks();
  document.body.innerHTML = '';
});

describe('JobImportDialog — aba Colar texto (FE-03)', () => {
  it('Extrair fica desabilitado enquanto o texto está vazio', async () => {
    await mountDialog();
    expect(($('import-extract') as HTMLButtonElement).disabled).toBe(true);
    await type(field('import-text'), '   ');
    expect(($('import-extract') as HTMLButtonElement).disabled).toBe(true);
  });

  it('envia o texto (e a URL opcional) para o parse e emite o resultado', async () => {
    jobs.parseJobText.mockResolvedValue(parsedJob() as any);
    const w = await mountDialog();
    await type(field('import-text'), 'Cargo: Gerente de Produto');
    await type(field('import-url', 'input'), 'https://acme.gupy.io/jobs/1');
    $('import-extract').click();
    await flushPromises();
    expect(jobs.parseJobText).toHaveBeenCalledWith({ text: 'Cargo: Gerente de Produto', url: 'https://acme.gupy.io/jobs/1' });
    expect(w.emitted('parsed')![0][0]).toEqual(parsedJob());
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual([false]);
  });

  it('sem URL informada envia só o texto', async () => {
    jobs.parseJobText.mockResolvedValue(parsedJob() as any);
    await mountDialog();
    await type(field('import-text'), 'Cargo: X');
    $('import-extract').click();
    await flushPromises();
    expect(jobs.parseJobText).toHaveBeenCalledWith({ text: 'Cargo: X' });
  });

  it('durante a extração o botão fica em loading/desabilitado e duplo clique envia uma vez', async () => {
    const d = deferred<any>();
    jobs.parseJobText.mockReturnValue(d.promise);
    await mountDialog();
    await type(field('import-text'), 'Cargo: X');
    $('import-extract').click();
    await flushPromises();
    expect(($('import-extract') as HTMLButtonElement).disabled).toBe(true);
    $('import-extract').click();
    await flushPromises();
    expect(jobs.parseJobText).toHaveBeenCalledTimes(1);
    d.resolve(parsedJob());
    await flushPromises();
  });

  it('API offline mostra alerta e "Tentar novamente" refaz a chamada', async () => {
    jobs.parseJobText.mockRejectedValueOnce(networkError());
    const w = await mountDialog();
    await type(field('import-text'), 'Cargo: X');
    $('import-extract').click();
    await flushPromises();
    expect($('import-error').getAttribute('role')).toBe('alert');
    expect($('import-error').textContent).toMatch(/servidor/i);
    expect(w.emitted('parsed')).toBeUndefined();
    jobs.parseJobText.mockResolvedValue(parsedJob() as any);
    $('import-retry').click();
    await flushPromises();
    expect(jobs.parseJobText).toHaveBeenCalledTimes(2);
    expect(w.emitted('parsed')).toHaveLength(1);
  });

  it('422 mostra a mensagem do parse em pt-BR e não emite resultado', async () => {
    jobs.parseJobText.mockRejectedValue(
      httpError(422, { detail: [{ loc: ['body', 'text'], msg: 'too long' }], code: 'VALIDATION_ERROR' })
    );
    const w = await mountDialog();
    await type(field('import-text'), 'x');
    $('import-extract').click();
    await flushPromises();
    expect($('import-error').textContent).toMatch(/texto|link/i);
    expect(w.emitted('parsed')).toBeUndefined();
  });

  it('reabrir o dialog limpa texto e erro', async () => {
    jobs.parseJobText.mockRejectedValue(networkError());
    const w = await mountDialog();
    await type(field('import-text'), 'Cargo: X');
    $('import-extract').click();
    await flushPromises();
    await w.setProps({ modelValue: false });
    await w.setProps({ modelValue: true });
    await flushPromises();
    expect(field('import-text').value).toBe('');
    expect($('import-error')).toBeFalsy();
  });
});

describe('JobImportDialog — aba Por URL (FE-04)', () => {
  const openUrlTab = async () => {
    const w = await mountDialog();
    $('tab-url').click();
    await flushPromises();
    return w;
  };

  it('tem a aba Por URL e Extrair só habilita com um link preenchido', async () => {
    await openUrlTab();
    expect(($('import-extract') as HTMLButtonElement).disabled).toBe(true);
    await type(field('import-link', 'input'), 'https://acme.gupy.io/jobs/1');
    expect(($('import-extract') as HTMLButtonElement).disabled).toBe(false);
  });

  it('envia só a URL, recebe a fonte detectada e emite o resultado', async () => {
    const result = parsedJob({ title: null, company: null, location: null, work_model: 'UNKNOWN', source: 'GUPY', external_id: '1', url: 'https://acme.gupy.io/jobs/1', missing: ['title', 'company'] });
    jobs.parseJobText.mockResolvedValue(result as any);
    const w = await openUrlTab();
    await type(field('import-link', 'input'), ' https://acme.gupy.io/jobs/1?utm_source=x ');
    $('import-extract').click();
    await flushPromises();
    expect(jobs.parseJobText).toHaveBeenCalledWith({ url: 'https://acme.gupy.io/jobs/1?utm_source=x' });
    expect(w.emitted('parsed')![0][0]).toMatchObject({ source: 'GUPY', url: 'https://acme.gupy.io/jobs/1' });
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual([false]);
  });

  it('URL inválida mostra o erro no campo, sem chamar a API', async () => {
    const w = await openUrlTab();
    await type(field('import-link', 'input'), 'nao-e-url');
    $('import-extract').click();
    await flushPromises();
    expect(jobs.parseJobText).not.toHaveBeenCalled();
    expect($('import-link').textContent).toMatch(/http/);
    expect(w.emitted('parsed')).toBeUndefined();
  });

  it('422 da API sobre a URL aparece no campo em pt-BR', async () => {
    jobs.parseJobText.mockRejectedValue(
      httpError(422, { detail: [{ loc: ['body', 'url'], msg: 'URL must be http(s) with a host' }], code: 'VALIDATION_ERROR' })
    );
    await openUrlTab();
    await type(field('import-link', 'input'), 'https://acme.example/x');
    $('import-extract').click();
    await flushPromises();
    expect($('import-link').textContent).toMatch(/http/);
    expect($('import-link').textContent).not.toMatch(/must be/);
  });

  it('API offline na aba Por URL mostra alerta com Tentar novamente', async () => {
    jobs.parseJobText.mockRejectedValueOnce(networkError());
    await openUrlTab();
    await type(field('import-link', 'input'), 'https://acme.gupy.io/jobs/1');
    $('import-extract').click();
    await flushPromises();
    expect($('import-error').getAttribute('role')).toBe('alert');
    jobs.parseJobText.mockResolvedValue(parsedJob() as any);
    $('import-retry').click();
    await flushPromises();
    expect(jobs.parseJobText).toHaveBeenCalledTimes(2);
  });
});

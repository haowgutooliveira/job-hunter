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

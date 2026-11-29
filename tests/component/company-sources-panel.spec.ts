import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('@/api/companySources');

import * as api from '@/api/companySources';
import CompanySourcesPanel from '@/components/settings/CompanySourcesPanel.vue';
import { apiCompanySource, httpError, networkError } from '../helpers/fixtures';

const cs = vi.mocked(api);
const body = () => document.body;
let pinia: ReturnType<typeof createPinia>;

const mountPanel = async () => {
  const w = mount(CompanySourcesPanel, { global: { plugins: [createVuetify(), pinia] }, attachTo: document.body });
  await flushPromises();
  return w;
};
const fill = async (w: any, id: string, v: string) => w.find(`[data-testid="${id}"] input`).setValue(v);

beforeEach(() => {
  vi.resetAllMocks();
  document.body.innerHTML = '';
  pinia = createPinia();
  setActivePinia(pinia);
});

describe('CompanySourcesPanel (FE-02)', () => {
  it('lista as empresas monitoradas da API', async () => {
    cs.listCompanySources.mockResolvedValue({ items: [apiCompanySource(), apiCompanySource({ id: 2, name: 'Globex', source: 'LEVER', board_token: 'globex' })], total: 2 } as any);
    const w = await mountPanel();
    const rows = w.findAll('[data-testid="company-row"]');
    expect(rows).toHaveLength(2);
    expect(rows[1].text()).toContain('Globex');
    expect(rows[1].text()).toContain('Lever');
  });

  it('sem empresas mostra estado vazio', async () => {
    cs.listCompanySources.mockResolvedValue({ items: [], total: 0 } as any);
    const w = await mountPanel();
    expect(w.text()).toContain('Nenhuma empresa monitorada');
  });

  it('cadastra empresa (fonte padrão Greenhouse) e recarrega a lista', async () => {
    cs.listCompanySources.mockResolvedValue({ items: [], total: 0 } as any);
    cs.createCompanySource.mockResolvedValue(apiCompanySource() as any);
    const w = await mountPanel();
    await fill(w, 'company-name', 'Acme');
    await fill(w, 'company-token', 'acme');
    await w.find('[data-testid="company-add"]').trigger('click');
    await flushPromises();
    expect(cs.createCompanySource).toHaveBeenCalledWith({ name: 'Acme', source: 'GREENHOUSE', board_token: 'acme', active: true });
    expect(cs.listCompanySources).toHaveBeenCalledTimes(2);
  });

  it('escolhe a fonte pelos botões de rádio', async () => {
    cs.listCompanySources.mockResolvedValue({ items: [], total: 0 } as any);
    cs.createCompanySource.mockResolvedValue(apiCompanySource() as any);
    const w = await mountPanel();
    await fill(w, 'company-name', 'Globex');
    await fill(w, 'company-token', 'globex');
    await w.find('[data-testid="company-source"] input[value="LEVER"]').setValue(true);
    await w.find('[data-testid="company-add"]').trigger('click');
    await flushPromises();
    expect(cs.createCompanySource).toHaveBeenCalledWith(expect.objectContaining({ source: 'LEVER' }));
  });

  it('409 mostra "já está cadastrada" e 422 mostra erro no campo', async () => {
    cs.listCompanySources.mockResolvedValue({ items: [], total: 0 } as any);
    cs.createCompanySource.mockRejectedValueOnce(httpError(409, { detail: 'x', code: 'CONFLICT' }));
    const w = await mountPanel();
    await fill(w, 'company-name', 'Acme');
    await fill(w, 'company-token', 'acme');
    await w.find('[data-testid="company-add"]').trigger('click');
    await flushPromises();
    expect(w.find('[data-testid="company-form-error"]').text()).toMatch(/já está cadastrada/i);
    cs.createCompanySource.mockRejectedValueOnce(httpError(422, { detail: [{ loc: ['body', 'board_token'], msg: 'inválido', type: 'x' }], code: 'VALIDATION_ERROR' }));
    await w.find('[data-testid="company-add"]').trigger('click');
    await flushPromises();
    expect(w.find('[data-testid="company-token"]').text()).toContain('inválido');
  });

  it('ativa/desativa pelo switch e chama PATCH', async () => {
    cs.listCompanySources.mockResolvedValue({ items: [apiCompanySource()], total: 1 } as any);
    cs.updateCompanySource.mockResolvedValue(apiCompanySource({ active: false }) as any);
    const w = await mountPanel();
    await w.find('[data-testid="company-active-1"] input').setValue(false);
    await flushPromises();
    expect(cs.updateCompanySource).toHaveBeenCalledWith(1, { active: false });
  });

  it('exclui só depois de confirmar', async () => {
    cs.listCompanySources.mockResolvedValue({ items: [apiCompanySource()], total: 1 } as any);
    cs.deleteCompanySource.mockResolvedValue(undefined as any);
    const w = await mountPanel();
    await w.find('[data-testid="company-delete-1"]').trigger('click');
    await flushPromises();
    expect(cs.deleteCompanySource).not.toHaveBeenCalled();
    (body().querySelector('[data-testid="confirm-ok"]') as HTMLElement).click();
    await flushPromises();
    expect(cs.deleteCompanySource).toHaveBeenCalledWith(1);
  });

  it('API offline mostra alerta e "Tentar novamente" recarrega', async () => {
    cs.listCompanySources.mockRejectedValueOnce(networkError());
    const w = await mountPanel();
    expect(w.find('[role="alert"]').exists()).toBe(true);
    cs.listCompanySources.mockResolvedValue({ items: [apiCompanySource()], total: 1 } as any);
    await w.findAll('button').find((b) => b.text().includes('Tentar novamente'))!.trigger('click');
    await flushPromises();
    expect(w.findAll('[data-testid="company-row"]')).toHaveLength(1);
  });
});

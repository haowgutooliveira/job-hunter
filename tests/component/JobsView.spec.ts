import { describe, it, expect } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import JobsView from '@/views/jobs/JobsView.vue';
import { mockJobs } from '@/data/mock';

const mountView = async () => {
  const w = mount(JobsView, { global: { plugins: [createVuetify()] }, attachTo: document.body });
  await flushPromises();
  return w;
};

describe('Job Discovery', () => {
  it('lista as vagas mock com contador "X de Y"', async () => {
    const w = await mountView();
    expect(w.findAll('[data-testid="job-row"]')).toHaveLength(mockJobs.length);
    expect(w.find('[data-testid="job-count"]').text()).toContain(`${mockJobs.length} de ${mockJobs.length}`);
  });

  it('botão Buscar vagas fica desabilitado e explica o motivo', async () => {
    const w = await mountView();
    const btn = w.find('[data-testid="search-jobs"]');
    expect(btn.attributes('disabled')).toBeDefined();
    expect(btn.attributes('aria-describedby')).toBeTruthy();
    expect(w.find(`#${btn.attributes('aria-describedby')}`).text()).toContain('Disponível na Fase 4');
  });

  it('busca por texto filtra a lista e mostra chip removível', async () => {
    const w = await mountView();
    await w.find('input[type="text"]').setValue('Nimbus');
    const rows = w.findAll('[data-testid="job-row"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(mockJobs.length);
    expect(w.find('[data-testid="filter-chips"]').text()).toContain('Busca: Nimbus');
  });

  it('sem resultados mostra estado vazio', async () => {
    const w = await mountView();
    await w.find('input[type="text"]').setValue('zzzz-inexistente');
    expect(w.text()).toContain('Nenhuma vaga encontrada');
  });
});

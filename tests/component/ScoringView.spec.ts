import { describe, it, expect } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import ScoringView from '@/views/scoring/ScoringView.vue';
import { mockJobs } from '@/data/mock';
import { SCORE_CRITERIA, computeScore } from '@/domain/scoring';

const mountView = async () => {
  const w = mount(ScoringView, { global: { plugins: [createVuetify()] } });
  await flushPromises();
  return w;
};

describe('Scoring', () => {
  it('lista todas as vagas e mostra o breakdown dos 6 critérios da primeira', async () => {
    const w = await mountView();
    expect(w.findAll('[data-testid="score-job"]')).toHaveLength(mockJobs.length);
    const rows = w.findAll('[data-testid="criterion-row"]');
    expect(rows).toHaveLength(6);
    for (const c of SCORE_CRITERIA) expect(w.text()).toContain(c.label);
  });

  it('exibe os pesos que somam 100 e a nota total sobre 100', async () => {
    const w = await mountView();
    expect(w.find('[data-testid="weights-total"]').text()).toContain('100');
    expect(w.find('[data-testid="score-total"]').text()).toMatch(/\d+ \/ 100/);
  });

  it('critério desconhecido aparece como "Não avaliado", não como zero', async () => {
    const w = await mountView();
    const unscored = mockJobs.find((j) => computeScore(j.criteria).unknown.length > 1)!;
    const btn = w.findAll('[data-testid="score-job"]').find((b) => b.text().includes(unscored.title))!;
    await btn.trigger('click');
    expect(w.findAll('[data-testid="criterion-row"]').some((r) => r.text().includes('Não avaliado'))).toBe(true);
  });

  it('troca o breakdown ao selecionar outra vaga', async () => {
    const w = await mountView();
    const buttons = w.findAll('[data-testid="score-job"]');
    await buttons[buttons.length - 1].trigger('click');
    expect(w.find('h2').text()).toContain(mockJobs.find((j) => buttons[buttons.length - 1].text().includes(j.title))!.title);
  });
});

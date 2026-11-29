import { describe, it, expect } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import DashboardView from '@/views/dashboard/IndexView.vue';
import { mockJobs, mockFollowups } from '@/data/mock';
import { buildDashboard, pendingFollowups } from '@/domain/dashboard';
import { APPLICATION_STATUSES } from '@/config/status';

const mountView = async () => {
  const w = mount(DashboardView, { global: { plugins: [createVuetify()] } });
  await flushPromises();
  return w;
};

describe('Dashboard', () => {
  it('renderiza os 4 KPIs com os valores dos mocks', async () => {
    const w = await mountView();
    const { kpis } = buildDashboard(mockJobs, mockFollowups);
    expect(kpis).toHaveLength(4);
    for (const k of kpis) {
      const el = w.find(`[data-testid="kpi-${k.key}"]`);
      expect(el.exists()).toBe(true);
      expect(el.text()).toContain(k.label);
      expect(el.text()).toContain(String(k.value));
    }
  });

  it('gráfico de pipeline lista os 11 status e a soma bate com o total', async () => {
    const w = await mountView();
    const rows = w.findAll('[data-testid^="pipeline-"]');
    expect(rows).toHaveLength(APPLICATION_STATUSES.length);
    const sum = rows.reduce((acc, r) => acc + Number(r.attributes('data-count')), 0);
    expect(sum).toBe(mockJobs.length);
  });

  it('lista só follow-ups pendentes, por vencimento', async () => {
    const w = await mountView();
    const expected = pendingFollowups(mockFollowups, mockJobs);
    const items = w.findAll('[data-testid="followup-item"]');
    expect(items).toHaveLength(expected.length);
    expect(items[0].text()).toContain(expected[0].title);
    expect(w.text()).not.toContain('Perguntar sobre prazo de retorno');
  });

  it('tem um único h1 e não oferece ação externa', async () => {
    const w = await mountView();
    expect(w.findAll('h1')).toHaveLength(1);
    expect(w.text()).not.toMatch(/enviar candidatura|enviar e-mail/i);
  });
});

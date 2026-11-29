import { describe, it, expect } from 'vitest';
import { buildApplicationsDashboard } from '@/domain/dashboard';
import { APPLICATION_STATUSES } from '@/config/status';
import { apiApplication } from '../helpers/fixtures';

describe('Dashboard a partir de candidaturas reais (CF-11)', () => {
  const apps = [
    apiApplication({ id: 1, status: 'DISCOVERED' }),
    apiApplication({ id: 2, status: 'SHORTLISTED' }),
    apiApplication({ id: 3, status: 'APPLIED', follow_up_date: '2026-02-01' }),
    apiApplication({ id: 4, status: 'INTERVIEW' }),
    apiApplication({ id: 5, status: 'REJECTED' })
  ];

  it('conta por status e a soma bate com o total', () => {
    const { byStatus } = buildApplicationsDashboard(apps);
    expect(Object.keys(byStatus)).toHaveLength(APPLICATION_STATUSES.length);
    expect(Object.values(byStatus).reduce((a, b) => a + b, 0)).toBe(apps.length);
  });

  it('KPIs: descobertas, lista de interesse, em andamento e follow-ups pendentes', () => {
    const v = Object.fromEntries(buildApplicationsDashboard(apps).kpis.map((k) => [k.key, k.value]));
    expect(v).toEqual({ discovered: 1, shortlisted: 1, active: 2, followups: 1 });
  });

  it('sem candidaturas devolve tudo zerado', () => {
    const { kpis, byStatus } = buildApplicationsDashboard([]);
    expect(kpis.every((k) => k.value === 0)).toBe(true);
    expect(Object.values(byStatus).every((n) => n === 0)).toBe(true);
  });
});

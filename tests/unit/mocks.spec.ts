import { describe, it, expect } from 'vitest';
import { mockJobs, mockFollowups, mockProfile } from '@/data/mock';
import { APPLICATION_STATUSES } from '@/config/status';
import { computeScore } from '@/domain/scoring';
import { buildDashboard } from '@/domain/dashboard';

describe('dados mock', () => {
  it('há vagas suficientes, com ids únicos e status válidos', () => {
    expect(mockJobs.length).toBeGreaterThanOrEqual(10);
    expect(new Set(mockJobs.map((j) => j.id)).size).toBe(mockJobs.length);
    const codes = APPLICATION_STATUSES.map((s) => s.code);
    for (const j of mockJobs) expect(codes).toContain(j.status);
  });

  it('cobre fontes oficiais, modelos de trabalho e senioridades-alvo', () => {
    expect(new Set(mockJobs.map((j) => j.source))).toEqual(new Set(['greenhouse', 'lever', 'ashby', 'manual']));
    for (const m of ['remote', 'hybrid', 'onsite']) expect(mockJobs.map((j) => j.workModel)).toContain(m);
    for (const s of ['senior', 'coordinator']) expect(mockJobs.map((j) => j.seniority)).toContain(s);
  });

  it('inclui ao menos uma vaga com informação desconhecida sem penalizá-la', () => {
    const unknownJob = mockJobs.find((j) => computeScore(j.criteria).unknown.length > 0);
    expect(unknownJob).toBeDefined();
  });

  it('todas as notas ficam entre 0 e 100', () => {
    for (const j of mockJobs) {
      const s = computeScore(j.criteria).score;
      if (s !== null) expect(s).toBeGreaterThanOrEqual(0), expect(s).toBeLessThanOrEqual(100);
    }
  });

  it('vagas são fictícias (empresas inventadas) e não têm remuneração do usuário', () => {
    for (const j of mockJobs) expect(j.url).toMatch(/^https:\/\/example\./);
    expect(JSON.stringify(mockProfile)).not.toMatch(/salary|sal[aá]rio|pretens/i);
  });

  it('perfil mock vem do currículo e não traz contatos', () => {
    expect(mockProfile.headline).toMatch(/Partner Marketing/);
    expect(mockProfile.skills.length).toBeGreaterThan(3);
    expect(Object.keys(mockProfile)).not.toContain('email');
    expect(Object.keys(mockProfile)).not.toContain('phone');
    expect(Object.keys(mockProfile)).not.toContain('address');
  });

  it('follow-ups referenciam vagas existentes', () => {
    const ids = mockJobs.map((j) => j.id);
    for (const f of mockFollowups) expect(ids).toContain(f.jobId);
  });
});

describe('painel (dashboard)', () => {
  it('KPIs batem com os dados e a soma por status é o total', () => {
    const d = buildDashboard(mockJobs, mockFollowups);
    expect(d.kpis.map((k) => k.key)).toEqual(['discovered', 'shortlisted', 'active', 'followups']);
    expect(Object.values(d.byStatus).reduce((n, v) => n + v, 0)).toBe(mockJobs.length);
    expect(d.kpis.find((k) => k.key === 'followups')!.value).toBe(mockFollowups.filter((f) => !f.done).length);
  });

  it('lista vazia gera KPIs zerados sem quebrar', () => {
    const d = buildDashboard([], []);
    expect(d.kpis.every((k) => k.value === 0)).toBe(true);
  });
});

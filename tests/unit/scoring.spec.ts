import { describe, it, expect } from 'vitest';
import { SCORE_CRITERIA, computeScore } from '@/domain/scoring';

describe('pontuação determinística', () => {
  it('os pesos somam 100 e seguem o CLAUDE.md', () => {
    expect(SCORE_CRITERIA.reduce((n, c) => n + c.max, 0)).toBe(100);
    expect(Object.fromEntries(SCORE_CRITERIA.map((c) => [c.key, c.max]))).toEqual({
      skills: 30, b2bSaas: 20, seniority: 15, responsibilities: 15, compensation: 10, workModel: 10
    });
  });

  it('pontuação máxima é 100 e mínima 0', () => {
    const full = Object.fromEntries(SCORE_CRITERIA.map((c) => [c.key, c.max]));
    const none = Object.fromEntries(SCORE_CRITERIA.map((c) => [c.key, 0]));
    expect(computeScore(full).score).toBe(100);
    expect(computeScore(none).score).toBe(0);
  });

  it('informação desconhecida não conta como incompatibilidade', () => {
    const r = computeScore({ skills: 30, b2bSaas: 20, seniority: 15, responsibilities: 15, compensation: null, workModel: null });
    expect(r.score).toBe(100);
    expect(r.unknown).toEqual(['compensation', 'workModel']);
  });

  it('o breakdown lista os 6 critérios com pontos, máximo e se foi avaliado', () => {
    const r = computeScore({ skills: 24, b2bSaas: null });
    expect(r.breakdown).toHaveLength(6);
    expect(r.breakdown.find((b) => b.key === 'b2bSaas')).toMatchObject({ evaluated: false, points: 0, max: 20 });
    expect(r.breakdown.find((b) => b.key === 'skills')).toMatchObject({ evaluated: true, points: 24, max: 30 });
  });

  it('tudo desconhecido não gera nota (null), em vez de zero', () => {
    expect(computeScore({}).score).toBeNull();
  });

  it('rejeita pontos acima do máximo do critério', () => {
    expect(() => computeScore({ skills: 31 })).toThrow();
  });
});

import { rankByScore } from '@/domain/scoring';
import { mockJobs } from '@/data/mock';

describe('ranking por pontuação', () => {
  it('ordena do maior para o menor e deixa sem avaliação no fim', () => {
    const r = rankByScore(mockJobs);
    expect(r).toHaveLength(mockJobs.length);
    const scores = r.map((x) => x.result.score);
    const known = scores.filter((s): s is number => s !== null);
    expect(known).toEqual([...known].sort((a, b) => b - a));
    const firstNull = scores.indexOf(null);
    if (firstNull >= 0) expect(scores.slice(firstNull).every((s) => s === null)).toBe(true);
  });
});

export type CriterionKey = 'skills' | 'b2bSaas' | 'seniority' | 'responsibilities' | 'compensation' | 'workModel';

export interface Criterion {
  key: CriterionKey;
  label: string;
  max: number;
}

// Pesos definidos no CLAUDE.md. Soma = 100.
export const SCORE_CRITERIA: Criterion[] = [
  { key: 'skills', label: 'Compatibilidade de skills', max: 30 },
  { key: 'b2bSaas', label: 'Experiência em B2B SaaS', max: 20 },
  { key: 'seniority', label: 'Senioridade', max: 15 },
  { key: 'responsibilities', label: 'Responsabilidades', max: 15 },
  { key: 'compensation', label: 'Remuneração', max: 10 },
  { key: 'workModel', label: 'Modelo de trabalho', max: 10 }
];

export type CriteriaInput = Partial<Record<CriterionKey, number | null>>;

export interface BreakdownItem extends Criterion {
  points: number;
  evaluated: boolean;
}

export interface ScoreResult {
  /** 0 a 100, normalizado sobre os critérios avaliados; null se nada foi avaliado */
  score: number | null;
  breakdown: BreakdownItem[];
  unknown: CriterionKey[];
}

export function computeScore(input: CriteriaInput): ScoreResult {
  const breakdown = SCORE_CRITERIA.map((c) => {
    const value = input[c.key];
    const evaluated = value !== null && value !== undefined;
    if (evaluated && (value < 0 || value > c.max)) {
      throw new RangeError(`${c.key}: pontos devem estar entre 0 e ${c.max}`);
    }
    return { ...c, points: evaluated ? (value as number) : 0, evaluated };
  });
  const evaluated = breakdown.filter((b) => b.evaluated);
  const unknown = breakdown.filter((b) => !b.evaluated).map((b) => b.key);
  if (evaluated.length === 0) return { score: null, breakdown, unknown };
  const earned = evaluated.reduce((n, b) => n + b.points, 0);
  const available = evaluated.reduce((n, b) => n + b.max, 0);
  return { score: Math.round((earned / available) * 100), breakdown, unknown };
}

export interface ScoredJob<T> {
  job: T;
  result: ScoreResult;
}

// Maior pontuação primeiro; vagas sem nenhum critério avaliado vão para o fim.
export function rankByScore<T extends { criteria: CriteriaInput }>(jobs: T[]): ScoredJob<T>[] {
  return jobs
    .map((job) => ({ job, result: computeScore(job.criteria) }))
    .sort((a, b) => (b.result.score ?? -1) - (a.result.score ?? -1));
}

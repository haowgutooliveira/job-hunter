import type { ApiWorkModel, JobSearchRequest, JobSearchResponse } from '@/types/api';

export interface SearchFormInput {
  companyIds: number[];
  keywordsText: string;
  location: string;
  workModel: ApiWorkModel | null;
}

/** Monta o payload da busca: palavras-chave separadas por vírgula; vazios são omitidos. */
export function buildSearchPayload(input: SearchFormInput): JobSearchRequest {
  const payload: JobSearchRequest = { company_source_ids: input.companyIds };
  const keywords = input.keywordsText
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
  if (keywords.length) payload.keywords = keywords;
  if (input.location.trim()) payload.location = input.location.trim();
  if (input.workModel) payload.work_model = input.workModel;
  return payload;
}

/** Aplica o resultado de um "Tentar de novo" sobre o resumo anterior e recalcula os totais. */
export function mergeRetry(previous: JobSearchResponse, retry: JobSearchResponse): JobSearchResponse {
  const byId = new Map(retry.companies.map((c) => [c.company_source_id, c]));
  const companies = previous.companies.map((c) => byId.get(c.company_source_id) ?? c);
  return {
    ...previous,
    finished_at: retry.finished_at,
    companies,
    totals: {
      new: companies.reduce((a, c) => a + c.new, 0),
      updated: companies.reduce((a, c) => a + c.updated, 0),
      ignored: companies.reduce((a, c) => a + c.ignored, 0),
      errors: companies.filter((c) => c.status === 'error').length
    }
  };
}

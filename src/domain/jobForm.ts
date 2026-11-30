import type { ApiJobSource, ApiWorkModel, ParsedJob } from '@/types/api';

export interface JobFormValues {
  title: string;
  company: string;
  url: string;
  location: string;
  work_model: ApiWorkModel;
  description: string;
  source: ApiJobSource;
  external_id: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
}

/** Valores iniciais do formulário de vaga: em branco (manual) ou vindos do parse. */
export function formFromParsed(p: ParsedJob | null | undefined): JobFormValues {
  return {
    title: p?.title ?? '',
    company: p?.company ?? '',
    url: p?.url ?? '',
    location: p?.location ?? '',
    work_model: p?.work_model ?? 'UNKNOWN',
    description: p?.description ?? '',
    source: p?.source ?? 'MANUAL',
    external_id: p?.external_id ?? null,
    salary_min: p?.salary_min ?? null,
    salary_max: p?.salary_max ?? null,
    salary_currency: p?.salary_currency ?? null
  };
}

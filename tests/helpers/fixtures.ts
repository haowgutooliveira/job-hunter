// Fábricas sintéticas no formato da API (backend). Nenhum dado pessoal ou salarial real.
export const apiJob = (over: Record<string, any> = {}) => ({
  id: 1,
  title: 'Analista de Parcerias',
  company: 'Acme',
  url: 'https://acme.example/jobs/1',
  source: 'MANUAL',
  external_id: null,
  location: 'Remoto',
  work_model: 'REMOTE',
  description: null,
  salary_min: null,
  salary_max: null,
  salary_currency: null,
  posted_at: null,
  created_at: '2026-01-01T00:00:00',
  updated_at: '2026-01-01T00:00:00',
  ...over
});

export const apiApplication = (over: Record<string, any> = {}) => ({
  id: 10,
  job_id: 1,
  status: 'DISCOVERED',
  notes: null,
  applied_at: null,
  follow_up_date: null,
  created_at: '2026-01-01T00:00:00',
  updated_at: '2026-01-01T00:00:00',
  ...over
});

export const apiDocument = (over: Record<string, any> = {}) => ({
  id: 5,
  original_name: 'cv.pdf',
  kind: 'RESUME',
  mime_type: 'application/pdf',
  size_bytes: 1024,
  application_id: null,
  created_at: '2026-01-01T00:00:00',
  ...over
});

export const apiProfile = (over: Record<string, any> = {}) => ({
  id: 1,
  full_name: 'Pessoa Teste',
  headline: 'Parcerias',
  summary: null,
  skills: ['Alianças'],
  years_experience: 5,
  seniority: 'SENIOR',
  preferred_work_model: 'REMOTE',
  salary_expectation: null,
  updated_at: '2026-01-01T00:00:00',
  ...over
});

export const networkError = () => Object.assign(new Error('Network Error'), { isAxiosError: true, response: undefined });
export const httpError = (status: number, data: any) => Object.assign(new Error(`HTTP ${status}`), { isAxiosError: true, response: { status, data } });
export const deferred = <T = any>() => {
  let resolve!: (v: T) => void;
  let reject!: (e: any) => void;
  const promise = new Promise<T>((res, rej) => ((resolve = res), (reject = rej)));
  return { promise, resolve, reject };
};

export const apiCompanySource = (over: Record<string, any> = {}) => ({
  id: 1,
  name: 'Acme',
  source: 'GREENHOUSE',
  board_token: 'acme',
  active: true,
  created_at: '2026-01-01T00:00:00',
  updated_at: '2026-01-01T00:00:00',
  ...over
});

export const companyResult = (over: Record<string, any> = {}) => ({
  company_source_id: 1,
  name: 'Acme',
  status: 'ok',
  new: 2,
  updated: 1,
  ignored: 0,
  error: null,
  error_kind: null,
  ...over
});

export const searchResponse = (companies: any[] = [companyResult()]) => ({
  started_at: '2026-01-01T00:00:00',
  finished_at: '2026-01-01T00:00:05',
  totals: {
    new: companies.reduce((a, c) => a + c.new, 0),
    updated: companies.reduce((a, c) => a + c.updated, 0),
    ignored: companies.reduce((a, c) => a + c.ignored, 0),
    errors: companies.filter((c) => c.status === 'error').length
  },
  companies
});

// Tipos que espelham os schemas da API (backend/app/modules/*/schemas.py).
export type ApiJobSource = 'GREENHOUSE' | 'LEVER' | 'ASHBY' | 'MANUAL' | 'OTHER';
export type ApiWorkModel = 'REMOTE' | 'HYBRID' | 'ONSITE' | 'UNKNOWN';
export type ApiSeniority = 'JUNIOR' | 'MID' | 'SENIOR' | 'STAFF' | 'LEAD' | 'DIRECTOR' | 'EXECUTIVE';
export type ApiDocumentKind = 'RESUME' | 'COVER_LETTER' | 'OTHER';

export interface Page<T> {
  items: T[];
  total: number;
}

export interface ApiJob {
  id: number;
  title: string;
  company: string;
  url: string;
  source: ApiJobSource;
  external_id: string | null;
  location: string | null;
  work_model: ApiWorkModel;
  description: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  posted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobCreate {
  title: string;
  company: string;
  url: string;
  source?: ApiJobSource;
  external_id?: string | null;
  location?: string | null;
  work_model?: ApiWorkModel;
  description?: string | null;
}

export interface JobListParams {
  limit?: number;
  offset?: number;
  source?: ApiJobSource | null;
  company?: string | null;
  q?: string | null;
}

export interface ApiApplication {
  id: number;
  job_id: number;
  status: string;
  notes: string | null;
  applied_at: string | null;
  follow_up_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationListParams {
  limit?: number;
  offset?: number;
  status?: string | null;
  job_id?: number | null;
}

export interface StatusChangeInput {
  status: string;
  note?: string;
}

export interface ApiHistory {
  id: number;
  from_status: string | null;
  to_status: string;
  note: string | null;
  changed_at: string;
}

export interface ProfileInput {
  full_name: string;
  headline?: string | null;
  summary?: string | null;
  skills?: string[];
  years_experience?: number | null;
  seniority?: ApiSeniority | null;
  preferred_work_model?: ApiWorkModel | null;
  salary_expectation?: number | null;
}

export interface ApiProfile extends ProfileInput {
  id: number;
  updated_at: string;
}

export interface ApiDocument {
  id: number;
  original_name: string;
  kind: ApiDocumentKind;
  mime_type: string | null;
  size_bytes: number;
  application_id: number | null;
  created_at: string;
}

// Fase 4 — busca de vagas (backend/app/modules/company_sources, job_search).
export type ApiSearchableSource = 'GREENHOUSE' | 'LEVER' | 'ASHBY';

export interface ApiCompanySource {
  id: number;
  name: string;
  source: ApiSearchableSource;
  board_token: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CompanySourceCreate {
  name: string;
  source: ApiSearchableSource;
  board_token: string;
  active?: boolean;
}

export type CompanySourceUpdate = Partial<CompanySourceCreate>;

export interface JobSearchRequest {
  company_source_ids?: number[];
  keywords?: string[];
  location?: string;
  work_model?: ApiWorkModel;
}

export interface CompanySearchResult {
  company_source_id: number;
  name: string;
  status: 'ok' | 'error';
  new: number;
  updated: number;
  ignored: number;
  error: string | null;
  error_kind: string | null;
}

export interface JobSearchTotals {
  new: number;
  updated: number;
  ignored: number;
  errors: number;
}

export interface JobSearchResponse {
  started_at: string;
  finished_at: string;
  totals: JobSearchTotals;
  companies: CompanySearchResult[];
}

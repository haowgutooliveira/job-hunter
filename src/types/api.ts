// Tipos que espelham os schemas da API (backend/app/modules/*/schemas.py).
export type ApiJobSource =
  | 'LINKEDIN'
  | 'GUPY'
  | 'INDEED'
  | 'CATHO'
  | 'INFOJOBS'
  | 'VAGAS_COM'
  | 'PANDAPE'
  | 'WORKDAY'
  | 'GREENHOUSE'
  | 'LEVER'
  | 'ASHBY'
  | 'MANUAL'
  | 'OTHER';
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
  salary_min?: number | null;
  salary_max?: number | null;
  salary_currency?: string | null;
}

export interface JobParseRequest {
  text?: string | null;
  url?: string | null;
}

export interface DuplicatesCheckRequest {
  title?: string | null;
  company?: string | null;
  url?: string | null;
  source?: ApiJobSource | null;
  external_id?: string | null;
}

export interface DuplicatesResult {
  exact: ApiJob | null;
  similar: ApiJob[];
}

export type JobMissingField = 'title' | 'company' | 'location' | 'work_model' | 'salary' | 'url';

export interface ParsedJob {
  title: string | null;
  company: string | null;
  location: string | null;
  work_model: ApiWorkModel;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  url: string | null;
  source: ApiJobSource;
  external_id: string | null;
  description: string | null;
  missing: JobMissingField[];
  duplicates: DuplicatesResult;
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

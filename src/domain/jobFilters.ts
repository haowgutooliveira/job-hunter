import type { Job, JobSource, Seniority, WorkModel } from '@/types/jobhunter';

export interface JobFilters {
  search: string;
  source: JobSource | null;
  workModel: WorkModel | null;
  seniority: Seniority | null;
}

export const EMPTY_FILTERS: JobFilters = { search: '', source: null, workModel: null, seniority: null };

export const SOURCE_LABELS: Record<JobSource, string> = {
  greenhouse: 'Greenhouse',
  lever: 'Lever',
  ashby: 'Ashby',
  manual: 'Importação manual'
};
export const WORK_MODEL_LABELS: Record<WorkModel, string> = { remote: 'Remoto', hybrid: 'Híbrido', onsite: 'Presencial' };
export const SENIORITY_LABELS: Record<Seniority, string> = { senior: 'Sênior', coordinator: 'Coordenador', manager: 'Gerente' };

export function filterJobs(jobs: Job[], f: JobFilters): Job[] {
  const q = f.search.trim().toLowerCase();
  return jobs.filter(
    (j) =>
      (!f.source || j.source === f.source) &&
      (!f.workModel || j.workModel === f.workModel) &&
      (!f.seniority || j.seniority === f.seniority) &&
      (!q || `${j.title} ${j.company}`.toLowerCase().includes(q))
  );
}

export function activeFilterChips(f: JobFilters): { key: keyof JobFilters; label: string }[] {
  const chips: { key: keyof JobFilters; label: string }[] = [];
  if (f.search.trim()) chips.push({ key: 'search', label: `Busca: ${f.search.trim()}` });
  if (f.source) chips.push({ key: 'source', label: `Fonte: ${SOURCE_LABELS[f.source]}` });
  if (f.workModel) chips.push({ key: 'workModel', label: `Modelo: ${WORK_MODEL_LABELS[f.workModel]}` });
  if (f.seniority) chips.push({ key: 'seniority', label: `Senioridade: ${SENIORITY_LABELS[f.seniority]}` });
  return chips;
}

import type { ApiApplication, ApiJob } from '@/types/api';

export interface BoardItem {
  id: number;
  jobId: number;
  title: string;
  company: string;
  status: string;
}

/** Junta candidaturas e vagas para exibição no quadro. */
export function toBoardItems(apps: ApiApplication[], jobs: ApiJob[]): BoardItem[] {
  return apps.map((a) => {
    const job = jobs.find((j) => j.id === a.job_id);
    return { id: a.id, jobId: a.job_id, title: job?.title ?? 'Vaga removida', company: job?.company ?? '', status: a.status };
  });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

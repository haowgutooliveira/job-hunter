import { countByPhase, countByStatus } from '@/domain/pipeline';
import type { Followup, Job } from '@/types/jobhunter';

export interface Kpi {
  key: 'discovered' | 'shortlisted' | 'active' | 'followups';
  label: string;
  value: number;
  icon: string;
}

export function buildDashboard(jobs: Job[], followups: Followup[]) {
  const byStatus = countByStatus(jobs);
  const byPhase = countByPhase(jobs);
  const kpis: Kpi[] = [
    { key: 'discovered', label: 'Vagas descobertas', value: byStatus.DISCOVERED, icon: 'mdi-magnify' },
    { key: 'shortlisted', label: 'Na lista de interesse', value: byStatus.SHORTLISTED, icon: 'mdi-star-outline' },
    { key: 'active', label: 'Candidaturas em andamento', value: byPhase.active, icon: 'mdi-send-check-outline' },
    { key: 'followups', label: 'Follow-ups pendentes', value: followups.filter((f) => !f.done).length, icon: 'mdi-bell-outline' }
  ];
  return { kpis, byStatus, byPhase };
}

export interface PendingFollowup extends Followup {
  jobTitle: string;
  company: string;
}

// Follow-ups pendentes, do vencimento mais próximo ao mais distante.
export function pendingFollowups(followups: Followup[], jobs: Job[]): PendingFollowup[] {
  return followups
    .filter((f) => !f.done)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .map((f) => {
      const job = jobs.find((j) => j.id === f.jobId);
      return { ...f, jobTitle: job?.title ?? 'Vaga removida', company: job?.company ?? '' };
    });
}

export function formatDueDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export interface ApplicationLike {
  id: number | string;
  status: string;
  follow_up_date?: string | null;
}

// KPIs e pipeline a partir das candidaturas reais (API). Follow-ups = candidaturas com data de retorno.
export function buildApplicationsDashboard(apps: ApplicationLike[]) {
  const byStatus = countByStatus(apps);
  const byPhase = countByPhase(apps);
  const kpis: Kpi[] = [
    { key: 'discovered', label: 'Vagas descobertas', value: byStatus.DISCOVERED, icon: 'mdi-magnify' },
    { key: 'shortlisted', label: 'Na lista de interesse', value: byStatus.SHORTLISTED, icon: 'mdi-star-outline' },
    { key: 'active', label: 'Candidaturas em andamento', value: byPhase.active, icon: 'mdi-send-check-outline' },
    { key: 'followups', label: 'Follow-ups pendentes', value: apps.filter((a) => !!a.follow_up_date).length, icon: 'mdi-bell-outline' }
  ];
  return { kpis, byStatus, byPhase };
}

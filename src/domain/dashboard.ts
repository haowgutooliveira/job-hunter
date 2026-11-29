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

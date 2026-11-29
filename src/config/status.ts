export type StatusPhase = 'discovery' | 'preparation' | 'active' | 'outcome';

export interface ApplicationStatus {
  code: string;
  label: string;
  icon: string;
  color: string;
  phase: StatusPhase;
}

export const STATUS_PHASES: { key: StatusPhase; label: string }[] = [
  { key: 'discovery', label: 'Descoberta' },
  { key: 'preparation', label: 'Preparação' },
  { key: 'active', label: 'Em andamento' },
  { key: 'outcome', label: 'Resultado' }
];

// Ordem e códigos definidos no CLAUDE.md. Cor nunca é o único sinal: todo status tem rótulo e ícone.
export const APPLICATION_STATUSES: ApplicationStatus[] = [
  { code: 'DISCOVERED', label: 'Descoberta', icon: 'mdi-magnify', color: 'grey-darken-1', phase: 'discovery' },
  { code: 'SHORTLISTED', label: 'Na lista de interesse', icon: 'mdi-star-outline', color: 'info', phase: 'discovery' },
  { code: 'PREPARING', label: 'Preparando', icon: 'mdi-file-edit-outline', color: 'secondary', phase: 'preparation' },
  { code: 'READY_TO_APPLY', label: 'Pronta para enviar', icon: 'mdi-check-circle-outline', color: 'primary', phase: 'preparation' },
  { code: 'APPLIED', label: 'Enviada', icon: 'mdi-send-check-outline', color: 'primary', phase: 'active' },
  { code: 'IN_REVIEW', label: 'Em análise', icon: 'mdi-timer-sand', color: 'warning', phase: 'active' },
  { code: 'INTERVIEW', label: 'Entrevista', icon: 'mdi-account-voice', color: 'warning', phase: 'active' },
  { code: 'TEST', label: 'Teste', icon: 'mdi-clipboard-text-outline', color: 'warning', phase: 'active' },
  { code: 'OFFER', label: 'Proposta', icon: 'mdi-handshake-outline', color: 'success', phase: 'outcome' },
  { code: 'REJECTED', label: 'Recusada', icon: 'mdi-close-circle-outline', color: 'error', phase: 'outcome' },
  { code: 'WITHDRAWN', label: 'Desistência', icon: 'mdi-undo-variant', color: 'grey-darken-1', phase: 'outcome' }
];

export function statusesByPhase(phase: StatusPhase): ApplicationStatus[] {
  return APPLICATION_STATUSES.filter((s) => s.phase === phase);
}

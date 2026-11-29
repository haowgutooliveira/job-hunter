import type { DocumentItem, GmailMessage } from '@/types/jobhunter';

export const MESSAGE_KIND_LABELS: Record<GmailMessage['kind'], string> = {
  recruiter: 'Recrutador',
  interview: 'Entrevista',
  rejection: 'Recusa',
  other: 'Outro'
};
export const DOCUMENT_TYPE_LABELS: Record<DocumentItem['type'], string> = {
  resume: 'Currículo',
  cover_letter: 'Carta de apresentação',
  portfolio: 'Portfólio'
};

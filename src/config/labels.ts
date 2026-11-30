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

import type { ApiDocumentKind, ApiJobSource, ApiWorkModel } from '@/types/api';

export const API_SOURCE_LABELS: Record<ApiJobSource, string> = {
  LINKEDIN: 'LinkedIn',
  GUPY: 'Gupy',
  INDEED: 'Indeed',
  CATHO: 'Catho',
  INFOJOBS: 'InfoJobs',
  VAGAS_COM: 'Vagas.com',
  PANDAPE: 'Pandapé',
  WORKDAY: 'Workday',
  GREENHOUSE: 'Greenhouse',
  LEVER: 'Lever',
  ASHBY: 'Ashby',
  MANUAL: 'Manual',
  OTHER: 'Outra'
};
export const API_WORK_MODEL_LABELS: Record<ApiWorkModel, string> = {
  REMOTE: 'Remoto',
  HYBRID: 'Híbrido',
  ONSITE: 'Presencial',
  UNKNOWN: 'Não informado'
};
export const API_DOCUMENT_KIND_LABELS: Record<ApiDocumentKind, string> = {
  RESUME: 'Currículo',
  COVER_LETTER: 'Carta de apresentação',
  OTHER: 'Outro'
};

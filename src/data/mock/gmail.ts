import type { GmailMessage } from '@/types/jobhunter';

// Mensagens fictícias; endereços de exemplo (.test). Gmail começa somente leitura.
export const mockGmailMessages: GmailMessage[] = [
  { id: 'm1', jobId: 'j01', from: 'recrutamento@nimbus.test', subject: 'Seu processo para Partner Marketing Manager', receivedAt: '2026-11-27', kind: 'recruiter' },
  { id: 'm2', jobId: 'j02', from: 'talentos@vertice.test', subject: 'Convite para entrevista final', receivedAt: '2026-11-28', kind: 'interview' },
  { id: 'm3', jobId: null, from: 'rh@exemplo.test', subject: 'Atualização sobre sua candidatura', receivedAt: '2026-11-20', kind: 'rejection' }
];

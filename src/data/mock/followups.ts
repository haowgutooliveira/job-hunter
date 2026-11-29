import type { Followup } from '@/types/jobhunter';

export const mockFollowups: Followup[] = [
  { id: 'f1', jobId: 'j01', title: 'Enviar mensagem de acompanhamento à recrutadora', dueDate: '2026-12-02', done: false },
  { id: 'f2', jobId: 'j02', title: 'Preparar apresentação para a entrevista final', dueDate: '2026-12-01', done: false },
  { id: 'f3', jobId: 'j11', title: 'Entregar o case técnico', dueDate: '2026-12-03', done: false },
  { id: 'f4', jobId: 'j04', title: 'Perguntar sobre prazo de retorno', dueDate: '2026-11-27', done: true }
];

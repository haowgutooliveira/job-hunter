import { APPLICATION_STATUSES, STATUS_PHASES, type StatusPhase } from '@/config/status';

export interface HasStatus {
  id: string | number;
  status: string;
}

const CONFIRM = new Set(['REJECTED', 'WITHDRAWN']);

export function countByStatus(items: HasStatus[]): Record<string, number> {
  const counts = Object.fromEntries(APPLICATION_STATUSES.map((s) => [s.code, 0]));
  for (const i of items) if (i.status in counts) counts[i.status]++;
  return counts;
}

export function countByPhase(items: HasStatus[]): Record<StatusPhase, number> {
  const counts = Object.fromEntries(STATUS_PHASES.map((p) => [p.key, 0])) as Record<StatusPhase, number>;
  for (const i of items) {
    const s = APPLICATION_STATUSES.find((x) => x.code === i.status);
    if (s) counts[s.phase]++;
  }
  return counts;
}

export function moveStatus<T extends HasStatus>(items: T[], id: string | number, status: string) {
  if (!APPLICATION_STATUSES.some((s) => s.code === status)) throw new RangeError(`Status inválido: ${status}`);
  const current = items.find((i) => i.id === id);
  if (!current) throw new RangeError(`Candidatura não encontrada: ${id}`);
  const next = items.map((i) => (i.id === id ? { ...i, status } : i));
  return { next, previous: current.status };
}

export function needsConfirmation(status: string): boolean {
  return CONFIRM.has(status);
}

export function groupByStatus<T extends HasStatus>(items: T[]) {
  return APPLICATION_STATUSES.map((status) => ({ status, items: items.filter((i) => i.status === status.code) }));
}

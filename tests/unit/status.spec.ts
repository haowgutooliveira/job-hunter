import { describe, it, expect } from 'vitest';
import { APPLICATION_STATUSES, STATUS_PHASES, statusesByPhase } from '@/config/status';

const CODES = ['DISCOVERED','SHORTLISTED','PREPARING','READY_TO_APPLY','APPLIED','IN_REVIEW','INTERVIEW','TEST','OFFER','REJECTED','WITHDRAWN'];

describe('status de candidatura', () => {
  it('tem os 11 status do CLAUDE.md, na ordem', () => {
    expect(APPLICATION_STATUSES.map((s) => s.code)).toEqual(CODES);
  });

  it('cada status tem rótulo pt-BR, ícone (não só cor) e fase', () => {
    for (const s of APPLICATION_STATUSES) {
      expect(s.label.length).toBeGreaterThan(0);
      expect(s.label).not.toBe(s.code);
      expect(s.icon).toMatch(/^mdi-/);
      expect(STATUS_PHASES.map((p) => p.key)).toContain(s.phase);
    }
  });

  it('as 4 fases agrupam todos os status sem repetir', () => {
    expect(STATUS_PHASES).toHaveLength(4);
    const all = STATUS_PHASES.flatMap((p) => statusesByPhase(p.key).map((s) => s.code));
    expect(all.sort()).toEqual([...CODES].sort());
  });
});

import { describe, it, expect } from 'vitest';
import { countByStatus, countByPhase, moveStatus, needsConfirmation } from '@/domain/pipeline';

const apps = [
  { id: 'a', status: 'APPLIED' },
  { id: 'b', status: 'APPLIED' },
  { id: 'c', status: 'INTERVIEW' },
  { id: 'd', status: 'REJECTED' }
] as any[];

describe('pipeline de candidaturas', () => {
  it('conta por status incluindo status zerados', () => {
    const c = countByStatus(apps);
    expect(c.APPLIED).toBe(2);
    expect(c.OFFER).toBe(0);
    expect(Object.keys(c)).toHaveLength(11);
  });

  it('a soma por fase é o total', () => {
    const c = countByPhase(apps);
    expect(c.active).toBe(3);
    expect(c.outcome).toBe(1);
    expect(Object.values(c).reduce((n, v) => n + v, 0)).toBe(apps.length);
  });

  it('mover status é imutável e devolve o status anterior para desfazer', () => {
    const { next, previous } = moveStatus(apps, 'a', 'IN_REVIEW');
    expect(next.find((x) => x.id === 'a')!.status).toBe('IN_REVIEW');
    expect(apps[0].status).toBe('APPLIED');
    expect(previous).toBe('APPLIED');
  });

  it('rejeita status inválido ou id inexistente', () => {
    expect(() => moveStatus(apps, 'a', 'XYZ')).toThrow();
    expect(() => moveStatus(apps, 'zzz', 'OFFER')).toThrow();
  });

  it('só REJECTED e WITHDRAWN exigem confirmação', () => {
    expect(needsConfirmation('REJECTED')).toBe(true);
    expect(needsConfirmation('WITHDRAWN')).toBe(true);
    expect(needsConfirmation('INTERVIEW')).toBe(false);
  });
});

import { groupByStatus } from '@/domain/pipeline';
import { APPLICATION_STATUSES } from '@/config/status';

describe('groupByStatus', () => {
  it('devolve uma coluna por status, na ordem do CLAUDE.md, sem perder itens', () => {
    const items = [
      { id: 'a', status: 'OFFER' },
      { id: 'b', status: 'DISCOVERED' },
      { id: 'c', status: 'OFFER' }
    ];
    const cols = groupByStatus(items);
    expect(cols.map((c) => c.status.code)).toEqual(APPLICATION_STATUSES.map((s) => s.code));
    expect(cols.reduce((n, c) => n + c.items.length, 0)).toBe(3);
    expect(cols.find((c) => c.status.code === 'OFFER')!.items).toHaveLength(2);
  });
});

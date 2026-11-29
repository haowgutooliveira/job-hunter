import { describe, it, expect } from 'vitest';
import { filterJobs, activeFilterChips, EMPTY_FILTERS } from '@/domain/jobFilters';
import { mockJobs } from '@/data/mock';

describe('filtros de vagas', () => {
  it('sem filtros devolve tudo', () => {
    expect(filterJobs(mockJobs, EMPTY_FILTERS)).toHaveLength(mockJobs.length);
  });
  it('filtra por fonte, modelo e senioridade', () => {
    expect(filterJobs(mockJobs, { ...EMPTY_FILTERS, source: 'ashby' }).every((j) => j.source === 'ashby')).toBe(true);
    expect(filterJobs(mockJobs, { ...EMPTY_FILTERS, workModel: 'onsite' })).toHaveLength(2);
    expect(filterJobs(mockJobs, { ...EMPTY_FILTERS, seniority: 'manager' })).toHaveLength(1);
  });
  it('combina filtros e busca por texto', () => {
    const r = filterJobs(mockJobs, { search: 'parcerias', source: 'lever', workModel: null, seniority: null });
    expect(r.every((j) => j.source === 'lever' && /parcerias/i.test(j.title + j.company))).toBe(true);
  });
  it('gera um chip por filtro ativo', () => {
    expect(activeFilterChips(EMPTY_FILTERS)).toHaveLength(0);
    expect(activeFilterChips({ search: 'x', source: 'lever', workModel: null, seniority: 'senior' })).toHaveLength(3);
  });
});

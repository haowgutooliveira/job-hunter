import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/api/http', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn(), defaults: { baseURL: 'http://api.test' } }
}));

import http from '@/api/http';
import { listCompanySources, createCompanySource, updateCompanySource, deleteCompanySource } from '@/api/companySources';
import { runJobSearch, importJobUrl } from '@/api/jobSearch';
import { toApiError } from '@/domain/apiErrors';
import { httpError } from '../helpers/fixtures';

const h = http as any;
beforeEach(() => vi.resetAllMocks());

describe('api/companySources (FE-01)', () => {
  it('lista com limit=100', async () => {
    h.get.mockResolvedValue({ data: { items: [], total: 0 } });
    expect(await listCompanySources()).toEqual({ items: [], total: 0 });
    expect(h.get).toHaveBeenCalledWith('/api/company-sources', { params: { limit: 100 } });
  });

  it('cria, edita e exclui usando URL e método corretos', async () => {
    const payload = { name: 'Acme', source: 'LEVER', board_token: 'acme' } as const;
    h.post.mockResolvedValue({ data: { id: 1 } });
    expect(await createCompanySource(payload)).toEqual({ id: 1 });
    expect(h.post).toHaveBeenCalledWith('/api/company-sources', payload);
    h.patch.mockResolvedValue({ data: { id: 1, active: false } });
    await updateCompanySource(1, { active: false });
    expect(h.patch).toHaveBeenCalledWith('/api/company-sources/1', { active: false });
    h.delete.mockResolvedValue({});
    await deleteCompanySource(1);
    expect(h.delete).toHaveBeenCalledWith('/api/company-sources/1');
  });
});

describe('api/jobSearch (FE-01)', () => {
  it('runJobSearch faz POST do payload e devolve o resumo', async () => {
    h.post.mockResolvedValue({ data: { totals: { new: 1 } } });
    const payload = { company_source_ids: [1], keywords: ['pm'] };
    expect(await runJobSearch(payload)).toEqual({ totals: { new: 1 } });
    expect(h.post).toHaveBeenCalledWith('/api/job-search/run', payload);
  });

  it('importJobUrl faz POST da url', async () => {
    h.post.mockResolvedValue({ data: { id: 9 } });
    expect(await importJobUrl('https://jobs.lever.co/a/b')).toEqual({ id: 9 });
    expect(h.post).toHaveBeenCalledWith('/api/job-search/import-url', { url: 'https://jobs.lever.co/a/b' });
  });
});

describe('apiErrors da Fase 4 (FE-01)', () => {
  it('SEARCH_IN_PROGRESS vira "busca em andamento"', () => {
    const e = toApiError(httpError(409, { detail: 'x', code: 'SEARCH_IN_PROGRESS' }), 'job-search');
    expect(e.message).toMatch(/busca em andamento/i);
  });

  it('SOURCE_UNAVAILABLE vira "fonte indisponível"', () => {
    const e = toApiError(httpError(502, { detail: 'x', code: 'SOURCE_UNAVAILABLE' }), 'job-import');
    expect(e.message).toMatch(/indispon/i);
  });

  it('409 em company-source vira "empresa já cadastrada"', () => {
    expect(toApiError(httpError(409, { detail: 'x', code: 'CONFLICT' }), 'company-source').message).toMatch(/já está cadastrada/i);
  });

  it('import: 422 vira URL não suportada e 404 vira vaga não encontrada', () => {
    expect(toApiError(httpError(422, { detail: 'x', code: 'VALIDATION_ERROR' }), 'job-import').message).toMatch(/Greenhouse, Lever ou Ashby/);
    expect(toApiError(httpError(404, { detail: 'x', code: 'NOT_FOUND' }), 'job-import').message).toMatch(/Vaga não encontrada/i);
  });
});

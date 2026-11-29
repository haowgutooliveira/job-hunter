import { describe, it, expect } from 'vitest';
import { buildSearchPayload, mergeRetry } from '@/domain/jobSearch';
import { companyResult, searchResponse } from '../helpers/fixtures';

describe('buildSearchPayload (FE-03)', () => {
  it('quebra palavras-chave por vírgula, apara espaços e descarta vazios', () => {
    const p = buildSearchPayload({ companyIds: [1, 2], keywordsText: ' product manager, growth ,, ', location: '', workModel: null });
    expect(p).toEqual({ company_source_ids: [1, 2], keywords: ['product manager', 'growth'] });
  });

  it('inclui location e work_model só quando preenchidos', () => {
    const p = buildSearchPayload({ companyIds: [3], keywordsText: '', location: ' Brasil ', workModel: 'REMOTE' });
    expect(p).toEqual({ company_source_ids: [3], location: 'Brasil', work_model: 'REMOTE' });
  });
});

describe('mergeRetry (FE-04)', () => {
  it('substitui o resultado da empresa e recalcula os totais', () => {
    const before = searchResponse([
      companyResult({ company_source_id: 1, new: 2, updated: 0 }),
      companyResult({ company_source_id: 2, name: 'Globex', status: 'error', new: 0, updated: 0, error: 'timeout', error_kind: 'TIMEOUT' })
    ]);
    const retry = searchResponse([companyResult({ company_source_id: 2, name: 'Globex', new: 3, updated: 1 })]);
    const merged = mergeRetry(before, retry);
    expect(merged.companies.map((c) => c.status)).toEqual(['ok', 'ok']);
    expect(merged.totals).toEqual({ new: 5, updated: 1, ignored: 0, errors: 0 });
  });
});

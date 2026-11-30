import { describe, it, expect } from 'vitest';
import { formFromParsed } from '@/domain/jobForm';
import { parsedJob } from '../helpers/fixtures';

describe('formFromParsed (FE-05)', () => {
  it('sem parse devolve formulário manual em branco', () => {
    expect(formFromParsed(null)).toMatchObject({ title: '', company: '', url: '', source: 'MANUAL', work_model: 'UNKNOWN', external_id: null, salary_min: null });
  });

  it('com parse copia os campos e troca nulos por vazio', () => {
    const f = formFromParsed(parsedJob({ company: null, source: 'GUPY', external_id: '9', salary_min: 1, salary_max: 2, salary_currency: 'BRL' }) as any);
    expect(f).toMatchObject({ title: 'Gerente de Produto', company: '', source: 'GUPY', external_id: '9', salary_min: 1, salary_max: 2, salary_currency: 'BRL' });
  });
});

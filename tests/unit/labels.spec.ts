import { describe, it, expect } from 'vitest';
import { API_SOURCE_LABELS } from '@/config/labels';

describe('labels das fontes de vaga (FE-02)', () => {
  it('inclui as fontes do Brasil e mantém as originais', () => {
    expect(API_SOURCE_LABELS.LINKEDIN).toBe('LinkedIn');
    expect(API_SOURCE_LABELS.GUPY).toBe('Gupy');
    expect(API_SOURCE_LABELS.INDEED).toBe('Indeed');
    expect(API_SOURCE_LABELS.CATHO).toBe('Catho');
    expect(API_SOURCE_LABELS.INFOJOBS).toBe('InfoJobs');
    expect(API_SOURCE_LABELS.VAGAS_COM).toBe('Vagas.com');
    expect(API_SOURCE_LABELS.PANDAPE).toBe('Pandapé');
    expect(API_SOURCE_LABELS.WORKDAY).toBe('Workday');
    for (const k of ['GREENHOUSE', 'LEVER', 'ASHBY', 'MANUAL', 'OTHER']) expect(API_SOURCE_LABELS).toHaveProperty(k);
  });
});

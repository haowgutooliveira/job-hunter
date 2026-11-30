import { describe, it, expect } from 'vitest';
import { buildParseRequest } from '@/domain/jobImport';

describe('buildParseRequest (FE-03)', () => {
  it('apara texto e url e omite o que estiver vazio', () => {
    expect(buildParseRequest({ text: '  Cargo: X  ', url: '  ' })).toEqual({ text: 'Cargo: X' });
    expect(buildParseRequest({ text: '', url: ' https://a.com/1 ' })).toEqual({ url: 'https://a.com/1' });
    expect(buildParseRequest({ text: 'a', url: 'https://a.com/1' })).toEqual({ text: 'a', url: 'https://a.com/1' });
  });

  it('retorna null quando não há nada para enviar', () => {
    expect(buildParseRequest({ text: ' ', url: '' })).toBeNull();
  });
});

import { validateJobUrl } from '@/domain/jobImport';

describe('validateJobUrl (FE-04)', () => {
  it('aceita links http(s) com host', () => {
    expect(validateJobUrl('https://www.linkedin.com/jobs/view/123')).toBe('');
    expect(validateJobUrl(' http://acme.gupy.io/jobs/1 ')).toBe('');
  });

  it('rejeita vazio, texto solto e outros esquemas com mensagem em pt-BR', () => {
    for (const bad of ['', '   ', 'nao-e-url', 'ftp://x.com/1', 'https://']) {
      expect(validateJobUrl(bad)).toMatch(/http/);
    }
  });
});

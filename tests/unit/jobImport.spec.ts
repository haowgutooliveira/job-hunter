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

import { describe, it, expect } from 'vitest';

describe('infra de testes', () => {
  it('roda a suíte com jsdom', () => {
    expect(document.createElement('div').tagName).toBe('DIV');
  });
});

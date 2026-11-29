import { describe, it, expect } from 'vitest';
import { contrastRatio } from '@/domain/contrast';
import { PurpleTheme } from '@/theme/LightTheme';

const c = PurpleTheme.colors as Record<string, string>;

describe('contrastRatio', () => {
  it('preto sobre branco é 21 e igual sobre igual é 1', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrastRatio('#336699', '#336699')).toBeCloseTo(1, 5);
  });
  it('rejeita cor inválida', () => {
    expect(() => contrastRatio('azul', '#fff')).toThrow(RangeError);
  });
});

describe('paleta clara (UX-06)', () => {
  it('texto primário e secundário ≥ 4.5:1 sobre fundo e superfície', () => {
    for (const bg of [c.containerBg, c.surface, c.grey100]) {
      expect(contrastRatio(c.textPrimary, bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(c.textSecondary, bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(c.muted, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(['primary', 'secondary', 'info', 'success', 'warning', 'error'])(
    'cor semântica %s ≥ 4.5:1 sobre branco (texto) e com texto branco (botão)',
    (name) => {
      expect(contrastRatio(c[name], '#ffffff')).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(c[name], c.grey100)).toBeGreaterThanOrEqual(4.5);
    }
  );

  it('texto secundário do Vuetify (on-surface-variant) é legível sobre a superfície', () => {
    expect(contrastRatio(c['on-surface-variant'], c.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it('bordas de campos têm ≥ 3:1 (1.4.11)', () => {
    expect(contrastRatio(c.inputBorder, c.surface)).toBeGreaterThanOrEqual(3);
  });
});

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('alvos mínimos (2.5.8)', () => {
  it('há regra global de 24px e ela está importada no estilo principal', () => {
    const root = resolve(__dirname, '../..');
    expect(readFileSync(resolve(root, 'src/scss/components/_Targets.scss'), 'utf8')).toMatch(/min-height:\s*24px/);
    expect(readFileSync(resolve(root, 'src/scss/style.scss'), 'utf8')).toMatch(/components\/Targets/);
  });
});

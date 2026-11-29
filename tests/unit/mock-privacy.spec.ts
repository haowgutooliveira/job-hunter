import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(__dirname, '../..');
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const sources = ['src/data', 'src/config', 'src/domain', 'src/views', 'src/components'].flatMap((d) => {
  try { return walk(join(root, d)); } catch { return []; }
}).filter((f) => /\.(ts|vue|json)$/.test(f));

describe('privacidade dos arquivos versionados', () => {
  it('há arquivos para varrer', () => {
    expect(sources.length).toBeGreaterThan(5);
  });

  it('não define campos de pretensão salarial do usuário', () => {
    const rx = /(desiredSalary|expectedSalary|salaryExpectation|pretens[aã]o)\s*[:=]\s*['"]?\d/i;
    for (const f of sources) expect(readFileSync(f, 'utf8'), f).not.toMatch(rx);
  });

  it('não contém e-mail nem telefone pessoais', () => {
    const email = /[\w.+-]+@(gmail|hotmail|outlook|yahoo)\.com/i;
    const phone = /\(\d{2}\)\s?9[\s.]?\d{4}[.\-\s]?\d{4}/;
    for (const f of sources) {
      const s = readFileSync(f, 'utf8');
      expect(s, f).not.toMatch(email);
      expect(s, f).not.toMatch(phone);
    }
  });
});

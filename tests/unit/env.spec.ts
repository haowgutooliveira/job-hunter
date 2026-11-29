import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '../..');
const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });

describe('configuração de ambiente (GIT-01)', () => {
  it('.env não é versionado e está no .gitignore', () => {
    expect(git('ls-files', '.env').trim()).toBe('');
    expect(() => git('check-ignore', '-q', '.env')).not.toThrow();
  });

  it('.env.example usa só VITE_API_BASE_URL', () => {
    const example = readFileSync(resolve(root, '.env.example'), 'utf8');
    expect(example).toMatch(/^VITE_API_BASE_URL=/m);
    expect(example).not.toMatch(/VITE_API_URL/);
  });

  it('nenhum código versionado usa VITE_API_URL', () => {
    let out = '';
    try {
      out = git('grep', '-l', 'VITE_API_URL', '--', 'src', 'vite.config.ts', 'env.d.ts', '.env.example').trim();
    } catch {
      // git grep sai com código 1 quando não há ocorrências
    }
    expect(out).toBe('');
  });
});

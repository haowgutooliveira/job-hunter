import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (p: string) => readFileSync(resolve(__dirname, '../../', p), 'utf8');

describe('branding JobHunter', () => {
  it('package.json usa o nome jobhunter', () => {
    expect(JSON.parse(read('package.json')).name).toBe('jobhunter');
  });

  it('index.html declara pt-BR e título JobHunter', () => {
    const html = read('index.html');
    expect(html).toMatch(/<html[^>]*lang="pt-BR"/);
    expect(html).toMatch(/<title>JobHunter[^<]*<\/title>/);
  });

  it('nenhum arquivo de interface usa Materiv ou JobHunter OS', () => {
    for (const f of ['index.html', 'package.json', 'src/components/AppSidebar.vue']) {
      expect(read(f)).not.toMatch(/materiv|JobHunter OS/i);
    }
  });
});

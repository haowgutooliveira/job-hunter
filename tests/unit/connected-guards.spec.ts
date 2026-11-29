import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '../..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf8');

const CONNECTED = [
  'src/views/jobs/JobsView.vue',
  'src/views/applications/ApplicationsView.vue',
  'src/views/profile/ProfileView.vue',
  'src/views/documents/DocumentsView.vue',
  'src/views/setting/SettingView.vue',
  'src/views/dashboard/IndexView.vue'
];

describe('guardas da Fase 3 (CI-07)', () => {
  it.each(CONNECTED)('%s não importa dados mock', (f) => {
    expect(read(f)).not.toMatch(/@\/data\/mock/);
  });

  it.each(CONNECTED)('%s não chama axios/fetch direto (só a camada api)', (f) => {
    expect(read(f)).not.toMatch(/from 'axios'|\bfetch\(/);
  });

  it('localStorage de salário foi removido do código', () => {
    expect(existsSync(resolve(root, 'src/domain/salaryStore.ts'))).toBe(false);
  });

  it('Gmail, Follow-ups e Scoring seguem usando mock', () => {
    for (const f of ['src/views/gmail/GmailView.vue', 'src/views/followups/FollowupsView.vue', 'src/views/scoring/ScoringView.vue']) {
      expect(read(f)).toMatch(/@\/data\/mock/);
    }
  });

  it('camada api existe por módulo', () => {
    for (const m of ['http', 'jobs', 'applications', 'profile', 'documents', 'settings']) {
      expect(existsSync(resolve(root, `src/api/${m}.ts`)), m).toBe(true);
    }
  });
});

import pluginVue from 'eslint-plugin-vue';
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript';
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting';

export default defineConfigWithVueTs(
  { ignores: ['dist/**', 'node_modules/**', 'public/**', 'backend/**', 'coverage/**', 'auto-imports.d.ts', 'components.d.ts'] },
  pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,
  skipFormatting,
  {
    files: ['tests/**/*.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off', '@typescript-eslint/no-unused-expressions': 'off' }
  },
  {
    rules: {
      // Código herdado do template Vue Material Admin: avisa, mas não bloqueia (não reescrevemos o template).
      '@typescript-eslint/no-unused-vars': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      'vue/valid-v-slot': 'off',
      'vue/multi-word-component-names': 'off'
    }
  }
);

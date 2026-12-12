import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'src/**/*', 'tests/**/*', 'tools/**/*', 'playwright.config.ts', 'vite.config.ts', 'vitest.config.ts'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];

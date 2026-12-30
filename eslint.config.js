import js from '@eslint/js';
import ts from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';

export default [
  { ignores: ['.svelte-kit/**', 'build/**', 'drizzle/**', 'playwright-report/**', 'test-results/**'] },
  js.configs.recommended,
  ...ts.configs.recommended,
  ...svelte.configs['flat/recommended'],
  { languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  { files: ['**/*.svelte'], languageOptions: { parserOptions: { parser: ts.parser } } }
  ,{ files: ['src/routes/(dashboard)/**/*.svelte'], rules: {
    'svelte/no-navigation-without-resolve': 'off',
    'svelte/require-each-key': 'off'
  } }
];

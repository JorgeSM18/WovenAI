import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

const DEEP_RELATIVE = {
  group: ['../../../*'],
  message: 'Evita imports relativos profundos; usa alias @woven/*.',
};
const SUPABASE = ['@supabase/*'];
const STATE = ['@tanstack/*', 'zustand', 'zustand/*'];
const FRAMEWORK = [
  'react',
  'react/*',
  'react-dom',
  'react-dom/*',
  'react-native',
  'expo',
  'expo-*',
];
const woven = (...names) => names.flatMap((name) => [`@woven/${name}`, `@woven/${name}/*`]);

/** What each layer must not import (ADR-013). */
const FORBIDDEN = {
  'packages/core': [...woven('*'), ...FRAMEWORK, ...SUPABASE, ...STATE],
  'packages/ui': [...woven('data', 'api', 'store', 'analytics'), ...SUPABASE, ...STATE],
  'packages/api': [...woven('data', 'store', 'ui', 'analytics'), ...FRAMEWORK, ...STATE],
  'packages/store': [...woven('data', 'api', 'ui', 'analytics'), ...SUPABASE, '@tanstack/*'],
  'packages/data': [...woven('store', 'ui', 'analytics'), ...SUPABASE],
  'packages/analytics': [...woven('data', 'api', 'store', 'ui'), ...SUPABASE],
  apps: SUPABASE,
};

/**
 * Woven shared ESLint flat config.
 *
 * Enforces (ADR-013 / CLAUDE.md):
 *  - Dependency boundaries between layers (presentation -> application -> domain).
 *  - `packages/core` is pure (no framework/infra imports).
 *  - `packages/ui` never imports data/api/store (receives props).
 *  - `@supabase/supabase-js` only inside `packages/api`.
 *  - No deep relative imports (use `@woven/*` aliases).
 *  - No `any`, no `@ts-ignore`, consistent type imports.
 */
export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
      '**/storybook-static/**',
      '**/.turbo/**',
      '**/.expo/**',
      '**/generated/**',
      '**/doc/**', // generated API-doc bundles (doc-*.js/css), not source
      'docs/**',
      'design/**',
      'assets/**',
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  // TypeScript source rules.
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      globals: { ...globals.node },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-ignore': true, 'ts-expect-error': 'allow-with-description' },
      ],
      'no-restricted-imports': ['error', { patterns: [DEEP_RELATIVE] }],
    },
  },

  // Layer dependency boundaries, for runtime source (not build/test tooling config).
  ...Object.entries(FORBIDDEN).map(([layer, group]) => ({
    files: [`${layer}/**/*.{ts,tsx,js,mjs}`],
    ignores: ['**/*.config.{ts,js,mjs,cjs}', '**/.storybook/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            DEEP_RELATIVE,
            { group, message: `${layer} no puede depender de esto (ADR-013).` },
          ],
        },
      ],
    },
  })),

  // Both are silently dropped on the web, so screen readers never hear the state.
  {
    files: ['packages/ui/src/**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXAttribute[name.name=/^accessibility(State|Value)$/]',
          message: 'react-native-web lo ignora: usa aria-* o toggleState().',
        },
      ],
    },
  },

  // Plain JS/config files are not type-checked.
  {
    files: ['**/*.{js,mjs,cjs}'],
    ...tseslint.configs.disableTypeChecked,
  },

  // Node CommonJS config files (metro.config.js, babel.config.js, *.cjs...).
  {
    files: ['**/*.config.{js,cjs}', '**/*.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },

  // Storybook test-runner config runs in a Jest context.
  {
    files: ['**/.storybook/test-runner.{ts,js}'],
    languageOptions: {
      globals: { ...globals.jest },
    },
  },

  // Prettier owns formatting: disable conflicting stylistic rules (keep last).
  prettier,
);

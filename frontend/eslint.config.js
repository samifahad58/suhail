import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import react from 'eslint-plugin-react';
import prettierConfig from 'eslint-config-prettier';

export default [
  // ── Ignore patterns ─────────────────────────────────────────────────────────
  { ignores: ['dist/**', 'node_modules/**', 'build/**', '*.min.js'] },

  // ── Main config for all JS/JSX files ────────────────────────────────────────
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2024,
      globals: {
        ...globals.browser,
        ...globals.es2021,
      },
      parserOptions: {
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    plugins: {
      react,
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    settings: {
      react: { version: 'detect' },
    },
    rules: {
      // ── Base JS ─────────────────────────────────────────────────────────────
      ...js.configs.recommended.rules,

      // Downgrade no-unused-vars from error → warn, ignore common patterns
      'no-unused-vars': ['warn', {
        argsIgnorePattern: '^_|^[A-Z_]',
        varsIgnorePattern: '^_|^[A-Z_]',
        destructuredArrayIgnorePattern: '^_|^[A-Z_]',
        caughtErrorsIgnorePattern: '^_',
      }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'no-debugger': 'error',
      'no-duplicate-imports': 'error',
      'prefer-const': 'warn',
      'no-var': 'error',
      'eqeqeq': ['warn', 'always', { null: 'ignore' }],

      // ── React ────────────────────────────────────────────────────────────────
      'react/react-in-jsx-scope': 'off',       // Not needed with React 17+
      'react/prop-types': 'off',               // TS handles this; not using TS here
      'react/no-unescaped-entities': 'warn',
      'react/display-name': 'off',
      'react/jsx-no-target-blank': 'warn',
      'react/jsx-key': 'error',                // Missing key in lists is a real bug
      'react/no-children-prop': 'warn',

      // ── React Hooks ──────────────────────────────────────────────────────────
      // NOTE: Do NOT spread reactHooks.configs.flat.recommended — in v7 it includes
      // React Compiler rules (set-state-in-effect, purity, etc.) that are too strict
      // for existing codebases. Only enable the two stable, well-understood rules.
      'react-hooks/rules-of-hooks': 'error',   // Must always be error
      'react-hooks/exhaustive-deps': 'warn',   // Warn, not error (can be noisy)

      // ── React Refresh ────────────────────────────────────────────────────────
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },

  // ── Node.js config files (vite.config.js, vitest.config.js, etc.) ──────────
  {
    files: ['*.config.js', '*.config.mjs', '*.config.cjs'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },

  // ── Playwright E2E specs + fixtures ────────────────────────────────────────
  // Playwright runs under Node and reads process.env for credentials.
  // Flat ESLint config ignores /* eslint-env node */ directive comments,
  // so declare Node globals explicitly for this directory.
  {
    files: ['e2e/**/*.{js,mjs,cjs}'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },

  // ── Prettier — must be last to disable conflicting formatting rules ──────────
  prettierConfig,
];

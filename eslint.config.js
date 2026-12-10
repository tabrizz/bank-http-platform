// @ts-check
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import pluginVue from 'eslint-plugin-vue';
import sonarjs from 'eslint-plugin-sonarjs';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Configuración base compartida por todo el monorepo.
// eslint-plugin-sonarjs suma reglas de calidad que ESLint no trae por defecto:
// complejidad cognitiva, código duplicado, regex vulnerables a ReDoS, etc.
export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/coverage/**',
      '**/reports/**',
      '**/node_modules/**',
      '**/public/mockServiceWorker.js',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  ...tseslint.configs.stylistic,
  sonarjs.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  // Reglas de hooks solo donde hay código React. Detectan dependencias
  // faltantes en efectos y hooks llamados de forma condicional.
  {
    files: ['packages/http-client-react/**/*.{ts,tsx}', 'apps/accounts/**/*.{ts,tsx}'],
    ...reactHooks.configs.flat.recommended,
  },
  // Archivos .vue: reglas recomendadas de Vue y el parser de TypeScript
  // para el contenido de <script setup lang="ts">.
  ...pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: { parser: tseslint.parser, extraFileExtensions: ['.vue'] },
    },
  },
  // En los tests es normal definir componentes anfitriones pequeños junto al caso.
  {
    files: ['**/test/**/*.{ts,tsx}'],
    rules: { 'vue/one-component-per-file': 'off' },
  },
  // Prettier va al final para apagar las reglas de formato que chocarían con él.
  prettier,
);

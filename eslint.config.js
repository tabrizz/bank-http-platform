// @ts-check
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import sonarjs from 'eslint-plugin-sonarjs';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Configuración base compartida por todo el monorepo.
// Las reglas de SonarJS replican en local lo que SonarQube revisa en el pipeline,
// así los problemas aparecen antes de abrir el pull request.
export default tseslint.config(
  {
    ignores: ['**/dist/**', '**/coverage/**', '**/reports/**', '**/node_modules/**'],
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
  // Prettier va al final para apagar las reglas de formato que chocarían con él.
  prettier,
);

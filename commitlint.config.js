// Conventional Commits: el tipo del mensaje (feat, fix, chore...) alimenta
// el versionado semántico y hace legible el historial.
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      2,
      'always',
      [
        'http-client',
        'react',
        'vue',
        'mocks',
        'error-messages',
        'ui',
        'accounts',
        'movements',
        'ci',
        'repo',
        'docs',
        'release',
        'deps',
      ],
    ],
  },
};

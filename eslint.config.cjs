module.exports = [
  {
    files: ['**/*.js', '**/*.mjs', '**/*.cjs', '**/*.vue', '**/*.ts'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
    },
    rules: {
      'no-console': 'warn',
    },
  }
]

// ESLint flat config (ESLint 9+).
module.exports = [
  {
    ignores: ['dist/**', 'node_modules/**', 'coverage/**'],
  },
  {
    rules: {
      'no-console': 'warn',
    },
  },
]

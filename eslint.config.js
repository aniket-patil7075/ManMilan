const expo = require('eslint-config-expo/flat');

module.exports = [
  ...expo,
  {
    ignores: ['node_modules/**', '.expo/**', 'dist/**', 'web-build/**', 'backend/**', 'admin-panel/**'],
    rules: {
      'import/no-named-as-default-member': 'off',
    },
  },
];

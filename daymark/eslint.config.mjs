import js from '@eslint/js';
export default [
  js.configs.recommended,
  { files: ['app/*.mjs'], languageOptions: { globals: { document: 'readonly', fetch: 'readonly', window: 'readonly', Intl: 'readonly', FormData: 'readonly', console: 'readonly', AbortController: 'readonly' } } },
  { files: ['app/server.mjs'], languageOptions: { globals: { URL: 'readonly', Buffer: 'readonly', process: 'readonly' } } },
  { files: ['**/*.mjs'], rules: {
    'no-eval': 'error', 'no-implied-eval': 'error', 'no-new-func': 'error',
    'no-script-url': 'error', 'no-unsafe-finally': 'error',
    'no-restricted-properties': ['error', { property: 'innerHTML' }, { property: 'outerHTML' }]
  } }
];

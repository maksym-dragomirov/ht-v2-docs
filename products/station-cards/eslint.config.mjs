import js from '@eslint/js';

const read = names => Object.fromEntries(names.split(' ').map(n => [n, 'readonly']));
const node = read('process Buffer URL URLSearchParams console fetch AbortController TextDecoder TextEncoder setTimeout clearTimeout setInterval clearInterval structuredClone');
const browser = read('document window fetch Intl FormData console AbortController Node Event HTMLElement location history sessionStorage localStorage URL URLSearchParams setTimeout clearTimeout requestAnimationFrame matchMedia CustomEvent navigator alert confirm');

export default [
  js.configs.recommended,
  { files: ['app/ui/**/*.mjs', 'app/shared/**/*.mjs'], languageOptions: { globals: browser } },
  { files: ['app/*.mjs', 'app/modules/**/*.mjs', 'scripts/**/*.mjs', 'tests/**/*.mjs', '*.mjs'], languageOptions: { globals: node } },
  // Playwright callbacks (page.evaluate) run in the browser.
  { files: ['tests/**/*.mjs'], languageOptions: { globals: { ...read('document window sessionStorage localStorage getComputedStyle location requestAnimationFrame CustomEvent Event HTMLElement Node navigator FormData matchMedia history') } } },
  { files: ['**/*.mjs'], rules: {
    'no-eval': 'error', 'no-implied-eval': 'error', 'no-new-func': 'error',
    'no-script-url': 'error', 'no-unsafe-finally': 'error',
    'no-restricted-properties': ['error', { property: 'innerHTML' }, { property: 'outerHTML' }]
  } },
  // Security tests submit hostile strings such as javascript: URLs on purpose.
  { files: ['tests/**/*.mjs'], rules: { 'no-script-url': 'off' } }
];

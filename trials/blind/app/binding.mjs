import { run as prior } from './pages.mjs';

export function run(input) {
  if (typeof input !== 'object' || input === null) return null;
  if (Object.getPrototypeOf(input) !== Object.prototype) return null;
  const keys = Reflect.ownKeys(input);
  if (keys.length !== 2 || !keys.includes('pages') || !keys.includes('bound')) return null;
  const { pages, bound } = input;
  if (typeof bound !== 'boolean') return null;
  const base = prior({ pages });
  if (base === null) return null;
  return base + (bound ? 200 : 0);
}

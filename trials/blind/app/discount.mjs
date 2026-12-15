import { run as prior } from './binding.mjs';

export function run(input) {
  if (typeof input !== 'object' || input === null) return null;
  if (Object.getPrototypeOf(input) !== Object.prototype) return null;
  const keys = Reflect.ownKeys(input);
  if (keys.length !== 3 || !keys.includes('pages') || !keys.includes('bound') || !keys.includes('member')) return null;
  const { pages, bound, member } = input;
  if (typeof member !== 'boolean') return null;
  const subtotal = prior({ pages, bound });
  if (subtotal === null) return null;
  return member && subtotal >= 1000 ? subtotal - 100 : subtotal;
}

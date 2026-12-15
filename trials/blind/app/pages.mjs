export function run(input) {
  if (typeof input !== 'object' || input === null) return null;
  if (Object.getPrototypeOf(input) !== Object.prototype) return null;
  const keys = Reflect.ownKeys(input);
  if (keys.length !== 1 || keys[0] !== 'pages') return null;
  const { pages } = input;
  if (!Number.isInteger(pages) || pages < 1 || pages > 500) return null;
  return pages * 10;
}

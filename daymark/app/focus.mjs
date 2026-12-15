export function focus(task, input) {
  if (!isPlainObject(input)) return null;
  const keys = Reflect.ownKeys(input);
  if (keys.length !== 1 || keys[0] !== 'starred' || typeof input.starred !== 'boolean') return null;
  return { ...task, starred: input.starred };
}

function isPlainObject(value) {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

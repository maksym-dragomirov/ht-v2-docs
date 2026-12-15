export function progress(task, input) {
  if (!isPlainObject(task) || !isPlainObject(input)) return null;
  const keys = Reflect.ownKeys(input);
  if (keys.length !== 1 || keys[0] !== 'done' || typeof input.done !== 'boolean') return null;
  return { ...task, done: input.done };
}

function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

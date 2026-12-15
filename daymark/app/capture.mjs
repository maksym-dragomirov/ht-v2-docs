const AREAS = new Set(["Studio", "Home", "Errands"]);
const MAX_TITLE_LENGTH = 80;

function isPlainObject(value) {
  if (value === null || typeof value !== "object") return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function capture(input) {
  if (!isPlainObject(input)) return null;

  const keys = Reflect.ownKeys(input);
  if (keys.length !== 2 || !Object.hasOwn(input, "title") || !Object.hasOwn(input, "area")) {
    return null;
  }

  const { title, area } = input;
  if (typeof title !== "string" || typeof area !== "string" || !AREAS.has(area)) {
    return null;
  }

  const trimmed = title.trim();
  if (trimmed.length < 1 || trimmed.length > MAX_TITLE_LENGTH) return null;

  return { title: trimmed, area };
}

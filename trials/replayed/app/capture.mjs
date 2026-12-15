const areas = new Set(['Studio', 'Home', 'Errands'])

export function capture(input) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) return null
  const proto = Object.getPrototypeOf(input)
  if (proto !== Object.prototype && proto !== null) return null
  const names = Object.getOwnPropertyNames(input)
  if (names.length !== 2 || !Object.hasOwn(input, 'title') || !Object.hasOwn(input, 'area')) return null
  const { title, area } = input
  if (typeof title !== 'string' || typeof area !== 'string') return null
  const trimmed = title.trim()
  if (trimmed.length < 1 || trimmed.length > 80) return null
  if (!areas.has(area)) return null
  return { title: trimmed, area }
}

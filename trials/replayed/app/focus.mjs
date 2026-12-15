function plain(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

export function focus(task, input) {
  if (!plain(input)) return null
  if (Object.getOwnPropertyNames(input).length !== 1) return null
  if (!Object.hasOwn(input, 'starred')) return null
  const { starred } = input
  if (typeof starred !== 'boolean') return null
  return { ...task, starred }
}

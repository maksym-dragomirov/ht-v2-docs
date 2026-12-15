function plain(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

export function progress(task, input) {
  if (!plain(input)) return null
  if (Object.getOwnPropertyNames(input).length !== 1) return null
  if (!Object.hasOwn(input, 'done')) return null
  const { done } = input
  if (typeof done !== 'boolean') return null
  return { ...task, done }
}

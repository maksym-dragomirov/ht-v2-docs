export function quote(input) {
  if (!input || Object.keys(input).length !== 1 ||
      !Number.isInteger(input.size) || input.size < 1 || input.size > 99) {
    return { error: 'Invalid group' };
  }
  return { fits: input.size <= 4 };
}

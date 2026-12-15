export function fields(group) {
  const input = document.createElement('input');
  input.type = 'number';
  input.name = 'pages';
  input.required = true;
  input.min = '1';
  input.max = '500';
  input.step = '1';
  const label = document.createElement('label');
  label.append('Pages', input);
  group.append(label);
}

export function payload(data) {
  return { pages: Number(data.get('pages')) };
}

export function summary(cents) {
  const dollars = Math.floor(cents / 100);
  const rest = String(cents % 100).padStart(2, '0');
  return `$${dollars}.${rest}`;
}

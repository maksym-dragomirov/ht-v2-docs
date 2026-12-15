import { fields as baseFields, payload as basePayload } from './pages-ui.mjs';

export { summary } from './pages-ui.mjs';

export function fields(group) {
  baseFields(group);
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.name = 'bound';
  const label = document.createElement('label');
  label.append(box, 'Binding');
  group.append(label);
}

export function payload(data) {
  return { ...basePayload(data), bound: data.has('bound') };
}

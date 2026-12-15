import { fields as baseFields, payload as basePayload } from './binding-ui.mjs';

export { summary } from './binding-ui.mjs';

export function fields(group) {
  baseFields(group);
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.name = 'member';
  const label = document.createElement('label');
  label.append(box, 'Member');
  group.append(label);
}

export function payload(data) {
  return { ...basePayload(data), member: data.has('member') };
}

// DOM and fetch helpers. Platform-owned (locked). The UI never uses innerHTML/outerHTML (lint
// bans it): every element is built with h(). Inline style *attributes* are blocked by the CSP,
// so `style` takes an object and is applied through the CSSOM.

const BOOL_PROPS = ['checked', 'disabled', 'selected', 'hidden', 'required', 'readOnly', 'multiple'];

/**
 * h('button', { class: 'x', testid: 'save', onclick }, 'Save', child, [more])
 * props: class, testid (-> data-testid), style (object), on<event> (listener), value/checked/
 * disabled/... (properties), anything else an attribute (false/null/undefined skipped, true -> '').
 */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'testid') el.setAttribute('data-testid', value);
    else if (key === 'style') Object.assign(el.style, value);
    else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
    else if (key === 'value') el.value = value;
    else if (BOOL_PROPS.includes(key)) el[key] = Boolean(value);
    else if (key === 'href' && /^\s*(javascript|data|vbscript):/i.test(value)) throw new Error('Unsafe href');
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

export const text = value => document.createTextNode(String(value));

export function clear(el) {
  el.replaceChildren();
  return el;
}

/** Replace the children of el. */
export function mount(el, ...children) {
  clear(el);
  append(el, children);
  return el;
}

// "Working as": the actor lives in sessionStorage and is sent as headers on every request.
export function getActor() {
  const role = sessionStorage.getItem('sc.role') || 'santa';
  const hall = sessionStorage.getItem('sc.hall');
  return { role, hall: hall ? Number(hall) : null };
}

export function setActor(role, hall) {
  sessionStorage.setItem('sc.role', role);
  if (hall) sessionStorage.setItem('sc.hall', String(hall));
  else sessionStorage.removeItem('sc.hall');
}

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

/** fetch JSON with the actor's headers. Returns the parsed body (null for 204); throws ApiError. */
export async function api(path, { method = 'GET', body } = {}) {
  const { role, hall } = getActor();
  const headers = { 'x-role': role };
  if (hall) headers['x-hall'] = String(hall);
  if (body !== undefined) headers['content-type'] = 'application/json';
  let response;
  try {
    response = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'The server cannot be reached');
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, data?.error ?? 'Something went wrong');
  return data;
}

/** An alert element for a failed call; the 403 text never says why. */
export function errorBox(error, testid = 'error') {
  const message = error instanceof ApiError && error.status === 403
    ? 'You cannot do this as the current role.'
    : error?.message ?? 'Something went wrong';
  return h('div', { class: 'note n-err', role: 'alert', testid }, message);
}

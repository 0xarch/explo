import '@m3e/web/loading-indicator';

export const $ = (selector, parent = document) => parent.querySelector(selector);
export const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
export const t = JSON.parse(document.body.dataset.strings);
export const root = document.body.dataset.root;
export const dark = () => getComputedStyle(document.documentElement).colorScheme === "dark";

export function make(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

let timer;
export function notify(message) {
  clearTimeout(timer);
  $("#toast").textContent = message;
  timer = setTimeout(() => $("#toast").textContent = "", 2200);
}

export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    notify(t.copied);
  } catch {
    notify(t.failed);
  }
}

export async function fetchText(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(String(response.status));
  return response.text();
}

// Keep instant loads quiet. A failed batch stays in place for an explicit retry.
export async function loading(marker, signal, task) {
  marker.classList.add('load-status');
  marker.setAttribute('role','status');
  marker.replaceChildren();
  const timer = setTimeout(() => {
    if (signal.aborted) return;
    const label = make('span',t.loading);
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) marker.append(label);
    else {
      const indicator = make('m3e-loading-indicator');
      indicator.setAttribute('aria-hidden','true');
      marker.append(indicator,label);
    }
  },200);
  try {
    return await task();
  } finally {
    clearTimeout(timer);
    marker.replaceChildren();
  }
}

export function retry(marker, action) {
  const button = make('button',t.retry);
  button.onclick = action;
  marker.replaceChildren(t.error,button);
}

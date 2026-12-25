import { $, all, t } from './ui.js';
import { presets } from '../lib/presets.js';

const html = document.documentElement;
const live = $('#live-colors');
const reset = $('#reset-palette');
const hero = $('.swatches [value=hero]');
const custom = $('#custom-color');
const colors = all('.swatches button,#auto-color');
const schemes = all('#schemes button');
const choices = {};
const samples = new Map();
const moduleURL = new URL('explo-colors.js',import.meta.url);

try {
  const color = localStorage.getItem('explo.color');
  const scheme = localStorage.getItem('explo.scheme');
  if (colors.some(b => b.value === color) || /^#[\da-f]{6}$/i.test(color)) choices.color = color;
  if (schemes.some(b => b.value === scheme)) choices.scheme = scheme;
} catch {}

function sample(src) {
  if (!src || src === '#') return null;
  if (!samples.has(src)) {
    const result = import(moduleURL.href).then(m => m.imageSeed(src)).catch(() => {
      // A blocked cross-origin read must not affect the displayed artwork.
      samples.delete(src);
      return null;
    });
    samples.set(src,result);
  }
  return samples.get(src);
}

export async function previewHero() {
  if (hero.style.length) return;
  const seed = await sample(document.body.dataset.hero);
  if (!seed) return;
  const { tones } = await import(moduleURL.href);
  hero.style.cssText = tones(seed).slice(1,-1);
}

function setPicker(seed) {
  custom.value = seed;
  custom.parentElement.style.setProperty('--custom',seed);
}

function sync(color,scheme) {
  html.dataset.color = color;
  html.dataset.scheme = scheme;
  reset.disabled = !choices.color && !choices.scheme;
  for (const button of colors) button.setAttribute('aria-pressed',String(button.value === color));
  for (const button of schemes) {
    const active = button.value === scheme;
    button.setAttribute('aria-pressed',String(active));
    if (active) $('#scheme-name').textContent = button.textContent;
  }
  const hex = color.startsWith('#');
  setPicker(hex ? color : presets[color] || presets.iris);
  custom.parentElement.classList.toggle('selected',hex);
  custom.nextElementSibling.textContent = hex ? color.toUpperCase() : t.customColor;
  $('#palette-source').textContent = t.palette;
}

// A late image decode must never recolor a different article or a manual choice.
let revision = 0;
export async function applyPalette() {
  const current = ++revision;
  const page = $('#main').dataset;
  const color = choices.color || page.color;
  const scheme = choices.scheme || page.scheme;
  sync(color,scheme);
  live.textContent = '';
  const image = color === 'auto' || color === 'hero';
  // The document already contains the page's CSS and its named alternatives.
  if (!image && scheme === page.scheme && (!color.startsWith('#') || color === page.color)) return;
  const module = await import(moduleURL.href).catch(() => null);
  if (!module || current !== revision) return;
  let seed = presets[color] || color;
  if (image) {
    const cover = color === 'auto' && $('#main[data-kind="post"] .post-hero > img.cover');
    seed = cover && await sample(cover.getAttribute('src'));
    if (current !== revision) return;
    const fromCover = !!seed;
    if (!seed) seed = await sample(document.body.dataset.hero);
    if (current !== revision) return;
    setPicker(seed || presets.iris);
    $('#palette-source').textContent = fromCover ? t.coverColors : seed ? t.heroColors : t.fallbackColor;
  }
  live.textContent = ':root[data-color]' + module.tones(seed || presets.iris,scheme);
}

function choose(key,value) {
  choices[key] = value;
  try { localStorage.setItem('explo.' + key,value); } catch {}
  applyPalette();
}
for (const button of colors) button.onclick = () => choose('color',button.value);
for (const button of schemes) button.onclick = () => choose('scheme',button.value);
custom.oninput = () => choose('color',custom.value);
reset.onclick = () => {
  for (const key of ['color','scheme']) {
    delete choices[key];
    try { localStorage.removeItem('explo.' + key); } catch {}
  }
  applyPalette();
};

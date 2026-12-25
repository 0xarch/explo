import '@m3e/web/core';
import { $, all, t, make, dark } from './ui.js';
import { setupSearch } from './search.js';
import { setupReader } from './reader.js';
import { setupNavigation } from './navigation.js';
import { setupFeed } from './feed.js';
import { setupPjax } from './pjax.js';

const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
const navigation = setupNavigation();
const system = matchMedia('(prefers-color-scheme:dark)');
const mode = $('#mode');
function sync() {
  const night = dark();
  mode.title = night ? t.toLight : t.toDark;
  mode.setAttribute('aria-checked',String(night));
  $('#mode-label').textContent = night ? t.dark : t.light;
  for (const group of all('[data-key]')) {
    const selected = html.dataset[group.dataset.key] || '18';
    for (const button of all('button',group)) button.setAttribute('aria-pressed',String(button.value === selected));
  }
}
function setPreference(key,value) {
  html.dataset[key] = value;
  try {
    if (key === 'mode' && value === 'system' && mode.dataset.default === 'system') localStorage.removeItem('explo.mode');
    else localStorage.setItem('explo.' + key,value);
  } catch {}
  sync();
}
function chooseMode(night) {
  setPreference('mode',night === system.matches ? 'system' : night ? 'dark' : 'light');
}
// An override may have caught up with the OS while the site was closed.
if (html.dataset.mode !== 'system' && dark() === system.matches && mode.dataset.default === 'system') chooseMode(system.matches);
else sync();
mode.onclick = () => chooseMode(!dark());
system.addEventListener('change',() => setPreference('mode','system'));
for (const button of all('[data-key] button')) {
  button.onclick = () => setPreference(button.parentElement.dataset.key,button.value);
}
const palette = $('[data-open="appearance"]');
const appearance = $('#appearance');
function positionAppearance() {
  if (!appearance.open || !matchMedia('(orientation:landscape)').matches) return;
  const anchor = (palette.getClientRects().length ? palette : $('#hamburger')).getBoundingClientRect();
  const left = Math.min(anchor.right + 16,innerWidth - appearance.offsetWidth - 12);
  const top = Math.min(anchor.bottom - appearance.offsetHeight,innerHeight - appearance.offsetHeight - 12);
  appearance.style.setProperty('--left',Math.max(12,left) + 'px');
  appearance.style.setProperty('--top',Math.max(12,top) + 'px');
}
palette.onclick = () => {
  appearance.showModal();
  palette.setAttribute('aria-expanded','true');
  positionAppearance();
};
appearance.onclose = () => palette.setAttribute('aria-expanded','false');
window.addEventListener('resize',positionAppearance);
new ResizeObserver(positionAppearance).observe(appearance);
for (const dialog of all('dialog:not(#drawer)')) {
  $('[data-close]',dialog).onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  };
}
if ($('#search')) setupSearch($('#search'));

const back = $('#top');
let progress;
function scrollState() {
  back.hidden = scrollY < 400;
  if (progress) {
    const distance = Math.max(1,html.scrollHeight - innerHeight);
    progress.style.transform = 'scaleX(' + Math.min(1,scrollY / distance) + ')';
  }
}
back.onclick = () => scrollTo({ top:0, behavior:reduced.matches ? 'instant' : 'smooth' });
window.addEventListener('scroll',scrollState,{ passive:true });
new ResizeObserver(scrollState).observe(document.body);

function ripple(host) {
  if (reduced.matches || $('m3e-ripple',host)) return;
  const effect = make('m3e-ripple');
  host.append(effect);
  effect.attach(host);
}
function mount(signal) {
  navigation.pageChanged();
  all('.pill,.card,.switches button,.types button,.find,.chips a,.chips button').forEach(ripple);
  progress = $('#progress');
  scrollState();
  if ($('.cards')) return setupFeed(signal,ripple);
  if ($('.reading')) return setupReader($('.reading .prose'),signal);
}
setupPjax(mount,navigation.close,reduced);

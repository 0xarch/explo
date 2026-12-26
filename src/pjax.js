import { $, all, fetchText, root } from './ui.js';

const pageMeta = 'meta[name]:not([name=viewport],[data-variant]), meta[property], link[rel=canonical], script[type="application/ld+json"]';
function syncShell(next,{ owner, open }) {
  document.title = next.title;
  $('#page-colors').textContent = $('#page-colors',next)?.textContent || '';
  for (const node of all(pageMeta,document.head)) node.remove();
  document.head.append(...all(pageMeta,next.head));
  const katex = $('link[data-reader]',next);
  if (katex && !$('link[data-reader]')) document.head.append(katex);
  function select(control,current) {
    if (current) control.setAttribute('aria-current','page');
    else control.removeAttribute('aria-current');
  }
  all('.destinations nav > *').forEach((control,i) => select(control,i === owner));
  const rail = $('#rail');
  const route = next.body.dataset.route;
  for (const link of all('.panel > a,.panel details > a,.term > a',rail)) {
    const selected = link.getAttribute('href') === route;
    select(link,selected);
    if (link.parentElement.classList.contains('term')) {
      const button = link.nextElementSibling;
      button.setAttribute('aria-expanded',String(selected));
      button.nextElementSibling.inert = !selected;
    }
  }
  // When a chapter belongs to multiple groups, keep the reader's chosen group.
  const preferred = $('.panel details[open][data-doc-category] > a[aria-current]',rail)?.parentElement;
  all('.panel details',rail).forEach((group,i) => {
    group.open = preferred && preferred.parentElement === group.parentElement ? group === preferred : open.includes(i);
  });
}

function anchor() {
  if (!location.hash) return true;
  try {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    target?.scrollIntoView();
    return !!target;
  } catch { return true; }
}

// A slow page can occupy every connection to the origin. Suspend its work
// before requesting HTML, keeping the visible page usable if the reader stays.
function createPage() {
  const lifetime = new AbortController();
  let transfers = new AbortController();
  let paused, resume;
  const sources = [];
  function pause() {
    if (paused) return;
    paused = new Promise(resolve => { resume = resolve; });
    transfers.abort();
    for (const image of all('#main img')) {
      if (image.complete) continue;
      const picture = image.closest('picture');
      const nodes = picture ? all('source,img',picture) : [image];
      for (const node of nodes) for (const attr of ['srcset','src']) {
        if (!node.hasAttribute(attr)) continue;
        sources.push([node,attr,node.getAttribute(attr)]);
        node.removeAttribute(attr);
      }
    }
  }
  function stay() {
    if (!paused) return;
    for (const [node,attr,value] of sources) node.setAttribute(attr,value);
    sources.length = 0;
    transfers = new AbortController();
    paused = null;
    resume();
  }
  function abort() {
    lifetime.abort();
    transfers.abort();
    resume?.();
  }
  async function loadText(url) {
    for (;;) {
      lifetime.signal.throwIfAborted();
      if (paused) { await paused; continue; }
      const { signal } = transfers;
      try { return await fetchText(url,signal); }
      catch (error) { if (!signal.aborted) throw error; }
    }
  }
  return { signal:lifetime.signal, loadText, pause, stay, abort };
}

export function setupPjax(mount,closeMenu,reduced) {
  let page = createPage();
  function show(mounted,restore) {
    const ready = mounted.ready = Promise.resolve(mount(mounted));
    if (restore != null) scrollTo(0,restore);
    else if (anchor()) return;
    const y = scrollY;
    Promise.resolve(ready).then(() => {
      if (mounted.signal.aborted || y !== scrollY) return;
      if (restore != null) scrollTo(0,restore);
      else anchor();
    });
  }
  show(page);
  if (document.body.dataset.pjax !== 'true' || !window.fetch || !history.pushState) return;

  // Every history entry, including a fragment, owns its scroll position.
  let current = location.pathname + location.search;
  let sequence = Date.now();
  let key = sequence;
  const positions = new Map();
  history.replaceState({ ...history.state, explo:key },'');
  history.scrollRestoration = 'manual';
  let request;
  let transition;
  async function visit(url,pop = false) {
    request?.abort();
    if (transition) {
      // Navigating back before the first frame rejects the skipped animation's ready promise.
      transition.ready.catch(() => {});
      transition.skipTransition();
    }
    request = new AbortController();
    const { signal } = request;
    const destination = pop ? history.state?.explo : undefined;
    const restore = positions.get(destination);
    positions.set(key,scrollY);
    for (const dialog of all('dialog[open]:not(#drawer)')) dialog.close();
    if ($('#drawer').open) closeMenu();
    if (pop && current === url.pathname + url.search) {
      page.stay();
      if (restore != null) scrollTo(0,restore);
      else if (url.hash) anchor();
      else scrollTo(0,0);
      key = destination ?? ++sequence;
      if (destination == null) history.replaceState({ ...history.state, explo:key },'');
      document.body.removeAttribute('aria-busy');
      return;
    }
    document.body.setAttribute('aria-busy','true');
    page.pause();
    try {
      const timeout = setTimeout(() => {
        if (!signal.aborted) {
          request.abort();
          location.assign(url.href);
        }
      },15000);
      const variant = new URL(url);
      variant.pathname = variant.pathname.replace(/\/(?:index\.html)?$/, '') + '/pjax.html';
      let next;
      try {
        const response = await fetch(variant,{ signal, priority:'high', redirect:'error', headers:{ Accept:'text/html' } });
        if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) throw Error('HTML unavailable');
        next = new DOMParser().parseFromString(await response.text(),'text/html');
      } finally { clearTimeout(timeout); }
      const main = $('body > #main[data-kind][data-color][data-scheme]',next);
      const { route, navigation } = next.body.dataset;
      if (!main || !route || !navigation || next.body.dataset.root !== root || next.body.hasAttribute('data-full-load') ||
          next.documentElement.lang !== document.documentElement.lang || $('script:not([type="application/json"])',main)) throw Error('Full load required');
      const target = new URL(route,location.origin);
      if (target.origin !== location.origin || !target.pathname.startsWith(root) ||
          decodeURI(target.pathname.replace(/\/$/, '') + '/pjax.html') !== decodeURI(variant.pathname)) throw Error('Unexpected route');
      target.search = url.search;
      target.hash = url.hash;
      const selection = JSON.parse(navigation);
      if (!Number.isInteger(selection.owner) || !Array.isArray(selection.open)) throw Error('Invalid navigation');
      const swap = () => {
        if (signal.aborted) return;
        page.abort();
        page = createPage();
        key = destination ?? ++sequence;
        if (pop) history.replaceState({ ...history.state, explo:key },'',target);
        else history.pushState({ explo:key },'',target);
        current = target.pathname + target.search;
        syncShell(next,selection);
        $('#main').replaceWith(main);
        main.focus({ preventScroll:true });
        if (restore == null) scrollTo(0,0);
        show(page,restore);
        if (!reduced.matches) main.classList.add('arriving');
      };
      if (signal.aborted) return;
      if (!reduced.matches && document.startViewTransition) {
        const old = $('#main');
        old.classList.add('leaving');
        transition = document.startViewTransition(swap);
        await transition.updateCallbackDone.finally(() => old.classList.remove('leaving'));
      } else swap();
    } catch {
      if (!signal.aborted) location.assign(url.href);
    } finally {
      if (!signal.aborted) document.body.removeAttribute('aria-busy');
    }
  }
  document.addEventListener('click',event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest('a[href]');
    if (!(link instanceof HTMLAnchorElement) || link.matches('[download],[data-no-pjax],[rel~=external],[target]:not([target="_self"])') || link.isContentEditable) return;
    const url = new URL(link.href,location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith(root) || !/\/$|\/index\.html$|\/[^/.]+$/.test(url.pathname)) return;
    if (url.pathname + url.search === current) {
      request?.abort();
      page.stay();
      document.body.removeAttribute('aria-busy');
      if (link.closest('dialog,#rail')) {
        for (const dialog of all('dialog[open]:not(#drawer)')) dialog.close();
        closeMenu();
      }
      event.preventDefault();
      if (url.hash || link.getAttribute('href').startsWith('#')) {
        if (url.href !== location.href) {
          positions.set(key,scrollY);
          key = ++sequence;
          history.pushState({ ...history.state, explo:key },'',url);
        }
        if (!url.hash) scrollTo(0,0);
        else if (!anchor()) {
          const mounted = page;
          const y = scrollY;
          mounted.ready.then(() => {
            if (!mounted.signal.aborted && y === scrollY) anchor();
          });
        }
        return;
      }
      if (location.hash) {
        positions.set(key,scrollY);
        key = ++sequence;
        history.pushState({ explo:key },'',url);
      }
      scrollTo(0,0);
      return;
    }
    event.preventDefault();
    visit(url);
  });
  window.addEventListener('popstate',() => visit(new URL(location.href),true));
}

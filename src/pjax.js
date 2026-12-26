import { $, all, fetchText, root } from './ui.js';

const pageMeta = 'meta[name]:not([name=viewport]), meta[property], link[rel=canonical], script[type="application/ld+json"]';
function syncShell(next) {
  document.title = next.title;
  $('#site-colors').textContent = $('#site-colors',next).textContent;
  for (const node of all(pageMeta,document.head)) node.remove();
  document.head.append(...all(pageMeta,next.head));
  const katex = $('link[data-reader]',next);
  if (katex && !$('link[data-reader]')) document.head.append(katex);
  const controls = '.destinations nav > *';
  const incoming = all(controls,next);
  all(controls).forEach((control,i) => {
    if (incoming[i]?.hasAttribute('aria-current')) control.setAttribute('aria-current','page');
    else control.removeAttribute('aria-current');
  });
  // Update the open groups without replacing the panel scroll hosts or drawer buttons.
  for (const panel of all('#rail .panel')) {
    const items = next.getElementById(panel.id);
    if (!items) continue;
    // A chapter may belong to several groups. Stay in the one the reader opened.
    const category = $('details[open][data-doc-category]',panel)?.dataset.docCategory;
    if (category) {
      const group = all('details[data-doc-category]',items).find(el => el.dataset.docCategory === category);
      if (group?.querySelector('[aria-current]')) group.open = true;
    }
    panel.replaceChildren($('.line',panel),...all(':scope > :not(.line)',items));
  }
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
    const ready = mount(mounted);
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

  // Hash-only entries belong to the same document. Keep the last scroll
  // offset for each full navigation even if the user presses Back mid-fetch.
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
      if (url.hash) anchor();
      else scrollTo(0,restore || 0);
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
      let target, next;
      try {
        const response = await fetch(url,{ signal, priority:'high', headers:{ Accept:'text/html' } });
        if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) throw Error('HTML unavailable');
        target = new URL(response.url);
        if (target.origin !== location.origin || !target.pathname.startsWith(root)) throw Error('Outside this site');
        target.hash = url.hash;
        next = new DOMParser().parseFromString(await response.text(),'text/html');
      } finally { clearTimeout(timeout); }
      const main = $('#main[data-kind]',next);
      // DOMParser expands noscript markup into nodes, duplicating the IDs of
      // headings and footnotes that the reader loads from later segments.
      if (main) for (const node of all('noscript',main)) node.remove();
      if (!main || next.body.dataset.root !== root || next.body.dataset.pjax !== 'true' ||
          next.documentElement.lang !== document.documentElement.lang || $('script:not([type="application/json"])',main)) throw Error('Full load required');
      const swap = () => {
        if (signal.aborted) return;
        page.abort();
        page = createPage();
        key = destination ?? ++sequence;
        if (pop) history.replaceState({ ...history.state, explo:key },'',target);
        else history.pushState({ explo:key },'',target);
        current = target.pathname + target.search;
        syncShell(next);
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
    if (url.origin !== location.origin || !url.pathname.startsWith(root) || !/\/$|\.html?$|\/[^/.]+$/i.test(url.pathname)) return;
    if (url.pathname + url.search === current) {
      request?.abort();
      page.stay();
      document.body.removeAttribute('aria-busy');
      if (link.closest('dialog,#rail')) {
        for (const dialog of all('dialog[open]:not(#drawer)')) dialog.close();
        closeMenu();
      }
      if (url.hash || link.getAttribute('href').startsWith('#')) return;
      event.preventDefault();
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

import { $, all } from './ui.js';

export function setupNavigation() {
  const drawer = $('#drawer');
  const rail = $('#rail');
  const main = $('.destinations');
  const hamburger = $('#hamburger');
  const compact = matchMedia('(max-width:839px)');
  const wide = matchMedia('(min-width:1200px)');
  const host = $('.panel-host',rail);
  const destinations = $('nav',main);
  const hoverDelay = 200;
  const triggers = all('[data-panel]',rail);
  const panel = button => document.getElementById(button.getAttribute('aria-controls'));
  let active, owner, timer;

  // Hover affects only the painted panel. Only the route can reserve layout space.
  function select(button, focus = false) {
    clearTimeout(timer);
    main.inert = compact.matches && !!button;
    if (button === active && !focus) return;
    const old = active;
    active = button;
    for (const item of triggers) {
      item.setAttribute('aria-expanded',String(item === active));
      const content = panel(item);
      content.inert = item !== active;
      // Keep the outgoing contents painted until the shared surface slides away.
      if (active) content.classList.toggle('shown',item === active);
    }
    rail.classList.toggle('expanded',!!active);
    if (!focus) return;
    if (!active) old?.focus({ preventScroll:true });
    else {
      const target = panel(active);
      const first = compact.matches ? $('.return',target) : $('details[open] [aria-current],:scope > [aria-current],.term > [aria-current]',target) || $('summary,a',target);
      if (compact.matches) target.scrollTop = 0;
      first?.focus({ preventScroll:compact.matches });
    }
  }
  function restore() { select(owner); }
  function close() {
    if (drawer.open) drawer.close();
    hamburger.setAttribute('aria-expanded','false');
    restore();
  }
  function archiveAnchor() {
    if ($('#main').dataset.kind !== 'archive' || !/^#\d{4}$/.test(location.hash)) return;
    const year = $('details[data-year="' + location.hash.slice(1) + '"]',rail);
    if (year) year.open = true;
  }
  window.addEventListener('hashchange',archiveAnchor);
  function pageChanged() {
    owner = wide.matches ? triggers.find(button => button.hasAttribute('aria-current')) : null;
    document.body.classList.toggle('expanded',!!owner);
    close();
    archiveAnchor();
    for (const current of all('.panel [aria-current]',rail)) {
      const group = current.closest('details');
      if (group?.hasAttribute('data-doc-category') && !group.open) continue;
      if (group) group.open = true;
      const parent = current.closest('.panel');
      if (current.offsetTop < parent.scrollTop || current.offsetTop > parent.scrollTop + parent.clientHeight - 60) {
        parent.scrollTop = current.offsetTop - parent.clientHeight / 3;
      }
    }
  }
  function resize() {
    if (compact.matches) drawer.append(rail);
    else drawer.after(rail);
    pageChanged();
  }
  function dismiss() {
    const old = active;
    restore();
    old?.focus({ preventScroll:true });
  }
  hamburger.onclick = () => {
    drawer.showModal();
    hamburger.setAttribute('aria-expanded','true');
  };
  drawer.oncancel = event => {
    event.preventDefault();
    if (active) select(null,true);
    else close();
  };
  drawer.onclick = event => {
    if (event.target === drawer && event.clientX >= drawer.getBoundingClientRect().right) close();
  };
  rail.addEventListener('click',event => {
    const button = event.target.closest('.term > button');
    if (!button) return;
    const expand = button.getAttribute('aria-expanded') !== 'true';
    for (const other of all('.term > button',button.closest('.panel'))) {
      const open = expand && other === button;
      other.setAttribute('aria-expanded',String(open));
      other.nextElementSibling.inert = !open;
    }
  });
  function cancelHover() { clearTimeout(timer); }
  function leave(event) {
    if (compact.matches || event.pointerType !== 'mouse') return;
    cancelHover();
    timer = setTimeout(() => {
      if (host.matches(':hover') || destinations.matches(':hover') || $(':focus-visible',host)) return;
      restore();
    },hoverDelay);
  }
  for (const item of all('nav > a,nav > button',main)) {
    item.onpointerenter = event => {
      if (compact.matches || event.pointerType !== 'mouse') return;
      cancelHover();
      const target = item.dataset.panel ? item : owner;
      if (target === active) return;
      timer = setTimeout(() => {
        if (item.matches(':hover') && !compact.matches) select(target);
      },hoverDelay);
    };
    item.onpointerleave = cancelHover;
  }
  rail.onpointerleave = destinations.onpointerleave = host.onpointerleave = leave;
  host.onpointerenter = destinations.onpointerenter = cancelHover;
  for (const button of triggers) {
    button.onclick = event => {
      const keyboard = event.detail === 0;
      if (active === button && !keyboard && event.pointerType !== 'mouse') dismiss();
      else select(button,compact.matches || keyboard);
    };
    button.onkeydown = event => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        select(button,true);
      }
    };
  }
  for (const button of all('.return',rail)) button.onclick = () => select(null,true);
  for (const button of all('[data-close]',rail)) button.onclick = close;
  document.addEventListener('keydown',event => {
    if (!active || $('dialog[open]')) return;
    if (event.key === 'Escape' || event.key === 'ArrowLeft' && panel(active).contains(event.target)) {
      event.preventDefault();
      dismiss();
    }
  });
  for (const type of ['pointerdown','focusin']) document.addEventListener(type,event => {
    if (!compact.matches && !rail.contains(event.target)) restore();
  });
  for (const media of [compact,wide]) media.addEventListener('change',resize);
  if (compact.matches) drawer.append(rail);
  return { pageChanged, close };
}

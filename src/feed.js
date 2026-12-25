import { $, all, t, make, fetchText, loading, retry, root } from './ui.js';

export function setupFeed(signal, hydrate) {
  const cards = $('#feed');
  const list = all('.card',cards);
  const view = $('#view');
  if (!view) return;
  const categories = all('#category button');
  const types = all('#type button');
  const orders = all('#order button');
  const pan = $('.pan');
  const end = make('div');
  end.className = 'load-status';
  cards.append(end);
  const saved = history.state?.feed;
  const landscape = matchMedia('(orientation:landscape)');
  let type = saved?.type || 'all';
  let rows = !!saved?.rows;
  let next = cards.dataset.next;
  let batch = Number(cards.dataset.batch);
  let visible = [], pending, failed = false, frame, scrollFrame;
  let category = categories.find(button => button.value === saved?.category)?.value || '';
  let order = saved?.order || 'desc';
  function remember() {
    if (signal.aborted) return;
    const feed = { type, category, order, rows, batch, x:cards.scrollLeft };
    history.replaceState({ ...history.state, feed },'');
  }

  function controls() {
    if (!pan) return;
    const limit = cards.scrollWidth - cards.clientWidth;
    pan.hidden = !cards.classList.contains('horizontal') || limit <= 1;
    pan.firstElementChild.disabled = cards.scrollLeft < 1;
    pan.lastElementChild.disabled = cards.scrollLeft >= limit - 1;
  }
  function measure() {
    const horizontal = !!pan && !rows && landscape.matches;
    cards.classList.toggle('horizontal',horizontal);
    cards.classList.toggle('measured',!horizontal && !rows);
    if (horizontal) cards.tabIndex = 0;
    else cards.removeAttribute('tabindex');
    if (horizontal) {
      // Each row grows independently along the horizontal scroll axis. Grid
      // coordinates keep source order intact for tab and screen reader users.
      const width = cards.clientWidth;
      const lanes = Math.min(visible.length || 1,innerHeight >= 1240 ? 3 : innerHeight >= 700 ? 2 : 1);
      const base = Math.min(420,Math.max(310,width * .22));
      const cursor = Array(lanes).fill(1);
      cards.style.setProperty('--lanes',lanes);
      for (const card of visible) {
        const lane = cursor.indexOf(Math.min(...cursor));
        const length = $('h3',card).textContent.length * 2 + $('p',card).textContent.length;
        const preferred = base + Math.min(170,length * .95) + ($('img',card) ? 126 : 0);
        const span = Math.ceil((Math.min(width - 24,preferred) + 16) / 4);
        card.style.setProperty('--lane',lane + 1);
        card.style.setProperty('--column',cursor[lane] + ' / span ' + span);
        cursor[lane] += span;
      }
      end.style.setProperty('--column',Math.max(...cursor) + ' / span 48');
    } else if (!rows) {
      const sizes = visible.map(card => card.offsetHeight);
      visible.forEach((card,i) => card.style.setProperty('--span',Math.ceil((sizes[i]+16)/4)));
    }
    controls();
  }
  function schedule() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  }
  const sizes = new ResizeObserver(schedule);
  sizes.observe(cards);
  list.forEach(card => sizes.observe(card));
  window.addEventListener('resize',schedule,{ signal });
  if (pan) {
    const move = direction => cards.scrollBy({ left:direction * cards.clientWidth * .8,
      behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' });
    pan.firstElementChild.onclick = () => move(-1);
    pan.lastElementChild.onclick = () => move(1);
    cards.addEventListener('wheel',event => {
      // Leave zoom, horizontal gestures and scrolling past either edge to the browser.
      if (!cards.classList.contains('horizontal') || !event.cancelable || event.defaultPrevented ||
          event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.deltaX || !event.deltaY) return;
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? cards.clientWidth :
        event.deltaMode === WheelEvent.DOM_DELTA_LINE ? parseFloat(getComputedStyle(cards).lineHeight) : 1;
      const before = cards.scrollLeft;
      cards.scrollLeft += event.deltaY * unit;
      if (cards.scrollLeft !== before) event.preventDefault();
    },{ passive:false,signal });
    cards.addEventListener('keydown',event => {
      if (!cards.classList.contains('horizontal') || !['ArrowRight','ArrowLeft'].includes(event.key)) return;
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
    },{ signal });
    cards.addEventListener('scroll',() => {
      controls();
      cancelAnimationFrame(scrollFrame);
      scrollFrame = requestAnimationFrame(remember);
    },{ passive:true,signal });
  }

  function render(reorder = false) {
    const sorted = order === 'asc' ? [...list].sort((a,b) => a.dataset.date - b.dataset.date) : list;
    if (reorder) end.before(...sorted);
    visible = sorted.filter(card => {
      card.hidden = (type !== 'all' && type !== card.dataset.type) ||
        !!category && !JSON.parse(card.dataset.categories).includes(category);
      return !card.hidden;
    });
    $('#empty').hidden = !!visible.length || !!next;
    end.hidden = !next;
    for (const button of types) button.setAttribute('aria-pressed',String(type === button.value));
    for (const button of categories) button.setAttribute('aria-pressed',String(category === button.value));
    for (const button of orders) button.setAttribute('aria-pressed',String(order === button.value));
    cards.classList.toggle('rows',rows);
    view.setAttribute('aria-pressed',String(rows));
    view.setAttribute('aria-label',rows ? t.grid : t.rows);
    measure();
    remember();
  }
  const filtered = () => type !== 'all' || category || order === 'asc';
  function moreButton() {
    const button = make('button',t.loadMore);
    button.onclick = load;
    end.replaceChildren(button);
  }
  async function append() {
    do {
      const url = new URL(next,location.href);
      if (url.origin !== location.origin || !url.pathname.startsWith(root)) throw Error('Invalid continuation');
      const html = await loading(end,signal,() => fetchText(url,signal));
      if (signal.aborted) return;
      const doc = new DOMParser().parseFromString(html,'text/html');
      const feed = $('#main[data-kind="index"] #feed',doc);
      if (!feed || doc.body.dataset.root !== root || Number(feed.dataset.batch) !== batch + 1) throw Error('Missing feed');
      const incoming = all(':scope > a.card',feed);
      if (!incoming.length) throw Error('Empty feed');
      end.before(...incoming);
      for (const card of incoming) {
        sizes.observe(card);
        hydrate(card);
      }
      list.push(...incoming);
      batch++;
      next = feed.dataset.next;
      render(order === 'asc');
    } while (next && (filtered() || batch < saved?.batch));
    if (next) moreButton();
  }
  function load() {
    if (!next || pending || signal.aborted) return pending;
    failed = false;
    edge?.unobserve(end);
    pending = append().catch(() => {
      if (signal.aborted) return;
      failed = true;
      retry(end,load);
    }).finally(() => {
      pending = null;
      if (!signal.aborted && next && !failed) edge?.observe(end);
    });
    return pending;
  }
  const edge = window.IntersectionObserver && new IntersectionObserver(entries => {
    if (!failed && entries.some(entry => entry.isIntersecting)) load();
  },{ rootMargin:'180px', scrollMargin:'100px' });
  signal.addEventListener('abort',() => {
    edge?.disconnect();
    sizes.disconnect();
    cancelAnimationFrame(frame);
    cancelAnimationFrame(scrollFrame);
  });
  function update(reorder = false) {
    cards.scrollLeft = 0;
    render(reorder);
    if (filtered()) load();
  }
  for (const button of types) button.onclick = () => {
    type = button.value;
    update();
  };
  for (const button of categories) button.onclick = () => {
    category = category === button.value ? '' : button.value;
    update();
  };
  for (const button of orders) button.onclick = () => {
    if (button.value === order) return;
    order = button.value;
    update(true);
  };
  view.onclick = () => { rows = !rows; update(); };
  render(order === 'asc');
  if (next) {
    moreButton();
    edge?.observe(end);
  }
  const restore = filtered() || batch < saved?.batch ? load() : null;
  return Promise.resolve(restore).then(() => {
    if (!signal.aborted && saved?.x) cards.scrollLeft = saved.x;
  });
}

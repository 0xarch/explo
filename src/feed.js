import { $, all, t, make, loading, retry, root } from './ui.js';

// Ease each wheel notch independently. Overlapping steps add their motion
// without restarting the previous step or rounding away small deltas.
function wheelPan(cards, signal) {
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const bar = $('.bar');
  const steps = [];
  let frame, target;
  function stop() {
    cancelAnimationFrame(frame);
    steps.length = 0;
  }
  function tick(now) {
    let x = target;
    for (let i = steps.length - 1; i >= 0; i--) {
      const step = steps[i];
      const t = Math.max(0,(now - step.start) / step.duration);
      if (t >= 1) steps.splice(i,1);
      else x -= step.distance * (1 - t) ** 2 * (1 + 2 * t);
    }
    cards.scrollLeft = x;
    if (steps.length) frame = requestAnimationFrame(tick);
  }
  cards.addEventListener('wheel',event => {
    if (!cards.classList.contains('horizontal') || !event.cancelable || event.defaultPrevented ||
        event.ctrlKey || event.metaKey || event.altKey) return;
    const mode = event.deltaMode;
    const limit = cards.scrollWidth - cards.clientWidth;
    if (event.deltaX || event.shiftKey) {
      stop();
      // Keep native trackpad momentum inside the feed. At an edge, an
      // outward horizontal swipe can otherwise navigate browser history.
      if (limit <= 1 || (!event.shiftKey && Math.abs(event.deltaX) < Math.abs(event.deltaY))) return;
      const dx = event.deltaX || event.deltaY;
      if ((dx < 0 && cards.scrollLeft < 1) || (dx > 0 && cards.scrollLeft >= limit - 1)) event.preventDefault();
      return;
    }
    if (!event.deltaY || limit <= 1) return;
    // Keep vertical scrolling native until both edges clear the viewport
    // and the sticky toolbar. A large notch can skip that interval entirely.
    const box = cards.getBoundingClientRect();
    const top = bar.offsetHeight;
    const bottom = document.documentElement.clientHeight;
    const inView = box.top >= top - 1 && box.bottom <= bottom + 1;
    const unit = mode === WheelEvent.DOM_DELTA_PAGE ? (inView ? cards.clientWidth : bottom) :
      mode === WheelEvent.DOM_DELTA_LINE ? parseFloat(getComputedStyle(cards).lineHeight) : 1;
    const delta = event.deltaY * unit;
    if (!inView) {
      stop();
      const down = delta > 0;
      const near = down ? box.bottom - bottom : top - box.top;
      const far = down ? box.top - top : bottom - box.bottom;
      const canPan = down ? cards.scrollLeft < limit - 1 : cards.scrollLeft > 1;
      if (canPan && near > 0 && far >= near && Math.abs(delta) > far) {
        event.preventDefault();
        scrollBy(0,(down ? 1 : -1) * Math.ceil(near));
      }
      return;
    }
    if (steps.length && steps[0].distance * delta < 0) stop();
    const start = steps.length ? target : cards.scrollLeft;
    target = Math.max(0,Math.min(limit,start + delta));
    // Let the page scroll out of the feed once the last step reaches an edge.
    if (target === start && Math.abs(cards.scrollLeft - target) < 1) return;
    event.preventDefault();
    if (target === start) return;
    if (reduced.matches) {
      cards.scrollLeft = target;
      return;
    }
    if (!steps.length) frame = requestAnimationFrame(tick);
    steps.push({ distance:target - start, start:performance.now(), duration:Math.min(220,90 + Math.abs(delta)) });
  },{ passive:false,signal });
  cards.addEventListener('pointerdown',stop,{ signal });
  reduced.addEventListener('change',stop,{ signal });
  signal.addEventListener('abort',stop,{ once:true });
  return stop;
}

export function setupFeed({ signal, loadText }, hydrate) {
  const cards = $('#feed');
  const list = all('.card',cards);
  const view = $('#view');
  if (!view) return;
  const categories = all('#category button');
  const types = all('#type button');
  const orders = all('#order button');
  const pan = $('.pan');
  const stopWheel = pan && wheelPan(cards,signal);
  const end = make('div');
  end.className = 'load-status';
  cards.append(end);
  const saved = history.state?.feed;
  const landscape = matchMedia('(orientation:landscape)');
  let type = saved?.type || 'all';
  let rows = !!saved?.rows;
  let next = cards.dataset.next;
  let batch = Number(cards.dataset.batch);
  let visible = [], pending, failed = false, frame, saveTimer;
  let category = categories.find(button => button.value === saved?.category)?.value || '';
  let order = saved?.order || 'desc';
  function remember() {
    clearTimeout(saveTimer);
    saveTimer = null;
    if (signal.aborted) return;
    const feed = { type, category, order, rows, batch, x:cards.scrollLeft };
    history.replaceState({ ...history.state, feed },'');
  }

  function controls() {
    if (!pan) return;
    const limit = cards.scrollWidth - cards.clientWidth;
    pan.inert = !cards.classList.contains('horizontal') || limit <= 1;
    pan.firstElementChild.disabled = cards.scrollLeft < 1;
    pan.lastElementChild.disabled = cards.scrollLeft >= limit - 1;
    cards.classList.toggle('more-right',!pan.inert && !pan.lastElementChild.disabled);
  }
  function measure() {
    const horizontal = !!pan && !rows && landscape.matches;
    if (!horizontal) stopWheel?.();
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
      const height = Math.min(304,Math.max(252,innerHeight * .28));
      const cursor = Array(lanes).fill(1);
      cards.style.setProperty('--lanes',lanes);
      cards.style.setProperty('--card-height',height + 'px');
      for (const card of visible) {
        const lane = cursor.indexOf(Math.min(...cursor));
        const length = $('h3',card).textContent.length * 2 + $('p',card).textContent.length;
        const preferred = base + Math.min(170,length * .95) + ($('img',card) ? height : 0);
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
    function move(direction) {
      stopWheel();
      cards.scrollBy({ left:direction * cards.clientWidth * .8,
        behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' });
    }
    pan.firstElementChild.onclick = () => move(-1);
    pan.lastElementChild.onclick = () => move(1);
    cards.addEventListener('keydown',event => {
      if (!cards.classList.contains('horizontal') || !['ArrowRight','ArrowLeft'].includes(event.key)) return;
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
    },{ signal });
    cards.addEventListener('scroll',() => {
      controls();
      // Avoid writing browser history on every frame of a wheel gesture.
      clearTimeout(saveTimer);
      saveTimer = setTimeout(remember,100);
    },{ passive:true,signal });
    document.addEventListener('click',event => {
      if (saveTimer && event.target.closest('a[href]')) remember();
    },{ capture:true,signal });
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
      const html = await loading(end,signal,() => loadText(url));
      if (signal.aborted) return;
      const doc = new DOMParser().parseFromString(html,'text/html');
      const feed = $('#feed',doc);
      if (!feed || feed.dataset.root !== root || Number(feed.dataset.batch) !== batch + 1) throw Error('Missing feed');
      const incoming = all(':scope > .card',feed);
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
    clearTimeout(saveTimer);
  });
  function update(reorder = false) {
    stopWheel?.();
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

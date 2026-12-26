import { $, all, t, root, make, fetchText } from "./ui.js";

async function catalog(dialog) {
  const items = JSON.parse(await fetchText(dialog.dataset.catalog));
  if (dialog.dataset.index) {
    try {
      const data = JSON.parse(await fetchText(dialog.dataset.index));
      if (data.schema === "ngwg-ext-search-v1") {
        const key = path => {
          const url = new URL(path, location.origin);
          const base = new URL(root, location.origin).pathname.replace(/\/$/, "");
          const route = base && url.pathname.startsWith(base + "/") ? url.pathname.slice(base.length) : url.pathname;
          url.pathname = `${base}/${route.replace(/^\/+/, "")}` || "/";
          return url.href;
        };
        const byPath = new Map(data.items.map(p => [key(p.url), p]));
        for (const item of items) {
          const post = byPath.get(key(item.url));
          if (post) item.text += " " + post.content;
        }
      }
    } catch {
      // The local catalog works even if the optional search plugin is offline.
    }
  }
  return items;
}

export function setupSearch(dialog) {
  const input = $("input", dialog);
  const results = $("#results");
  let items;

  function render() {
    if (!items) return;
    const query = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const hits = [];
    for (const item of items) {
      const title = item.title.toLowerCase();
      const text = item.text.toLowerCase();
      if (!query.every(word => title.includes(word) || text.includes(word))) continue;
      const score = query.filter(word => title.includes(word)).length;
      const start = Math.max(0, text.indexOf(query[0]) - 32);
      hits.push({ item, score, start });
    }
    results.replaceChildren();
    hits.sort((a,b) => b.score - a.score);
    for (const { item, start } of hits.slice(0, Number(dialog.dataset.limit) || 12)) {
      const link = make("a");
      link.href = item.url;
      link.append(make("strong", item.title), make("small", item.type + " · " + item.text.slice(start, start + 100)));
      results.append(link);
    }
    if (!hits.length) results.textContent = t.empty;
    results.scrollTop = 0;
  }

  async function open() {
    if (!dialog.open) dialog.showModal();
    input.select();
    if (!items) {
      results.textContent = t.loading;
      try {
        items = await catalog(dialog);
      } catch {
        const retry = make("button", t.retry);
        retry.onclick = open;
        results.replaceChildren(t.error, retry);
        return;
      }
    }
    render();
  }

  for (const button of all('[data-open="search"]')) button.onclick = open;
  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (!$("dialog[open]") || dialog.open) open();
    }
  });
  input.oninput = render;
  dialog.onkeydown = event => {
    if (event.isComposing) return;
    if (event.key === "Enter" && event.target === input) {
      $("a", results)?.click();
    }
    if (!["ArrowUp","ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const options = [input, ...all("a", results)];
    const offset = event.key === "ArrowUp" ? -1 : 1;
    options[(options.indexOf(event.target) + offset + options.length) % options.length].focus();
  };
}

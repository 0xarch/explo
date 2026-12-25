import "@m3e/web/tabs";
import { withBase } from "../lib/srcset.js";
import { $, all, make, root, t, copy, dark, fetchText, notify, loading, retry } from "./ui.js";

function responsivePanel(selector, width, signal) {
  const panel = $(selector);
  if (!panel) return;
  const query = matchMedia("(min-width: " + width + "px)");
  const sync = () => panel.open = query.matches;
  query.addEventListener("change", sync, { signal });
  sync();
}

function tabs(container) {
  const groups = new Map();
  for (const group of all(".tabs-tabs-wrapper", container)) {
    const buttons = all(":scope > .tabs-tabs-header > button", group);
    const panes = all(":scope > .tabs-tabs-container > .tabs-tab-content", group);
    if (!buttons.length || buttons.length !== panes.length) continue;
    const tabs = make("m3e-tabs");
    tabs.stretch = true;
    tabs.variant = "secondary";
    tabs.previousPageLabel = t.previousTabs;
    tabs.nextPageLabel = t.nextTabs;
    const active = buttons.find(button => button.classList.contains("active")) || buttons[0];
    const panels = panes.map(pane => {
      const panel = make("m3e-tab-panel");
      panel.append(...pane.childNodes);
      return panel;
    });
    buttons.forEach((button, i) => {
      const tab = make("m3e-tab", button.textContent);
      tab.selected = button === active;
      if (button.dataset.id) tab.dataset.id = button.dataset.id;
      tab.attach(panels[i]);
      tabs.append(tab);
    });
    tabs.append(...panels);
    group.replaceWith(tabs);
    const key = group.dataset.id;
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    const peers = groups.get(key);
    peers.push(tabs);
    tabs.addEventListener("change", event => {
      const id = tabs.selectedTab?.dataset.id;
      if (event.target !== tabs || !id) return;
      for (const other of peers) {
        if (other === tabs) continue;
        const index = other.tabs.findIndex(tab => tab.dataset.id === id);
        if (index >= 0) other.selectedIndex = index;
      }
    });
  }
}

let mermaidReady;
async function diagrams(container) {
  const nodes = all("pre.mermaid", container);
  if (!nodes.length) return;
  try {
    mermaidReady ??= new Promise((resolve,reject) => {
      const script = make("script");
      script.src = root + "assets/mermaid/mermaid.min.js";
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
    await mermaidReady;
    if (!container.isConnected) return;
    window.mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: dark() ? "dark" : "neutral" });
    await window.mermaid.run({ nodes, suppressErrors: true });
  } catch {
    mermaidReady = null;
    if (container.isConnected) notify(t.error);
  }
}

function enhance(container) {
  tabs(container);
  diagrams(container);
  for (const code of all("pre > code", container)) {
    const pre = code.parentElement;
    const box = make("div");
    box.className = "code";
    const header = make("div", code.className.match(/language-(\S+)/)?.[1] || "Code");
    header.className = "line";
    const button = make("button");
    button.append($("#copy-icon").content.cloneNode(true));
    button.title = t.copy;
    button.setAttribute("aria-label", t.copy);
    button.onclick = () => copy(code.textContent);
    header.append(button);
    pre.replaceWith(box);
    box.append(header, pre);
  }
  for (const image of all("img", container)) {
    if (image.closest("a, button")) continue;
    image.tabIndex = 0;
    image.setAttribute("role","button");
    image.setAttribute("aria-label", t.zoom + " " + image.alt);
    image.onclick = () => {
      const preview = $("#zoom img");
      preview.src = image.currentSrc || image.src;
      preview.alt = image.alt;
      $("#zoom").showModal();
    };
    image.onkeydown = e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        image.click();
      }
    };
  }
}

function outline(container, signal) {
  const panel = $(".toc");
  const nav = $("nav", panel);
  const headings = all("h2[id],h3[id]", container);
  panel.hidden = !headings.length;
  const links = headings.map(heading => {
    const link = make("a", heading.textContent);
    link.href = "#" + encodeURIComponent(heading.id);
    if (heading.tagName === "H3") link.className = "sub";
    link.onclick = () => {
      if (!matchMedia("(min-width:1200px)").matches) panel.open = false;
    };
    nav.append(link);
    const anchor = make("a", "#");
    anchor.href = link.href;
    anchor.setAttribute("aria-label", "#" + heading.textContent);
    anchor.className = "anchor";
    heading.append(anchor);
    return link;
  });
  let current = -1;
  function track() {
    if (!links.length) return;
    const active = Math.max(0, headings.findLastIndex(el => el.getBoundingClientRect().top <= 132 && el.getClientRects().length));
    if (active === current) return;
    links[current]?.removeAttribute("aria-current");
    links[active].setAttribute("aria-current", "location");
    current = active;
  }
  window.addEventListener("scroll", track, { passive:true, signal });
  track();
}

async function segments(container, signal) {
  const marker = $(".post-seg-end[data-segments]", container);
  if (!marker) return;
  const paths = marker.dataset.segments.split(" ").filter(path => /^seg\/\d+\.html$/.test(path));
  // Fetch a bounded group at a time, preserving document order on insertion.
  while (paths.length) {
    try {
      const batch = paths.slice(0, 4);
      const html = await loading(marker, signal, () => Promise.all(batch.map(path => fetchText(path, signal))));
      if (signal.aborted) return;
      const fragment = make("template");
      fragment.innerHTML = html.join("");
      for (const next of all(".post-seg-end", fragment.content)) next.remove();
      if (root !== "/") {
        for (const node of all("[srcset]",fragment.content)) {
          node.setAttribute("srcset",withBase(node.getAttribute("srcset"),root));
        }
        for (const attr of ["src","href","poster"]) {
          for (const node of all("[" + attr + "]", fragment.content)) {
            const value = node.getAttribute(attr);
            if (/^\/(?!\/)/.test(value)) node.setAttribute(attr, root + value.slice(1));
          }
        }
      }
      marker.before(fragment.content);
      paths.splice(0, batch.length);
    } catch {
      if (signal.aborted) return;
      await new Promise(resolve => {
        retry(marker, () => {
          signal.removeEventListener("abort", resolve);
          resolve();
        });
        signal.addEventListener("abort", resolve, { once:true });
      });
      if (signal.aborted) return;
    }
  }
  marker.remove();
}

export async function setupReader(container, signal) {
  responsivePanel(".toc", 1200, signal);
  $("#share").onclick = () => copy(location.href);
  const comments = $("#comments");
  if (comments) comments.onclick = () => {
    const { repo,repoId,category,categoryId } = JSON.parse(comments.dataset.options);
    const script = make("script");
    script.src = "https://giscus.app/client.js";
    script.crossOrigin = "anonymous";
    Object.assign(script.dataset, { repo,repoId,category,categoryId, mapping:"pathname", theme:dark() ? "dark" : "light", lang:document.documentElement.lang.startsWith("zh") ? "zh-CN" : "en" });
    script.onerror = () => {
      comments.hidden = false;
      notify(t.error);
      script.remove();
    };
    comments.hidden = true;
    comments.after(script);
  };
  await segments(container, signal);
  if (signal.aborted) return;
  enhance(container);
  outline(container, signal);
}

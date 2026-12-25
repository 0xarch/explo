const { icons } = require("@iconify-json/material-symbols/icons.json");

function icon(name) {
  const body = icons[name]?.body;
  if (!body) throw new Error("Unknown Material Symbol " + name);
  return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">' + body + '</svg>';
}

function list(value) {
  return Array.isArray(value) ? value : String(value ?? "").split(/[,，]/).map(s => s.trim()).filter(Boolean);
}

function view({ site, page, theme, t, kind, h, langAttr }) {
  const base = "/" + String(site.baseurl || "").split("/").filter(Boolean).join("/");
  function url(value) {
    const path = String(value || "").trim();
    if (/^https?:\/\//i.test(path) || path.startsWith("#")) return path;
    if (/^[^/?#]*:|\\|[\x00-\x1f]/.test(path)) return "#";
    return (base === "/" ? "" : base) + "/" + path.replace(/^\/+/, "");
  }
  function content(html) {
    if (!html || base === "/") return html || "";
    const rewrite = new HTMLRewriter();
    for (const attr of ["href", "src", "poster"]) {
      rewrite.on("[" + attr + "]", {
        element(node) {
          const path = node.getAttribute(attr);
          if (/^\/(?!\/)/.test(path)) node.setAttribute(attr, url(path));
        }
      });
    }
    return rewrite.transform(html);
  }
  const date = value => {
    if (!value) return "";
    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? value + "T12:00:00" : value);
    return isNaN(+d) ? "" : d.toLocaleDateString(langAttr, { month: "short", day: "numeric", year: "numeric" });
  };
  const title = item => item.meta.title || item.url;
  const visible = site.pages.filter(p => !p.meta.hidden && !p.meta.draft);
  const isDoc = p => p.meta?.layout === "doc" || p.url?.startsWith(theme.docs.path);
  const docs = visible.filter(isDoc).sort((a,b) =>
    (a.meta.order ?? 999) - (b.meta.order ?? 999) || a.url.localeCompare(b.url));
  const sections = Map.groupBy(docs, p => p.meta.group || t.docs);
  const chapters = Array.from(sections.values()).flat();
  const blog = visible.find(p => p.meta.layout === "blog");
  const about = visible.find(p => p.url === "/about/");
  const timeline = visible.find(p => p.meta.layout === "dynamic");
  const stamp = p => +new Date(p.meta.date || p.meta._fileDate || 0) || 0;
  const recent = (a,b) => Number(!!b.meta.pinned) - Number(!!a.meta.pinned) || stamp(b) - stamp(a);
  const updates = timeline ? visible.filter(p => p !== timeline && p.url.startsWith(timeline.url)).sort(recent) : [];
  const posts = kind === "index" ? site.archives.flatMap(year => year.posts) : site.posts;
  // The previous and last articles bound this slice of the timeline.
  // A tie goes after the article. The final page also owns older updates.
  const articles = kind === "blog" ? posts : page.posts ?? site.posts;
  const previous = articles[0]?.meta._prev;
  const last = articles.at(-1);
  const notes = kind === "index" ? updates.filter(p => {
    if (p.meta.pinned) return page.pagination.current === 1;
    return (!previous || recent(previous,p) <= 0) && (!last?.meta._next || recent(last,p) > 0);
  }) : [];
  const items = notes.length ? [...articles,...notes].sort(recent) : articles;
  const doc = kind === "doc" || (kind === "page" && isDoc(page));
  const heading = page.meta?.title || page.tag || page.category || (kind === "archive" ? t.archive : site.title);
  const path = page.url || (page.tag ? "/tags/" + h.slugify(page.tag) + "/" :
    page.category ? "/categories/" + h.slugify(page.category) + "/" :
    page.archives ? "/archives/" : page.pagination?.current > 1 ? "/page/" + page.pagination.current + "/" : "/");
  const builtins = { home:{ name:t.home, path:"/", icon:"home-outline", active:kind === "index" } };
  const asLink = p => ({ name:title(p), path:p.url });
  if (docs.length) builtins.docs = { name:t.docs, path:chapters[0].url, icon:"auto-stories-outline", active:doc,
    key:"docs", groups:Array.from(sections, ([name,items],i) => ({ name, open:i === 0, links:items.map(asLink) })) };
  if (posts.length || blog) {
    const links = [{ name:t.allArchives, path:"/archives/" }];
    if (blog) links.push({ name:t.filter, path:blog.url });
    const years = site.archives;
    const current = years.find(year => year.name === String(new Date().getFullYear())) || years[0];
    const groups = [{ links }, ...years.map(year => ({ name:year.name, year:year.name,
      open:year === current, count:year.posts.length, links:year.posts.map(asLink) }))];
    builtins.archive = { name:t.archive, path:"/archives/", icon:"calendar-month-outline", key:"archive", groups,
      active:["blog","archive"].includes(kind) || kind === "post" && !page.meta.hidden };
    for (const field of ["categories","tags"]) {
      const terms = h.tagCloud(site[field]).map((item,i) => ({ name:item.name, count:item.count,
        path:`/${field}/${h.slugify(item.name)}/`, id:`${field}-${i}`, articles:site[field][item.name].map(asLink) }));
      if (terms.length) builtins[field] = { name:t[field], path:terms[0].path, key:field,
        icon:field === "tags" ? "sell-outline" : "folder-outline", groups:[{ links:terms }],
        active:kind === (field === "tags" ? "tag" : "category") };
    }
  }
  if (timeline) builtins.updates = { name:title(timeline), path:timeline.url, icon:"chat-bubble-outline", active:path.startsWith(timeline.url) };
  if (about) builtins.about = { name:t.about, path:about.url, icon:"person-outline", active:path === about.url };
  const menu = theme.navigation?.length ? theme.navigation : Object.keys(builtins);
  const nav = [];
  for (const [i,link] of [...menu,...theme.links].entries()) {
    if (typeof link === "string") {
      if (Object.hasOwn(builtins,link) && !nav.includes(builtins[link])) nav.push(builtins[link]);
      continue;
    }
    if (!link?.name) continue;
    const custom = item => ({ name:item.name, path:item.url, icon:icons[item.icon]?.body ? item.icon : "link" });
    const children = Array.isArray(link.children) ? link.children.filter(child => child?.url && child.name).map(custom) : [];
    if (!link.url && !children.length) continue;
    const item = { ...custom(link), path:link.url || children[0].path, active:link.url === path };
    if (children.length) {
      if (link.url) children.unshift(custom(link));
      item.key = "custom-" + i;
      item.groups = [{ links:children }];
      item.active = children.some(child => child.path === path);
    }
    nav.push(item);
  }
  // Keep a single selected destination, even when a shortcut repeats a built-in URL.
  const owner = nav.find(item => item.active);
  for (const item of nav) item.active = item === owner;
  if (nav.length > 7) {
    const links = nav.splice(6);
    const groups = links.flatMap(link => link.groups?.map(group => ({ ...group,
      name:group.name ? link.name + " / " + group.name : link.name, open:link.active && (group.open ?? true) })) || [{ links:[link] }]);
    nav.push({ name:t.more, path:links[0].path, icon:"more-horiz", active:links.includes(owner), key:"more", groups });
  }
  const taxonomy = (p, field) => list(p.meta[field] ?? (field === "categories" ? p.meta.category : null));
  const searchItems = () => [...visible, ...posts].map(p => ({
    title: title(p), url: url(p.url),
    type: p.kind === "post" ? t.blog : isDoc(p) ? t.docs : timeline && p.url.startsWith(timeline.url) ? t.updates : t.page,
    text: [...taxonomy(p, "tags"), ...taxonomy(p, "categories"), p.meta.description, h.excerpt({html:p.html}, 1800)].join(" ").trim()
  }));
  return { url, content, icon, date, title, nav, doc, chapters, blog, posts, timeline, updates, stamp, items, articles, notes, heading, path, taxonomy, searchItems };
}

module.exports = view;

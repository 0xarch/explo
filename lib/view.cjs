const { icons } = require("@iconify-json/material-symbols/icons.json");
const cover = require("./covers.cjs");
const { withBase } = require("./srcset.js");

function icon(name) {
  const body = icons[name]?.body;
  if (!body) throw new Error("Unknown Material Symbol " + name);
  return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">' + body + '</svg>';
}

function list(value) {
  return Array.isArray(value) ? value.map(String).filter(s => s.trim()) : String(value ?? "").split(/[,，]/).map(s => s.trim()).filter(Boolean);
}

function view({ site, page, theme, t, kind, h, langAttr }) {
  const base = "/" + String(site.baseurl || "").split("/").filter(Boolean).join("/");
  function url(value) {
    const path = String(value || "").trim();
    if (/^https?:\/\//i.test(path) || path.startsWith("#")) return path;
    if (/^[^/?#]*:|\\|[\x00-\x1f]/.test(path)) return "#";
    return (base === "/" ? "" : base) + "/" + path.replace(/^\/+/, "");
  }
  const coverUrl = item => cover(site,item,url);
  function content(html) {
    if (!html || base === "/") return html || "";
    const rewrite = new HTMLRewriter();
    rewrite.on("[srcset]", {
      element(node) { node.setAttribute("srcset",withBase(node.getAttribute("srcset"),base + "/")); }
    });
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
  const isCategoryPage = p => p.meta?.layout === "doc-category";
  const isDoc = p => isCategoryPage(p) || p.meta?.layout === "doc" || !!theme.docs.path && p.url?.startsWith(theme.docs.path);
  const doc = ["doc","doc-category"].includes(kind) || (["page","post"].includes(kind) && isDoc(page));
  function taxonomy(p, field) {
    const names = list(p.meta[field] ?? (field === "categories" ? p.meta.category : null));
    if (!isDoc(p)) return names;
    if (field === "tags") return [];
    const categories = [...new Set(names.map(name => name.trim()).filter(Boolean))];
    return categories.length ? categories : [t.uncategorized];
  }
  // Core classifies by source directory. A document can also live in _posts.
  const allPosts = kind === "index" ? site.archives.flatMap(year => year.posts) : site.posts;
  const isArticle = p => p.kind === "post" && !p.meta.hidden && !isDoc(p);
  const posts = allPosts.filter(isArticle);
  const years = site.archives.map(year => ({ ...year, posts:year.posts.filter(isArticle) })).filter(year => year.posts.length);
  const docs = [...visible,...allPosts].filter(isDoc);
  // A chapter has one reading position, even when it appears in multiple sections.
  const chapters = docs.filter(p => !isCategoryPage(p)).sort((a,b) =>
    (a.meta.order ?? 999) - (b.meta.order ?? 999) || a.url.localeCompare(b.url));
  const sections = new Map();
  for (const chapter of chapters) {
    for (const name of taxonomy(chapter,"categories")) {
      if (!sections.has(name)) sections.set(name,[]);
      sections.get(name).push(chapter);
    }
  }
  // Only published source pages have an actual route in Ngwg.
  const categoryPages = new Map();
  for (const p of docs.filter(isCategoryPage)) {
    const [name] = taxonomy(p,"categories");
    if (!categoryPages.has(name)) categoryPages.set(name,p);
  }
  const docItems = kind === "doc-category" ? sections.get(taxonomy(page,"categories")[0]) || [] : null;
  const action = theme.hero.action;
  const target = String(action?.url || "").trim() || chapters[0]?.url;
  const heroAction = action?.enabled && target && url(target) !== "#" ? {
    href:url(target), text:String(action.text || "").trim() || t.start, color:action.color,
    icon:icons[action.icon]?.body ? action.icon : null
  } : null;
  const blog = visible.find(p => p.meta.layout === "blog");
  const about = visible.find(p => p.url === "/about/");
  const timeline = visible.find(p => p.meta.layout === "updates") || visible.find(p => p.meta.layout === "dynamic");
  const stamp = p => +new Date(p.meta.date || p.meta._fileDate || 0) || 0;
  const recent = (a,b) => Number(!!b.meta.pinned) - Number(!!a.meta.pinned) || stamp(b) - stamp(a);
  const updates = timeline ? visible.filter(p => p !== timeline && !isDoc(p) && p.url.startsWith(timeline.url)).sort(recent) : [];
  let pagination = page.pagination;
  let articles = page.posts ? page.posts.filter(isArticle) : posts;
  let previous = articles[0]?.meta._prev;
  // Repack mixed batches so a batch of documents cannot break continuous loading.
  if (kind === "index" && posts.length !== allPosts.length) {
    posts.sort(recent);
    const size = Math.max(1,theme.per_page ?? 10);
    const start = (pagination.current - 1) * size;
    articles = posts.slice(start,start + size);
    previous = posts[start - 1];
    if (start + size >= posts.length) pagination = { ...pagination, next:null };
  }
  // The previous and last articles bound this slice of the timeline.
  // A tie goes after the article. The final page also owns older updates.
  const last = articles.at(-1);
  const notes = kind === "index" ? updates.filter(p => {
    if (p.meta.pinned) return pagination.current === 1;
    return (!previous || recent(previous,p) <= 0) && (!pagination.next || recent(last,p) > 0);
  }) : [];
  const items = notes.length ? [...articles,...notes].sort(recent) : articles;
  const heading = page.meta?.title || page.tag || page.category || (kind === "archive" ? t.archive : site.title);
  const path = page.url || (page.tag ? "/tags/" + h.slugify(page.tag) + "/" :
    page.category ? "/categories/" + h.slugify(page.category) + "/" :
    page.archives ? "/archives/" : page.pagination?.current > 1 ? "/page/" + page.pagination.current + "/" : "/");
  const builtins = { home:{ name:t.home, path:"/", icon:"home-outline", active:kind === "index" } };
  const asLink = p => ({ name:title(p), path:p.url });
  const terms = {};
  for (const field of ["categories","tags"]) {
    const index = Object.fromEntries(Object.entries(site[field]).map(([name,group]) =>
      [name,group.filter(isArticle)]).filter(([,group]) => group.length));
    terms[field] = h.tagCloud(index).map(({name,count},i) => ({ name, count,
      path:`/${field}/${h.slugify(name)}/`, id:`${field}-${i}`, articles:index[name].map(asLink) }));
  }
  if (chapters.length) builtins.docs = { name:t.docs, path:chapters[0].url, icon:"auto-stories-outline", active:doc,
    key:"docs", groups:Array.from(sections, ([name,items],i) => {
      const links = items.map(asLink);
      const overview = categoryPages.get(name);
      if (overview) links.unshift({ name:t.categoryOverview, path:overview.url, icon:"folder-outline" });
      return { name, category:name, open:i === 0, count:items.length, links };
    }) };
  if (posts.length || blog) {
    const links = [{ name:t.allArchives, path:"/archives/" }];
    if (blog) links.push({ name:t.filter, path:blog.url });
    const current = years.find(year => year.name === String(new Date().getFullYear())) || years[0];
    const groups = [{ links }, ...years.map(year => ({ name:year.name, year:year.name,
      open:year === current, count:year.posts.length, links:year.posts.map(asLink) }))];
    builtins.archive = { name:t.archive, path:"/archives/", icon:"calendar-month-outline", key:"archive", groups,
      active:["blog","archive"].includes(kind) || kind === "post" && !doc && !page.meta.hidden };
    for (const [field,links] of Object.entries(terms)) {
      if (links.length) builtins[field] = { name:t[field], path:links[0].path, key:field,
        icon:field === "tags" ? "sell-outline" : "folder-outline", groups:[{ links }],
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
  const searchItems = () => [...visible, ...allPosts].map(p => ({
    title: title(p), url: url(p.url),
    type: isDoc(p) ? t.docs : p.kind === "post" ? t.blog : p === timeline ? t.updates :
      timeline && p.url.startsWith(timeline.url) ? t.update : t.page,
    text: [...taxonomy(p, "tags"), ...taxonomy(p, "categories"), p.meta.description, h.excerpt({html:p.html}, 1800)].join(" ").trim()
  }));
  return { url, coverUrl, content, icon, date, title, nav, doc, chapters, categoryPages, docItems, heroAction, blog, posts, years, terms, pagination, timeline, updates, stamp, items, articles, notes, heading, path, taxonomy, searchItems };
}

module.exports = view;

const { icons } = require("@iconify-json/material-symbols/icons.json");
const cover = require("./covers.cjs");
const { stamp, recent, collections, isDoc:matchesDoc, taxonomy:termsFor } = require("./collections.cjs");
const { withBase } = require("./srcset.js");

function icon(name) {
  const body = icons[name]?.body;
  if (!body) throw new Error("Unknown Material Symbol " + name);
  return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">' + body + '</svg>';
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
  const data = site.extra.explo;
  const isDoc = p => matchesDoc(p,theme.docs.path);
  const doc = ["doc","doc-category"].includes(kind) || (["page","post"].includes(kind) && isDoc(page));
  const taxonomy = (p,field) => termsFor(p,field,theme.docs.path,t.uncategorized);
  const allPosts = data?.posts || (kind === "index" ? site.archives.flatMap(year => year.posts) : site.posts);
  const isArticle = p => p.kind === "post" && !p.meta.hidden && !isDoc(p);
  const posts = data ? allPosts : allPosts.filter(isArticle);
  const years = data ? site.archives : site.archives.map(year => ({ ...year, posts:year.posts.filter(isArticle) })).filter(year => year.posts.length);
  const { visible, chapters, sections, categoryPages, timeline, updates } = data || collections(site.pages,allPosts,theme.docs.path,t.uncategorized);
  const docItems = kind === "doc-category" ? sections.get(taxonomy(page,"categories")[0]) || [] : null;
  const action = theme.hero.action;
  const target = String(action?.url || "").trim() || chapters[0]?.url;
  const heroAction = action?.enabled && target && url(target) !== "#" ? {
    href:url(target), text:String(action.text || "").trim() || t.start, color:action.color,
    icon:icons[action.icon]?.body ? action.icon : null
  } : null;
  const blog = visible.find(p => p.meta.layout === "blog");
  const about = visible.find(p => p.url === "/about/");
  let pagination = page.pagination;
  let items = page.posts ? page.posts.filter(isArticle) : posts;
  if (kind === "index" && data) {
    const current = pagination.current;
    const start = (current - 1) * data.size;
    items = data.feed.slice(start,start + data.size);
    pagination = { current, total:data.total, next:current < data.total ? `/page/${current + 1}/` : null };
  } else if (kind === "index") {
    // Older Core builds only have routes for post batches. Keep every update
    // reachable even when no extra static pages can be registered.
    const size = Math.max(1,theme.per_page ?? 10);
    const start = (pagination.current - 1) * size;
    posts.sort(recent);
    const articles = posts.slice(start,start + size);
    const previous = posts[start - 1], last = articles.at(-1);
    if (start + size >= posts.length) pagination = { ...pagination, next:null };
    const notes = updates.filter(p => p.meta.pinned ? pagination.current === 1 :
      (!previous || recent(previous,p) <= 0) && (!pagination.next || recent(last,p) > 0));
    items = [...articles,...notes].sort(recent);
  }
  const notes = kind === "index" ? (data?.notes || new Set(updates)) : null;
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
  if (data && theme.search.enabled && !data.catalog) data.catalog = searchItems();
  return { url, coverUrl, content, icon, date, title, nav, doc, chapters, categoryPages, docItems, heroAction, blog, posts, years, terms, pagination, timeline, updates, stamp, items, notes, heading, path, taxonomy, searchItems };
}

module.exports = view;

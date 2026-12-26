import { parseFragment } from "parse5";
import content from "../../lib/collections.cjs";
import urls from "../../lib/urls.cjs";

// Read the official embed as configuration. Only widget properties reach the page.
function giscusOptions(snippet) {
  if (snippet == null || snippet === false) return;
  const field = "Explo comments.giscus";
  if (typeof snippet !== "string") throw Error(field + " must be a Giscus script string");
  if (!snippet.trim()) return;
  const nodes = parseFragment(snippet.trim()).childNodes;
  const script = nodes[0];
  if (nodes.length !== 1 || script.tagName !== "script" || script.childNodes.some(node => node.value.trim())) {
    throw Error(field + " must contain a single Giscus embed script");
  }
  const attrs = new Map(script.attrs.map(({ name, value }) => [name,value]));
  if (attrs.get("src") !== "https://giscus.app/client.js") {
    throw Error(field + " must use https://giscus.app/client.js");
  }
  if (!attrs.get("data-repo")?.trim() || !attrs.get("data-repo-id")?.trim()) {
    throw Error(field + " requires data-repo and data-repo-id");
  }
  const options = {};
  for (const key of ["repo","repo-id","category","category-id","mapping","term","strict",
    "reactions-enabled","emit-metadata","input-position","theme","lang","loading"]) {
    const value = attrs.get("data-" + key);
    // Lit maps camelCase properties such as repoId to lowercase HTML attributes.
    if (value !== undefined) options[key.replaceAll("-","")] = value;
  }
  return options;
}

// Read the final Markdown IDs and decoded text once, before Ngwg-files splits the body.
function outline(html) {
  const entries = [];
  if (!/<h[23]\b/i.test(html)) return entries;
  function text(node) {
    if (node.nodeName === "#text") return node.value;
    if (node.tagName === "img") return node.attrs.find(attr => attr.name === "alt")?.value || "";
    return node.childNodes?.map(text).join("") || "";
  }
  function visit(node) {
    if (node.tagName === "h2" || node.tagName === "h3") {
      const id = node.attrs.find(attr => attr.name === "id")?.value;
      if (id) entries.push({ id, title:text(node).trim() || id, sub:node.tagName === "h3" });
    } else node.childNodes?.forEach(visit);
  }
  visit(parseFragment(html));
  return entries;
}

function prepareContent(h,site,path) {
  const outlines = new Map();
  // Keep classification and neighbor changes local to this build.
  function prepare(p) {
    const page = { ...p, meta:{ ...p.meta } };
    if (content.isDoc(p,path)) {
      page.kind = "page";
      delete page.meta.tags;
      delete page.meta._prev;
      delete page.meta._next;
    }
    // The blog introduction is part of the feed and has no reader to load fragments.
    if (page.meta.layout === "blog") h.filesRequestUnsegmented(page.url);
    else outlines.set(page.url,outline(page.html));
    return page;
  }
  site.pages = site.pages.map(prepare);
  const articles = new Map();
  for (const source of [...site.posts,...site.hiddenPosts]) {
    const page = prepare(source);
    if (page.kind === "page") site.pages.push(page);
    else articles.set(source,page);
  }
  const group = entries => entries.map(p => articles.get(p)).filter(Boolean);
  site.hiddenPosts = group(site.hiddenPosts);
  site.posts = group(site.posts);
  site.posts.forEach((p,i,posts) => {
    p.meta._prev = posts[i-1] ?? null;
    p.meta._next = posts[i+1] ?? null;
  });
  site.archives = site.archives.map(year => ({ ...year, posts:group(year.posts) })).filter(year => year.posts.length);
  for (const index of [site.tags,site.categories]) {
    for (const [name,entries] of Object.entries(index)) {
      index[name] = group(entries);
      if (!index[name].length) delete index[name];
    }
  }
  return outlines;
}

function overviews(ctx,site,data,path,claimed) {
  const root = (path || "/docs/").replace(/\/+$/,"");
  const decoded = decodeURIComponent(root + "/");
  if (!/^\/(?!\/)/.test(decoded) || /[?#\\\x00-\x1f]/.test(decoded) || decoded.split("/").some(p => p === "." || p === "..")) {
    throw Error("Explo docs.path must be a site path");
  }
  for (const name of [...data.sections.keys()].sort()) {
    if (data.categoryPages.has(name)) continue;
    const slug = ctx.helpers.slugify(name);
    const base = `${root}/topics/${slug}`;
    let url = base + "/";
    for (let n = 2; claimed.has(url); n++) url = `${base}-${n}/`;
    claimed.add(url);
    const page = { kind:"page", url, meta:{ layout:"doc-category", title:name, categories:[name] }, html:"" };
    site.pages.push(page);
    data.visible.push(page);
    data.categoryPages.set(name,page);
  }
}

function catalog(h,site,data,path,t) {
  const { visible, timeline, notes } = data;
  const taxonomy = (p,field) => content.taxonomy(p,field,path,t.uncategorized);
  const entries = [...visible,...site.posts].map(p => ({
    title:p.meta.title || p.url, url:urls.siteUrl(h,site.baseurl,p.url),
    type:content.isDoc(p,path) ? t.docs : p.kind === "post" ? t.blog :
      p === timeline ? t.updates : notes.has(p) ? t.update : t.page,
    text:[...taxonomy(p,"tags"),...taxonomy(p,"categories"),p.meta.description,h.excerpt({html:p.html},1800)].join(" ").trim()
  }));
  return { url:"assets/explo-catalog.json", copy:{ content:new TextEncoder().encode(JSON.stringify(entries)) } };
}

const helper = {
  name:"explo-content", version:"0.1.0", helpers:{},
  buildData(ctx,site) {
    const { theme, translations:t } = ctx;
    const { per_page:size, docs:{ path } } = theme;
    if (!Number.isSafeInteger(size) || size < 1) throw Error("Explo per_page must be a positive integer");
    const outlines = prepareContent(ctx.helpers,site,path);
    const data = content.collections(site.pages,path,t.uncategorized);
    const claimed = new Set([...site.pages,...site.posts,...site.hiddenPosts].map(p => p.url.replace(/\/*$/,"/")));
    overviews(ctx,site,data,path,claimed);
    const feed = [...site.posts,...data.updates].sort(content.recent);
    const total = Math.max(1,Math.ceil(feed.length / size));
    const postBatches = Math.max(1,Math.ceil(site.posts.length / size));
    const tints = content.highlights(feed,theme.highlight);
    const giscus = giscusOptions(theme.comments?.giscus);
    const explo = { ...data, posts:site.posts, feed, notes:new Set(data.updates), outlines, giscus, tints, size, total };
    const deployTasks = [];
    if (theme.search.enabled) deployTasks.push(catalog(ctx.helpers,site,explo,path,t));
    // Core supplies the full HTML routes covered by its article pagination.
    // Additional batches and fragments never enter the site page collection.
    for (let current = 2; current <= total; current++) {
      const url = `/page/${current}/`;
      if (claimed.has(url)) throw Error(`Explo feed route ${url} conflicts with a source page`);
      const context = { site, theme, page:{ url, pagination:{ current } } };
      deployTasks.push({ url:url + "cards.html", template:"cards", templateExt:".ejs", context });
      if (current > postBatches) deployTasks.push({ url:url + "index.html", template:"index", templateExt:".ejs", context });
    }
    return { explo, deployTasks };
  }
};

export default { helpers:[helper] };

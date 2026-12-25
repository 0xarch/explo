import { readFile } from "node:fs/promises";
import { join } from "node:path";
import content from "../../lib/collections.cjs";
import urls from "../../lib/urls.cjs";

// Custom EJS tasks receive exactly the context we supply. Match Core's
// theme precedence, replacing arrays such as navigation as a whole.
function merge(base,overrides) {
  const record = v => v && typeof v === "object" && !Array.isArray(v);
  const entries = Object.entries(overrides ?? {}).map(([key,value]) =>
    [key,record(base[key]) && record(value) ? merge(base[key],value) : value]);
  return { ...base, ...Object.fromEntries(entries) };
}

async function settings(ctx) {
  const defaults = ctx.yaml.parse(await readFile(join(import.meta.dir,"../../theme.yaml"),"utf8"));
  const { theme, themes, language } = ctx.config;
  const [key,options] = Object.entries(theme)[0];
  const config = merge(defaults,merge(themes?.[key]?.options ?? {},options));
  const size = config.per_page;
  if (!Number.isSafeInteger(size) || size < 1) throw Error("Explo per_page must be a positive integer");
  const locales = new Map([["zh","zh_CN"],["en","en_US"]]);
  const pick = tag => locales.get(String(tag).toLowerCase().split(/[-_.@]/)[0]);
  const locale = pick(language ?? process.env.NGWG_LANG) || pick(config.default_language) || "en_US";
  const t = ctx.yaml.parse(await readFile(join(import.meta.dir,`../../i18n/${locale}.yaml`),"utf8"));
  return { theme:config, path:config.docs.path, size, t };
}

function separateDocuments(site,path) {
  // Keep the array identity passed to subsequent helpers. Never change the
  // source kind or layout cached by Core across incremental rebuilds.
  const documents = new Set(site.posts.filter(p => content.isDoc(p,path)));
  const asPage = p => {
    const { tags, _prev, _next, ...meta } = p.meta;
    return { ...p, kind:"page", meta };
  };
  site.pages = site.pages.map(p => content.isDoc(p,path) ? asPage(p) : p);
  site.hiddenPosts = site.hiddenPosts.filter(p => {
    if (!content.isDoc(p,path)) return true;
    site.pages.push(asPage(p));
    return false;
  });
  if (!documents.size) return;
  for (const p of documents) site.pages.push(asPage(p));
  const articles = group => group.filter(p => !documents.has(p));
  const posts = articles(site.posts);
  site.posts.length = 0;
  for (const [i,p] of posts.entries()) {
    p.meta._prev = posts[i-1] ?? null;
    p.meta._next = posts[i+1] ?? null;
    site.posts.push(p);
  }
  site.archives = site.archives.map(year => ({ ...year, posts:articles(year.posts) })).filter(year => year.posts.length);
  for (const index of [site.tags,site.categories]) {
    for (const [name,group] of Object.entries(index)) {
      index[name] = articles(group);
      if (!index[name].length) delete index[name];
    }
  }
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
  async buildData(ctx,site) {
    const { theme, path, size, t } = await settings(ctx);
    separateDocuments(site,path);
    const data = content.collections(site.pages,path,t.uncategorized);
    const claimed = new Set([...site.pages,...site.posts,...site.hiddenPosts].map(p => p.url.replace(/\/*$/,"/")));
    overviews(ctx,site,data,path,claimed);
    const feed = [...site.posts,...data.updates].sort(content.recent);
    const total = Math.max(1,Math.ceil(feed.length / size));
    const postBatches = Math.max(1,Math.ceil(site.posts.length / size));
    const explo = { ...data, posts:site.posts, feed, notes:new Set(data.updates), size, total };
    const deployTasks = [];
    if (theme.search.enabled) deployTasks.push(catalog(ctx.helpers,site,explo,path,t));
    // Core supplies the full HTML routes covered by its article pagination.
    // Additional batches and fragments never enter the site page collection.
    for (let current = 2; current <= total; current++) {
      const url = `/page/${current}/`;
      if (claimed.has(url)) throw Error(`Explo feed route ${url} conflicts with a source page`);
      const context = { site, theme, page:{ pagination:{ current } } };
      deployTasks.push({ url:url + "cards.html", template:"cards", templateExt:".ejs", context });
      if (current > postBatches) deployTasks.push({ url:url + "index.html", template:"index", templateExt:".ejs", context });
    }
    return { explo, deployTasks };
  }
};

export default { helpers:[helper] };

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import content from "../../lib/collections.cjs";

// buildData has no merged theme or translation context. Apply Core's
// precedence to the settings needed for routing before templates run.
async function settings(ctx) {
  const defaults = ctx.yaml.parse(await readFile(join(import.meta.dir,"../../theme.yaml"),"utf8"));
  const { theme, themes, language } = ctx.config;
  const [key,options] = Object.entries(theme)[0];
  const declared = themes?.[key]?.options;
  const path = options?.docs?.path ?? declared?.docs?.path ?? defaults.docs.path;
  const size = options?.per_page ?? declared?.per_page ?? defaults.per_page;
  if (!Number.isSafeInteger(size) || size < 1) throw Error("Explo per_page must be a positive integer");
  const fallback = options?.default_language ?? declared?.default_language ?? defaults.default_language;
  const locales = new Map([["zh","zh_CN"],["en","en_US"]]);
  const pick = tag => locales.get(String(tag).toLowerCase().split(/[-_.@]/)[0]);
  const locale = pick(language ?? process.env.NGWG_LANG) || pick(fallback) || "en_US";
  const { uncategorized } = ctx.yaml.parse(await readFile(join(import.meta.dir,`../../i18n/${locale}.yaml`),"utf8"));
  return { path, size, uncategorized };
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

const helper = {
  name:"explo-content", version:"0.1.0", helpers:{},
  async buildData(ctx,site) {
    const { path, size, uncategorized } = await settings(ctx);
    separateDocuments(site,path);
    const data = content.collections(site.pages,site.posts,path,uncategorized);
    const claimed = new Set([...site.pages,...site.posts,...site.hiddenPosts].map(p => p.url.replace(/\/*$/,"/")));
    overviews(ctx,site,data,path,claimed);
    const feed = [...site.posts,...data.updates].sort(content.recent);
    const total = Math.max(1,Math.ceil(feed.length / size));
    const postBatches = Math.max(1,Math.ceil(site.posts.length / size));
    const continuations = new Set();
    // Core already emits routes for post batches. Only supply missing
    // routes, including on sites consisting entirely of updates.
    for (let current = 2; current <= total; current++) {
      const url = `/page/${current}/`;
      if (claimed.has(url)) throw Error(`Explo feed route ${url} conflicts with a source page`);
      if (current <= postBatches) continue;
      const page = { kind:"page", url, meta:{ layout:"index", hidden:true, noindex:true }, pagination:{ current } };
      continuations.add(page);
      site.pages.push(page);
    }
    return { explo:{ ...data, posts:site.posts, feed, notes:new Set(data.updates), size, total, continuations, fragments:new Map() } };
  },
  async afterDeploy(ctx,{ site, publicDir }) {
    const { continuations, fragments, catalog, total } = site.extra.explo;
    // The extra index tasks are transport pages, never search or SEO entries.
    site.pages = site.pages.filter(p => !continuations.has(p));
    for (let batch = 2; batch <= total; batch++) {
      const html = fragments.get(batch);
      if (!html) throw Error(`Missing Explo feed batch ${batch}`);
      await writeFile(join(publicDir,"page",String(batch),"cards.html"),html,{ flag:"wx" });
    }
    if (catalog) await writeFile(join(publicDir,"assets","explo-catalog.json"),JSON.stringify(catalog),{ flag:"wx" });
  }
};

export default { helpers:[helper] };

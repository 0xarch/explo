const stamp = p => +new Date(p.meta.date || p.meta._fileDate || 0) || 0;
const recent = (a,b) => Number(!!b.meta.pinned) - Number(!!a.meta.pinned) || stamp(b) - stamp(a);
const isCategoryPage = p => p.meta?.layout === "doc-category";
const isDoc = (p,path) => isCategoryPage(p) || p.meta?.layout === "doc" || !!path && p.url?.startsWith(path);

function highlights(feed,{ type, tint }) {
  const valid = value => typeof value === "string" && /^(?:(?:primary|secondary|tertiary)(?:_container)?|surface|outline)$/.test(value);
  if (!["all","post","update"].includes(type)) throw Error("Explo highlight.type must be all, post or update");
  if (!Array.isArray(tint) || !tint.every(valid)) throw Error("Explo highlight.tint must be an array of color roles");
  const colors = new Map();
  // Rank once across all batches, independently of pinned display order.
  if (tint.length) {
    const items = feed.filter(p => type === "all" || type === (p.kind === "post" ? "post" : "update"));
    items.sort((a,b) => stamp(b) - stamp(a));
    items.slice(0,tint.length).forEach((p,i) => colors.set(p.url,tint[i]));
  }
  for (const p of feed) {
    if (p.meta.tint == null) continue;
    if (!valid(p.meta.tint)) throw Error(`Explo invalid tint for ${p.url}`);
    colors.set(p.url,p.meta.tint);
  }
  return colors;
}

function taxonomy(p,field,path,uncategorized) {
  const value = p.meta[field] ?? (field === "categories" ? p.meta.category : null);
  const names = Array.isArray(value) ? value.map(String).filter(s => s.trim()) :
    String(value ?? "").split(/[,，]/).map(s => s.trim()).filter(Boolean);
  if (!isDoc(p,path)) return names;
  if (field === "tags") return [];
  const categories = [...new Set(names.map(name => name.trim()).filter(Boolean))];
  return categories.length ? categories : [uncategorized];
}

function collections(pages,path,uncategorized) {
  // Core applies publication rules, including the include-drafts override.
  const visible = pages.filter(p => !p.meta.hidden);
  const docs = visible.filter(p => isDoc(p,path));
  const chapters = docs.filter(p => !isCategoryPage(p)).sort((a,b) =>
    (a.meta.order ?? 999) - (b.meta.order ?? 999) || a.url.localeCompare(b.url));
  const sections = new Map(), categoryPages = new Map();
  for (const chapter of chapters) {
    for (const name of taxonomy(chapter,"categories",path,uncategorized)) {
      if (!sections.has(name)) sections.set(name,[]);
      sections.get(name).push(chapter);
    }
  }
  for (const p of docs.filter(isCategoryPage)) {
    const [name] = taxonomy(p,"categories",path,uncategorized);
    if (!categoryPages.has(name)) categoryPages.set(name,p);
  }
  const timeline = visible.find(p => p.meta.layout === "updates");
  const updates = timeline ? visible.filter(p => p !== timeline && !isDoc(p,path) && p.url.startsWith(timeline.url)).sort(recent) : [];
  return { visible, chapters, sections, categoryPages, timeline, updates };
}

module.exports = { stamp, recent, isDoc, taxonomy, collections, highlights };

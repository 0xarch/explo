const stamp = p => +new Date(p.meta.date || p.meta._fileDate || 0) || 0;
const recent = (a,b) => Number(!!b.meta.pinned) - Number(!!a.meta.pinned) || stamp(b) - stamp(a);
const isCategoryPage = p => p.meta?.layout === "doc-category";
const isDoc = (p,path) => isCategoryPage(p) || p.meta?.layout === "doc" || !!path && p.url?.startsWith(path);

function taxonomy(p,field,path,uncategorized) {
  const value = p.meta[field] ?? (field === "categories" ? p.meta.category : null);
  const names = Array.isArray(value) ? value.map(String).filter(s => s.trim()) :
    String(value ?? "").split(/[,，]/).map(s => s.trim()).filter(Boolean);
  if (!isDoc(p,path)) return names;
  if (field === "tags") return [];
  const categories = [...new Set(names.map(name => name.trim()).filter(Boolean))];
  return categories.length ? categories : [uncategorized];
}

function collections(pages,posts,path,uncategorized) {
  const visible = pages.filter(p => !p.meta.hidden && !p.meta.draft);
  const docs = [...visible,...posts].filter(p => isDoc(p,path));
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
  const timeline = visible.find(p => p.meta.layout === "updates") || visible.find(p => p.meta.layout === "dynamic");
  const updates = timeline ? visible.filter(p => p !== timeline && !isDoc(p,path) && p.url.startsWith(timeline.url)).sort(recent) : [];
  return { visible, chapters, sections, categoryPages, timeline, updates };
}

module.exports = { stamp, recent, isDoc, taxonomy, collections };

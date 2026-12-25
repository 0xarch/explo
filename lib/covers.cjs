const { posix } = require("node:path");
const { readFileSync } = require("node:fs");

function sourcePath(item,pathname) {
  let file;
  try { file = decodeURIComponent(pathname); } catch { file = pathname; }
  const target = posix.join(posix.dirname(item.relPath),file);
  if (target === ".." || target.startsWith("../") || /[\\\x00-\x1f]/.test(target)) return "";
  return target;
}

// Older Ngwg-files builds only rewrite inline images. Match their original
// and published references by position, never by basename or a guessed hash.
const indexes = new WeakMap();
function inlineAssets(site) {
  if (indexes.has(site.archives)) return indexes.get(site.archives);
  const assets = new Map();
  const links = text => Array.from(text.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g),m => m[1]);
  const posts = site.archives.flatMap(year => year.posts);
  for (const page of [...posts,...site.hiddenPosts,...site.pages]) {
    if (!page.body?.includes("/assets/images/") || !page.path || !page.relPath) continue;
    let source;
    try { source = readFileSync(page.path,"utf8"); } catch { continue; }
    const original = links(source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/,""));
    const published = links(page.body);
    if (original.length !== published.length) continue;
    published.forEach((src,i) => {
      if (src !== original[i] && src.startsWith("/assets/images/")) assets.set(sourcePath(page,original[i]),src);
    });
  }
  indexes.set(site.archives,assets);
  return assets;
}

module.exports = function coverUrl(site,item,url) {
  const value = item.meta?.cover || item.meta?.image;
  if (typeof value !== "string" || !value.trim()) return "";
  const src = value.trim();
  if (/^(?:https?:)?\/\//i.test(src)) return URL.canParse(src,"https://localhost/") ? src : "";
  if (/^[^/?#]*:|\\|[\x00-\x1f]|^[?#]/.test(src)) return "";
  if (src.startsWith("/") || !item.relPath) return url(src);
  // A relative value means the parser left this field unresolved. Ordinary
  // assets mirror the source tree even when the article has a permalink.
  const pathname = src.split(/[?#]/,1)[0];
  const target = sourcePath(item,pathname);
  if (!target) return "";
  const asset = inlineAssets(site).get(target) || "/" + target.split("/").map(encodeURIComponent).join("/");
  return url(asset + src.slice(pathname.length));
};

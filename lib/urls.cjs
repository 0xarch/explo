function siteUrl(h,base,value) {
  const path = String(value || "").trim();
  if (/^https?:\/\//i.test(path) || path.startsWith("#")) return path;
  if (/^[^/?#]*:|\\|[\x00-\x1f]/.test(path)) return "#";
  return h.filesUrl("/" + path.replace(/^\/+/,""),base);
}

function coverUrl(item,url) {
  const value = item.meta?.cover || item.meta?.image;
  if (typeof value !== "string") return "";
  const src = value.trim();
  if (/^(?:https?:)?\/\//i.test(src)) return URL.canParse(src,"https://localhost/") ? src : "";
  // Ngwg-files rewrites local covers at parse time. An unresolved relative
  // path has no published target and must not resolve against a feed route.
  return /^\/(?!\/)/.test(src) && !/[\\\x00-\x1f]/.test(src) ? url(src) : "";
}

module.exports = { siteUrl, coverUrl };

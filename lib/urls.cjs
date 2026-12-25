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

// Run before segmentation so the browser, script-free reader and feeds all
// receive the same published URLs, including responsive image candidates.
function content(h,base,html) {
  if (!html || base === "/") return html || "";
  const root = siteUrl(h,base,"/");
  const rewrite = new HTMLRewriter();
  rewrite.on("[srcset]", {
    element(node) {
      const srcset = node.getAttribute("srcset").replace(/(^\s*|,\s*)\/(?!\/)/g,(_,prefix) => prefix + root);
      node.setAttribute("srcset",srcset);
    }
  });
  for (const attr of ["href","src","poster"]) {
    rewrite.on("[" + attr + "]", {
      element(node) {
        const path = node.getAttribute(attr);
        if (/^\/(?!\/)/.test(path)) node.setAttribute(attr,siteUrl(h,base,path));
      }
    });
  }
  return rewrite.transform(html);
}

module.exports = { siteUrl, coverUrl, content };

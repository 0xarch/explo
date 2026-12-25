// Ngwg emits root-relative candidates, including in lazy article fragments.
export function withBase(srcset,root) {
  return srcset.replace(/(^\s*|,\s*)\/(?!\/)/g,(_,prefix) => prefix + root);
}

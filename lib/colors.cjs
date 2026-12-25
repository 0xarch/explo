const { presets } = require("./presets.js");
const { schemes, tones } = require("./tones.js");

const palettes = new Map();
const names = Object.keys(schemes);
function colorName(value) {
  const color = String(value ?? '').trim().toLowerCase();
  if (/^#[\da-f]{3}$/.test(color)) return color.replace(/[\da-f]/g,'$&$&');
  if (/^#[\da-f]{6}$/.test(color) || Object.hasOwn(presets,color) || ['auto','hero'].includes(color)) return color;
}
function schemeName(value) {
  const key = String(value ?? '').replace(/[\s_-]/g,'').toLowerCase();
  return names.find(name => name.toLowerCase() === key);
}
function cached(hex,scheme) {
  const key = hex + scheme;
  if (!palettes.has(key)) palettes.set(key,tones(hex,scheme));
  return palettes.get(key);
}
module.exports = function colors(site, page) {
  const color = colorName(page?.color) || colorName(site.color) || 'iris';
  const scheme = schemeName(page?.scheme) || schemeName(site.scheme) || 'Explo';
  let css = ':root' + cached(presets.iris,scheme);
  if (color.startsWith('#')) css += `:root[data-color="${color}"]` + cached(color,scheme);
  for (const [name,hex] of Object.entries(presets)) {
    if (name !== 'iris') css += `:root[data-color=${name}]` + cached(hex,scheme);
  }
  return { color, scheme, css, names, presets };
};

const { TonalPalette, argbFromHex, hexFromArgb } = require("@material/material-color-utilities");

const palettes = new Map();
function tones(name, color) {
  const palette = TonalPalette.fromInt(argbFromHex(color));
  const neutral = TonalPalette.fromHueAndChroma(palette.hue, 3);
  const variant = TonalPalette.fromHueAndChroma(palette.hue, 7);
  const secondary = TonalPalette.fromHueAndChroma(palette.hue, 15);
  const pair = (light, dark, source = palette) =>
    `light-dark(${hexFromArgb(source.tone(light))},${hexFromArgb(source.tone(dark))})`;
  return "[data-palette=" + name + "]{" +
    "--primary:" + pair(40,80) + ";" +
    "--on-primary:" + pair(100,20) + ";" +
    "--paper:" + pair(99,6,neutral) + ";" +
    "--ink:" + pair(10,92,neutral) + ";" +
    "--secondary:" + pair(31,81,variant) + ";" +
    "--line:" + pair(82,32,variant) + ";" +
    "--low:" + pair(96,10,neutral) + ";" +
    "--surface:" + pair(93,15,neutral) + ";" +
    "--tonal:" + pair(90,30,secondary) + ";" +
    "--deep:" + pair(21,92,secondary) + "}";
}

// Compute HCT tones once per site seed. Only the CSS travels to the browser.
module.exports = function colors(seed) {
  const iris = /^#[\da-f]{6}$/i.test(seed) ? seed : "#625886";
  if (!palettes.has(iris)) {
    const seeds = { iris, ocean:"#005eb9", forest:"#006c51", rose:"#ab295c", amber:"#925000" };
    palettes.set(iris, Object.entries(seeds).map(([name,value]) => tones(name,value)).join(""));
  }
  return palettes.get(iris);
};

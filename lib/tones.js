import {
  Hct, TonalPalette, argbFromHex, hexFromArgb, SchemeTonalSpot, SchemeExpressive,
  SchemeVibrant, SchemeRainbow, SchemeFruitSalad, SchemeNeutral, SchemeMonochrome,
  SchemeContent, SchemeFidelity
} from "@material/material-color-utilities";

export const schemes = {
  Explo:null, TonalSpot:SchemeTonalSpot, Expressive:SchemeExpressive,
  Vibrant:SchemeVibrant, Rainbow:SchemeRainbow, FruitSalad:SchemeFruitSalad,
  Neutral:SchemeNeutral, Monochrome:SchemeMonochrome, Content:SchemeContent, Fidelity:SchemeFidelity
};

const roles = {
  primary:'primary', 'on-primary':'onPrimary', 'primary-container':'primaryContainer',
  'on-primary-container':'onPrimaryContainer', 'secondary-fill':'secondary', 'on-secondary':'onSecondary',
  tertiary:'tertiary', 'on-tertiary':'onTertiary', 'tertiary-container':'tertiaryContainer',
  'on-tertiary-container':'onTertiaryContainer', paper:'surface', ink:'onSurface',
  secondary:'onSurfaceVariant', line:'outlineVariant', low:'surfaceContainerLow', surface:'surfaceContainer',
  tonal:'secondaryContainer', deep:'onSecondaryContainer'
};

export function tones(color, scheme = 'Explo') {
  const Scheme = schemes[scheme];
  if (Scheme) {
    const source = Hct.fromInt(argbFromHex(color));
    const light = new Scheme(source,false,0);
    const dark = new Scheme(source,true,0);
    return '{' + Object.entries(roles).map(([name,role]) =>
      `--${name}:light-dark(${hexFromArgb(light[role])},${hexFromArgb(dark[role])})`).join(';') + '}';
  }
  const palette = TonalPalette.fromInt(argbFromHex(color));
  const neutral = TonalPalette.fromHueAndChroma(palette.hue, 3);
  const variant = TonalPalette.fromHueAndChroma(palette.hue, 7);
  const secondary = TonalPalette.fromHueAndChroma(palette.hue, 15);
  const tertiary = TonalPalette.fromHueAndChroma((palette.hue + 60) % 360, 24);
  const pair = (light, dark, source = palette) =>
    `light-dark(${hexFromArgb(source.tone(light))},${hexFromArgb(source.tone(dark))})`;
  return "{" +
    "--primary:" + pair(40,80) + ";" +
    "--on-primary:" + pair(100,20) + ";" +
    "--primary-container:" + pair(90,30) + ";" +
    "--on-primary-container:" + pair(20,90) + ";" +
    "--secondary-fill:" + pair(40,80,secondary) + ";" +
    "--on-secondary:" + pair(100,20,secondary) + ";" +
    "--tertiary:" + pair(40,80,tertiary) + ";" +
    "--on-tertiary:" + pair(100,20,tertiary) + ";" +
    "--tertiary-container:" + pair(90,30,tertiary) + ";" +
    "--on-tertiary-container:" + pair(20,90,tertiary) + ";" +
    "--paper:" + pair(99,6,neutral) + ";" +
    "--ink:" + pair(10,92,neutral) + ";" +
    "--secondary:" + pair(31,81,variant) + ";" +
    "--line:" + pair(82,32,variant) + ";" +
    "--low:" + pair(96,10,neutral) + ";" +
    "--surface:" + pair(93,15,neutral) + ";" +
    "--tonal:" + pair(90,30,secondary) + ";" +
    "--deep:" + pair(21,92,secondary) + "}";
}

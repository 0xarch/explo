import { QuantizerMap, Score, argbFromRgb, hexFromArgb } from '@material/material-color-utilities';
export { tones } from '../lib/tones.js';

// Keep the displayed image independent of CORS and sample a small copy.
export async function imageSeed(src) {
  const image = new Image();
  if (new URL(src,document.baseURI).origin !== location.origin) image.crossOrigin = 'anonymous';
  image.src = src;
  await image.decode();
  const canvas = document.createElement('canvas');
  const scale = Math.min(1,64 / Math.max(image.naturalWidth,image.naturalHeight));
  canvas.width = Math.max(1,Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1,Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  context.drawImage(image,0,0,canvas.width,canvas.height);
  const { data } = context.getImageData(0,0,canvas.width,canvas.height);
  const pixels = [];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i+3] >= 128) pixels.push(argbFromRgb(data[i],data[i+1],data[i+2]));
  }
  if (!pixels.length) return null;
  // The bounded thumbnail lets us score an exact, repeatable color histogram.
  const colors = QuantizerMap.quantize(pixels);
  const [seed] = Score.score(colors,{ desired:1, fallbackColorARGB:0 });
  return seed ? hexFromArgb(seed) : null;
}

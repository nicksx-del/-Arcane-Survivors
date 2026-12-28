// Recortes da folha de arte: [largura, altura, x do corpo, y dos pés], em pixels da folha original.
const FRAMES = {
  kaito: { idle: [120.0, 116.0, 63.0, 110.5], attack: [155.8, 150.0, 64.8, 143.8], ult: [126.5, 184.0, 46.8, 173.0] },
  ryuji: { idle: [112.5, 116.5, 50.5, 109.5], attack: [158.5, 140.8, 49.5, 122.8], ult: [144.8, 198.0, 76.0, 176.0] },
  lilith: { idle: [121.0, 129.2, 66.0, 123.2], attack: [131.0, 174.0, 67.0, 160.0], ult: [149.8, 191.0, 70.0, 175.0] },
  mizuki: { idle: [107.0, 96.2, 57.8, 86.0], attack: [128.2, 140.2, 67.8, 124.2], ult: [181.2, 194.0, 96.2, 170.0] },
  sora: { idle: [122.0, 108.2, 58.0, 97.2], attack: [146.2, 162.2, 75.0, 147.2], ult: [180.0, 202.0, 90.0, 177.0] },
  haru: { idle: [119.0, 120.8, 62.0, 106.8], attack: [144.8, 164.0, 74.8, 142.0], ult: [180.0, 199.0, 93.0, 162.0] },
};

function load(name) {
  const img = new Image();
  img.src = new URL(`../assets/${name}.webp`, import.meta.url).href;
  return img;
}
export const faceUrl = (char) => new URL(`../assets/${char}-face.webp`, import.meta.url).href;
export const FOX = load('haru-fox');
export const SPRITES = Object.fromEntries(Object.entries(FRAMES).map(([char, frames]) => [
  char, Object.fromEntries(Object.entries(frames).map(([f, box]) => [f, { img: load(`${char}-${f}`), box }])),
]));

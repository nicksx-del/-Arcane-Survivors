// Recortes das folhas de arte: [largura, altura, x do corpo, y dos pés], em pixels da primeira folha.
const FRAMES = {
  kaito: { idle: [120.0, 116.0, 63.0, 110.5], attack: [155.8, 150.0, 64.8, 143.8], ult: [126.5, 184.0, 46.8, 173.0] },
  ryuji: { idle: [112.5, 116.5, 50.5, 109.5], attack: [158.5, 140.8, 49.5, 122.8], ult: [144.8, 198.0, 76.0, 176.0] },
  lilith: { idle: [121.0, 129.2, 66.0, 123.2], attack: [131.0, 174.0, 67.0, 160.0], ult: [149.8, 191.0, 70.0, 175.0] },
  mizuki: { idle: [107.0, 96.2, 57.8, 86.0], attack: [128.2, 140.2, 67.8, 124.2], ult: [181.2, 194.0, 96.2, 170.0] },
  sora: { idle: [122.0, 108.2, 58.0, 97.2], attack: [146.2, 162.2, 75.0, 147.2], ult: [180.0, 202.0, 90.0, 177.0] },
  haru: { idle: [119.0, 120.8, 62.0, 106.8], attack: [144.8, 164.0, 74.8, 142.0], ult: [180.0, 199.0, 93.0, 162.0] },
  rin: { idle: [128.9, 108.5, 66.6, 101.7], attack: [168.0, 128.5, 57.1, 125.1], ult: [163.2, 168.3, 82.3, 154.7] },
  miyu: { idle: [126.5, 116.3, 59.8, 104.0], attack: [148.2, 132.3, 71.4, 119.0], ult: [197.2, 208.1, 108.1, 191.8] },
  kurohime: { idle: [112.9, 103.0, 57.1, 96.9], attack: [136.7, 124.4, 65.3, 116.3], ult: [170.0, 205.4, 89.4, 183.3] },
  dante: { idle: [117.6, 120.0, 54.4, 108.1], attack: [151.6, 131.9, 72.1, 122.4], ult: [183.6, 217.6, 109.5, 191.8] },
  shirogane: { idle: [126.5, 110.2, 53.0, 100.6], attack: [146.9, 133.6, 74.1, 122.1], ult: [175.1, 204.7, 86.4, 190.1] },
  yuna: { idle: [114.2, 104.0, 57.1, 96.6], attack: [142.1, 119.3, 81.3, 103.4], ult: [208.4, 215.9, 113.9, 191.1] },
  dimensao: { idle: [129.0, 133.2, 65.8, 127.9] },
  sombras: { idle: [130.2, 127.9, 63.7, 121.9] },
  sagrada: { idle: [113.9, 137.8, 52.4, 131.3] },
  gelo: { idle: [113.2, 134.8, 56.4, 129.5] },
  chamas: { idle: [116.4, 131.1, 58.4, 125.1] },
  caos: { idle: [118.2, 132.9, 55.7, 127.7] },
  despertar: { idle: [147.2, 151.6, 69.5, 146.2] },
  vazio: { idle: [149.1, 155.8, 73.7, 150.4] },
  deusa: { idle: [138.8, 150.0, 69.4, 140.8] },
  ren: { idle: [181.9, 135.4, 98.6, 131.1] },
  marina: { idle: [179.8, 137.3, 84.1, 131.1] },
  kaizen: { idle: [202.8, 135.4, 71.0, 131.1] },
  celeste: { idle: [189.5, 137.3, 91.9, 133.0] },
  takeshi: { idle: [182.4, 130.4, 87.4, 126.1] },
  meiko: { idle: [185.2, 142.5, 87.9, 136.8] },
  daichi: { idle: [175.8, 135.4, 83.1, 129.2] },
};

function load(name) {
  const img = new Image();
  img.src = new URL(`../assets/${name}.webp`, import.meta.url).href;
  return img;
}
const foeArt = (type) => `foe-${type === 'fragmento' ? 'cisao' : type}`; // o fragmento é uma Cisão pequena
export const foeUrl = (type) => new URL(`../assets/${foeArt(type)}.webp`, import.meta.url).href;
const foes = {};
export const foe = (type) => foes[type] ??= load(foeArt(type));
const flashes = {};
// silhueta branca do golpe recebido
export function foeFlash(type) {
  const img = foe(type);
  if (flashes[type] || !img.naturalWidth) return flashes[type];
  const canvas = Object.assign(document.createElement('canvas'), { width: img.naturalWidth, height: img.naturalHeight });
  const c = canvas.getContext('2d');
  c.drawImage(img, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = '#fff';
  c.fillRect(0, 0, canvas.width, canvas.height);
  return flashes[type] = canvas;
}
export const faceUrl = (char) => new URL(`../assets/${char}-face.webp`, import.meta.url).href;
export const FOX = load('haru-fox');
// Carrega os quadros só quando o herói aparece. Quem tem um desenho só usa o mesmo em toda ação.
const cache = {};
export function sprite(char, frame) {
  cache[char] ??= Object.fromEntries(Object.entries(FRAMES[char]).map(([f, box]) => [f, { img: load(`${char}-${f}`), box }]));
  return cache[char][frame] ?? cache[char].idle;
}

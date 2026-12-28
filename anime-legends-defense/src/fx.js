// Efeitos visuais: ataques, impactos, mortes e supremas. Só lê eventos da simulação; nunca altera a partida.
import { MAP, TOWERS } from './data.js';

const TAU = Math.PI * 2;
const INK = '#161226';
const { sin, cos, min, max, random, hypot, atan2 } = Math;

// Como cada herói ataca. shot = desenho do projétil; slash = número de cortes; slam = pancada no chão.
export const ATTACKS = {
  lilith: { shot: 'chain' }, kaito: { slash: 2, size: 34 }, haru: { shot: 'fox', size: 1.2 }, ryuji: { shot: 'fire', size: 1.1 },
  sora: { shot: 'ice' }, mizuki: { shot: 'crystal' }, rin: { slash: 3, size: 27 }, miyu: { shot: 'star' },
  kurohime: { shot: 'talisman' }, dante: { shot: 'fire', size: 1.45 }, shirogane: { shot: 'rune' }, yuna: { beam: true },
  ren: { shot: 'blade', size: 1.35 }, marina: { shot: 'water', size: 1.15 }, kaizen: { slam: true, size: 44 }, celeste: { shot: 'feather' },
  takeshi: { shot: 'blade', size: 1.35 }, meiko: { shot: 'snow', size: 1.1 }, daichi: { shot: 'sun' }, despertar: { slash: 2, size: 46 },
  vazio: { shot: 'void', size: 1.3 }, deusa: { shot: 'halo', size: 1.2 }, dimensao: { shot: 'void' }, sombras: { shot: 'wisp', size: 1.1 },
  sagrada: { shot: 'halo' }, gelo: { pulse: true }, chamas: { shot: 'fire' }, caos: { clones: true },
};

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, k) => {
  const B = rgb(b);
  return `#${rgb(a).map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
};
const palettes = {};
const paletteOf = (color) => (palettes[color] ??= { core: mix(color, '#ffffff', 0.78), mid: color, dark: mix(color, '#12081f', 0.62) });

// Brilho pré-pintado por cor: bem mais barato que shadowBlur ou gradiente por quadro.
const glows = {};
let lean = false; // aparelho lento ou efeitos reduzidos: sem brilhos grandes, menos partículas
function glowOf(color) {
  if (glows[color]) return glows[color];
  const s = document.createElement('canvas');
  s.width = s.height = 64;
  const c = s.getContext('2d');
  const [r, g, b] = rgb(color);
  const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
  grad.addColorStop(0.35, `rgba(${r},${g},${b},.45)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  c.fillStyle = grad;
  c.fillRect(0, 0, 64, 64);
  return (glows[color] = s);
}
function glow(c, x, y, r, color, alpha = 1) {
  if (r <= 0 || alpha <= 0 || (lean && r > 30)) return;
  const { globalAlpha, globalCompositeOperation } = c;
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = min(1, alpha);
  c.drawImage(glowOf(color), x - r, y - r, r * 2, r * 2);
  c.globalAlpha = globalAlpha;
  c.globalCompositeOperation = globalCompositeOperation;
}
function shape(c, points, fill, ink = 0) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  if (ink) { c.strokeStyle = INK; c.lineWidth = ink; c.lineJoin = 'round'; c.stroke(); }
  c.fillStyle = fill;
  c.fill();
}
const disc = (c, x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, max(0, r), 0, TAU); c.fill(); };
const ring = (c, x, y, rx, ry, color, width) => { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.ellipse(x, y, max(0, rx), max(0, ry), 0, 0, TAU); c.stroke(); };
const star = (c, x, y, r, inner, tips, rot, fill, ink) => shape(c, Array.from({ length: tips * 2 }, (_, i) => {
  const a = rot + (i * Math.PI) / tips;
  const q = i % 2 ? r * inner : r;
  return [x + cos(a) * q, y + sin(a) * q];
}), fill, ink);
// lâmina em meia-lua, da ponta `from` à ponta `to`
function crescent(c, x, y, r, from, to, thick, fill) {
  if (to - from < 0.05) return;
  const mid = (from + to) / 2;
  c.beginPath();
  c.arc(x, y, r, from, to);
  c.quadraticCurveTo(x + cos(mid) * (r - thick) * 1.25, y + sin(mid) * (r - thick) * 1.25, x + cos(from) * r, y + sin(from) * r);
  c.fillStyle = fill;
  c.fill();
}
function chain(c, x0, y0, x1, y1, color, dark) {
  const n = max(1, Math.round(hypot(x1 - x0, y1 - y0) / 9));
  const a = atan2(y1 - y0, x1 - x0);
  for (const [stroke, w] of [[dark, 4], [color, 2]]) {
    c.strokeStyle = stroke;
    c.lineWidth = w;
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n;
      c.beginPath();
      c.ellipse(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 5.2, i % 2 ? 1.2 : 3, a, 0, TAU);
      c.stroke();
    }
  }
}

// Desenho de cada projétil, na origem e virado para o alvo (+x).
const SHOTS = {
  chain(c, p, now) { shape(c, [[13, 0], [2, -6], [5, 0], [2, 6]], p.core, 3); star(c, -2, 0, 5, 0.5, 4, now * 9, p.mid, 2); },
  fire(c, p, now) {
    for (const [r, f, w] of [[9, p.dark, 1], [7, p.mid, 0.8], [4, p.core, 0.5]]) {
      shape(c, [[r, 0], [r * 0.6, -r * 0.8], [-r * 0.6, -r * 0.8], [-r * 2.3 - sin(now * 40) * 3 * w, -r * 0.35], [-r * 1.3, 0], [-r * 2.5 + sin(now * 33) * 3 * w, r * 0.4], [-r * 0.6, r * 0.8], [r * 0.6, r * 0.8]], f);
    }
  },
  ice(c, p) { shape(c, [[15, 0], [2, -6], [-10, -2], [-7, 0], [-10, 2], [2, 6]], p.mid, 2.5); shape(c, [[15, 0], [2, -6], [-10, -2], [0, 0]], p.core); },
  crystal(c, p, now) { c.rotate(now * 7); shape(c, [[10, 0], [0, -6], [-10, 0], [0, 6]], p.mid, 2.5); shape(c, [[10, 0], [0, -6], [-10, 0]], p.core); },
  star(c, p, now) { star(c, 0, 0, 11, 0.42, 5, now * 8, p.mid, 2.5); star(c, 0, 0, 6, 0.42, 5, now * 8, p.core); },
  talisman(c, p, now) {
    c.rotate(sin(now * 22) * 0.35);
    shape(c, [[10, -5], [10, 5], [-10, 5], [-10, -5]], '#fff3dc', 2.5);
    c.strokeStyle = '#c2183f'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(-7, 0); c.lineTo(7, 0); c.moveTo(-3, -3); c.lineTo(-3, 3); c.moveTo(3, -3); c.lineTo(3, 3); c.stroke();
  },
  rune(c, p, now) { c.rotate(now * 5); star(c, 0, 0, 10, 0.866, 3, 0, p.dark, 2); star(c, 0, 0, 8, 0.866, 3, 0, p.mid); star(c, 0, 0, 5, 0.5, 3, -now * 9, p.core); },
  lance(c, p) { shape(c, [[24, 0], [8, -5], [11, -1.6], [-22, -1.3], [-22, 1.3], [11, 1.6], [8, 5]], p.mid, 2.5); shape(c, [[24, 0], [8, -4], [-20, 0]], p.core); },
  blade(c, p, now) { const s = 1 + sin(now * 30) * 0.1; crescent(c, -9, 0, 16 * s, -1.25, 1.25, 9, p.dark); crescent(c, -9, 0, 15 * s, -1.1, 1.1, 7, p.mid); crescent(c, -8, 0, 14 * s, -0.8, 0.8, 4, p.core); },
  water(c, p, now) { const w = sin(now * 24); c.scale(1 + w * 0.12, 1 - w * 0.12); disc(c, 0, 0, 9, p.dark); disc(c, 0, 0, 7.5, p.mid); disc(c, -3, -3, 2.6, p.core); crescent(c, 0, 0, 7, 0.3, 1.9, 3, p.core); },
  feather(c, p, now) {
    c.rotate(sin(now * 16) * 0.2);
    shape(c, [[14, 0], [5, -5], [-9, -4], [-13, 0], [-9, 4], [5, 5]], p.mid, 2.5);
    shape(c, [[14, 0], [5, -4], [-9, -3], [-13, 0]], '#ffffff');
  },
  snow(c, p, now) {
    c.rotate(now * 6);
    for (const [color, w] of [[p.dark, 5], ['#ffffff', 2.4]]) {
      c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round';
      c.beginPath();
      for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; c.moveTo(0, 0); c.lineTo(cos(a) * 10, sin(a) * 10); c.moveTo(cos(a - 0.35) * 9, sin(a - 0.35) * 9); c.lineTo(cos(a) * 6, sin(a) * 6); c.lineTo(cos(a + 0.35) * 9, sin(a + 0.35) * 9); }
      c.stroke();
    }
  },
  sun(c, p, now) { star(c, 0, 0, 12, 0.62, 8, now * 5, p.mid, 2); disc(c, 0, 0, 5.5, p.core); },
  halo(c, p, now) { ring(c, 0, 0, 10, 10, p.dark, 5); ring(c, 0, 0, 10, 10, p.mid, 2.6); star(c, 0, 0, 7, 0.25, 4, now * 4, '#ffffff'); },
  void(c, p, now) { for (let i = 0; i < 3; i++) crescent(c, 0, 0, 13, now * 11 + i * 2.1, now * 11 + i * 2.1 + 1.5, 5, p.mid); disc(c, 0, 0, 8, p.core); disc(c, 0, 0, 6.8, '#0b0418'); },
  wisp(c, p, now) {
    const w = sin(now * 26) * 3;
    shape(c, [[9, 0], [5, -7], [-3, -7], [-15, -3 + w], [-8, 0], [-17, 4 - w], [-3, 7], [5, 7]], p.dark, 2);
    shape(c, [[7, 0], [4, -5], [-3, -5], [-10, w], [-3, 5], [4, 5]], p.mid);
    disc(c, 3, -2.4, 1.5, '#fff'); disc(c, 3, 2.4, 1.5, '#fff');
  },
};

// Partículas que cada elemento solta no impacto e no rastro.
const DUST = {
  fire: { shape: 'flame', g: -90, size: 5, life: 0.5 }, ice: { shape: 'shard', g: 260, size: 5, life: 0.5 }, light: { shape: 'twinkle', g: -20, size: 5, life: 0.55 },
  shadow: { shape: 'smoke', g: -30, size: 7, life: 0.55 }, water: { shape: 'drop', g: 320, size: 3.2, life: 0.55 }, wind: { shape: 'leaf', g: 20, size: 5, life: 0.6 }, earth: { shape: 'rock', g: 420, size: 5, life: 0.6 },
};

function drawParticle(c, p) {
  const k = p.life / p.max;
  const s = p.size * (p.shape === 'smoke' ? 1.7 - k : p.shape === 'flame' ? k * 1.2 : 0.35 + k * 0.65);
  c.globalAlpha = min(1, k * 1.8) * (p.shape === 'smoke' ? 0.5 : 1);
  if (p.shape === 'spark') {
    const v = hypot(p.vx, p.vy) || 1;
    const len = min(20, v * 0.055) * k;
    c.strokeStyle = p.color; c.lineWidth = s * 0.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - (p.vx / v) * len, p.y - (p.vy / v) * len); c.stroke();
  } else if (p.shape === 'smoke') disc(c, p.x, p.y, s, p.dark);
  else if (p.shape === 'flame') { disc(c, p.x, p.y, s, k > 0.6 ? p.core : k > 0.3 ? p.color : p.dark); }
  else if (p.shape === 'drop') { disc(c, p.x, p.y, s, p.color); disc(c, p.x - s * 0.3, p.y - s * 0.3, s * 0.4, '#fff'); }
  else if (p.shape === 'twinkle') star(c, p.x, p.y, s * 1.3, 0.22, 4, p.rot, p.core);
  else {
    const a = p.rot;
    const [w, h] = p.shape === 'leaf' ? [s * 1.3, s * 0.5] : p.shape === 'rock' ? [s, s * 0.8] : [s * 1.4, s * 0.55];
    shape(c, [[1, 0], [0, 1], [-1, 0.1], [0.1, -1]].map(([x, y]) => [p.x + cos(a) * x * w - sin(a) * y * h, p.y + sin(a) * x * w + cos(a) * y * h]), p.shape === 'shard' ? p.core : p.color, p.shape === 'rock' ? 2 : 0);
  }
}

export function createFx({ fox = null, face = () => null } = {}) {
  let shows = []; // { t, life, layer, draw(c, k, t) }; t negativo = ainda vai começar
  let parts = [];
  let shake = 0;
  let slow = 0;
  const hurt = new Map();
  const trails = new WeakMap();
  const fx = { calm: false };
  const density = () => (lean ? 0.35 : 1);
  const show = (layer, life, draw, delay = 0) => { if (shows.length < 260) shows.push({ t: -delay, life, layer, draw }); };
  const jolt = (v) => { if (!fx.calm) shake = min(9, max(shake, v)); };

  function burst(x, y, n, pal, o = {}) {
    const total = Math.ceil(n * density());
    for (let i = 0; i < total && parts.length < 520; i++) {
      const a = o.angle === undefined ? random() * TAU : o.angle + (random() - 0.5) * (o.spread ?? 1.4);
      const v = (o.speed ?? 130) * (0.35 + random() * 0.85);
      const life = (o.life ?? 0.4) * (0.6 + random() * 0.6);
      parts.push({ x: x + (random() - 0.5) * (o.area ?? 6), y: y + (random() - 0.5) * (o.areaY ?? o.area ?? 6), vx: cos(a) * v, vy: sin(a) * v - (o.up ?? 0), g: o.g ?? 0, life, max: life, size: (o.size ?? 4) * (0.6 + random() * 0.7), shape: o.shape ?? 'spark', color: o.color ?? pal.mid, core: pal.core, dark: pal.dark, rot: random() * TAU, vr: (random() - 0.5) * 14 });
    }
  }
  const dust = (x, y, n, pal, element, o) => burst(x, y, n, pal, { ...DUST[element], speed: 110, ...o });

  // estrela de impacto: pontas desiguais, contorno escuro e miolo branco
  const flash = (x, y, r, pal) => {
    const rot = random() * TAU;
    const tips = Array.from({ length: 14 }, (_, i) => (i % 2 ? 0.42 : 0.85 + random() * 0.75));
    show(1, 0.2, (c, k) => {
      const grow = r * (1.25 - k * k * 0.6);
      const spikes = (q) => tips.map((v, i) => { const a = rot + (i * TAU) / 14; return [x + cos(a) * v * grow * q, y + sin(a) * v * grow * q]; });
      glow(c, x, y, r * 2.6, pal.mid, k);
      c.globalAlpha = min(1, k * 2.2);
      shape(c, spikes(1), pal.mid, 3 * k + 1);
      shape(c, spikes(0.68 * min(1, k * 1.6)), '#ffffff');
    });
  };
  const wave = (x, y, r, color, width = 5, life = 0.38, delay = 0, layer = 0) => show(layer, life, (c, k) => {
    const q = 1 - k * k;
    c.globalAlpha = k;
    ring(c, x, y, r * q, r * q * 0.62, color, width * k + 0.5);
  }, delay);
  const cracks = (x, y, r, color, life) => {
    const arms = Array.from({ length: 7 }, (_, i) => {
      const a = (i * TAU) / 7 + random() * 0.5;
      const len = r * (0.6 + random() * 0.5);
      return [0, 0.35, 0.7, 1].map((q) => [x + cos(a + (random() - 0.5) * 0.5 * q) * len * q, y + sin(a + (random() - 0.5) * 0.5 * q) * len * q * 0.62]);
    });
    show(0, life, (c, k, t) => {
      const grow = min(1, t / 0.12);
      c.lineCap = 'round';
      for (const [stroke, w, a] of [['#1a0f14', 4.5, 0.75], [color, 1.6, k]]) {
        c.strokeStyle = stroke; c.globalAlpha = min(1, k * 2) * a;
        for (const arm of arms) {
          c.beginPath(); c.moveTo(x, y);
          arm.forEach(([px, py], i) => { if (i / 3 <= grow) { c.lineWidth = w * (1.2 - i * 0.25); c.lineTo(px, py); } });
          c.stroke();
        }
      }
    });
  };
  const stain = (x, y, r, color, life = 1.6) => show(0, life, (c, k) => {
    c.globalAlpha = k * 0.38;
    c.fillStyle = color;
    c.beginPath(); c.ellipse(x, y + 5, r, r * 0.55, 0, 0, TAU); c.fill();
  });
  const pillar = (x, y, w, pal, life = 0.5, delay = 0) => show(1, life, (c, k, t) => {
    const open = min(1, t / 0.08) * k;
    const top = y - 330;
    c.globalCompositeOperation = 'lighter';
    const grad = c.createLinearGradient(0, top, 0, y);
    grad.addColorStop(0, `${pal.mid}00`);
    grad.addColorStop(1, pal.mid);
    c.fillStyle = grad;
    c.fillRect(x - (w * open) / 2, top, w * open, y - top);
    c.globalAlpha = k * 0.7;
    c.fillRect(x - w * open * 0.16, top, w * open * 0.32, y - top); // miolo: a mesma luz somada de novo
    c.globalCompositeOperation = 'source-over';
    ring(c, x, y, w * (1.2 - k * 0.5), w * (1.2 - k * 0.5) * 0.4, pal.core, 3 * k);
  }, delay);

  // Impacto: um clarão comum mais a assinatura do elemento.
  function impact(x, y, pal, element, { power = 1, angle } = {}) {
      const r = 17 * power;
      flash(x, y, r, pal);
      burst(x, y, 9 * power, pal, { angle, spread: 2.4, speed: 330, color: pal.core, size: 5.5, life: 0.32 });
      dust(x, y, 7 * power, pal, element, { angle: element === 'earth' ? -1.57 : angle, spread: 3.4, speed: 170, size: DUST[element].size * 1.25 });
      if (element === 'ice') wave(x, y + 6, r * 2, pal.core, 3);
      else if (element === 'water') { wave(x, y + 6, r * 2.2, pal.core, 3); wave(x, y + 6, r * 1.5, pal.mid, 3, 0.4, 0.08); }
      else if (element === 'light') show(1, 0.22, (c, k) => { c.globalAlpha = k; c.fillStyle = pal.core; c.fillRect(x - 1.6 * k, y - r * 2.6, 3.2 * k, r * 5.2); c.fillRect(x - r * 2, y - 1.4 * k, r * 4, 2.8 * k); });
      else if (element === 'shadow') { const a = random() * TAU; show(1, 0.26, (c, k) => { for (let i = 0; i < 2; i++) crescent(c, x, y, r * (1.9 - k * 0.7), a + i * 3.14 + (1 - k) * 2, a + i * 3.14 + (1 - k) * 2 + 1.7 * k, 7 * k, pal.dark); }); }
      else if (element === 'wind') { const a = random() * TAU; show(1, 0.28, (c, k) => { for (let i = 0; i < 3; i++) crescent(c, x, y, r * (2 - k), a + i * 2.1 + (1 - k) * 4, a + i * 2.1 + (1 - k) * 4 + 1.4 * k, 4 * k, pal.core); }); }
      else if (element === 'fire') wave(x, y + 4, r * 1.8, pal.core, 4, 0.25);
  }
  const later = (delay, run) => { if (shows.length < 260) shows.push({ t: -delay, life: 0.001, layer: 1, draw() {}, run }); };

  function explosion(x, y, radius, pal, element) {
    wave(x, y + 4, radius * 1.12, pal.core, 7, 0.42);
    show(0, 0.32, (c, k) => { c.globalAlpha = k * 0.4; c.fillStyle = pal.mid; c.beginPath(); c.ellipse(x, y + 4, radius * (1.05 - k * 0.45), radius * (1.05 - k * 0.45) * 0.66, 0, 0, TAU); c.fill(); });
    show(1, 0.24, (c, k) => { glow(c, x, y, radius * 1.5, pal.mid, k); if (element === 'fire') { disc(c, x, y - 4, radius * 0.5 * (1.3 - k * 0.6), `${pal.mid}bb`); disc(c, x, y - 4, radius * 0.36 * k, pal.core); } });
    dust(x, y, radius * 0.2, pal, element, { speed: radius * 3, size: DUST[element].size * 1.3, up: element === 'shadow' ? 0 : 60 });
    if (element === 'fire') { burst(x, y, 4, pal, { shape: 'smoke', speed: 40, g: -50, size: 9, life: 0.8 }); stain(x, y, radius * 0.6, '#1a0d10'); }
    else if (element === 'ice') stain(x, y, radius * 0.8, '#e2f6ff', 1.2);
    else if (element === 'water') stain(x, y, radius * 0.7, pal.mid, 0.9);
    else if (element === 'shadow') show(1, 0.3, (c, k) => { disc(c, x, y, radius * 0.42 * k, '#0d0520'); ring(c, x, y, radius * 0.5 * k, radius * 0.5 * k, pal.mid, 4 * k); });
  }

  function slashes(e, pal, { slash, size }) {
    const base = atan2(e.ty - e.y, e.tx - e.x);
    // rastro do avanço, do herói ao alvo
    show(1, 0.14, (c, k) => {
      const [nx, ny] = [-sin(base) * 5 * k, cos(base) * 5 * k];
      c.globalAlpha = k * 0.75;
      shape(c, [[e.x, e.y], [e.tx + nx, e.ty + ny], [e.tx + cos(base) * 14, e.ty + sin(base) * 14], [e.tx - nx, e.ty - ny]], pal.mid);
    });
    for (let i = 0; i < slash; i++) {
      const a = base + (i % 2 ? 0.75 : -0.75) + (i > 1 ? 1.6 : 0);
      const flip = i % 2 ? -1 : 1;
      const r = size * (e.crit ? 1.35 : 1);
      show(1, 0.2, (c, k, t) => {
        const head = min(1, t / 0.07);
        const tail = max(0, (t - 0.05) / 0.15);
        c.save();
        c.translate(e.tx - cos(a) * r * 0.45, e.ty - sin(a) * r * 0.45);
        c.rotate(a); c.scale(1, flip * 0.8);
        const [from, to] = [-1.5 + tail * 2.8, -1.5 + head * 3];
        glow(c, r * 0.7, 0, r * 0.9, pal.mid, k * 0.7);
        crescent(c, 0, 0, r * 1.1, from, to, r * 0.52, pal.dark);
        crescent(c, 0, 0, r * 1.05, from, to, r * 0.38, pal.mid);
        crescent(c, 0, 0, r, from, to, r * 0.16, '#ffffff');
        c.restore();
      }, i * 0.055);
    }
  }

  // lança: feixe que atravessa a linha toda, com ponta afiada e rastro que afina
  function beam(e) {
    const pal = paletteOf(e.color);
    const a = atan2(e.ty - e.y, e.tx - e.x);
    const len = hypot(e.tx - e.x, e.ty - e.y);
    show(1, 0.3, (c, k, t) => {
      const head = len * min(1, t / 0.07);
      const tail = len * max(0, (t - 0.1) / 0.2);
      c.translate(e.x, e.y); c.rotate(a);
      c.globalAlpha = min(1, k * 2);
      for (const [w, color] of [[1.15, pal.dark], [0.8, pal.mid], [0.35, '#ffffff']]) {
        const h = e.width * w * (0.35 + k * 0.65);
        shape(c, [[tail, 0], [max(tail, head - 34), -h], [head + 12 * w, 0], [max(tail, head - 34), h]], color);
      }
    });
    for (let i = 1; i < 5; i++) burst(e.x + (cos(a) * len * i) / 5, e.y + (sin(a) * len * i) / 5, 2, pal, { ...DUST.light, angle: a, spread: 0.8, speed: 160 });
  }
  function pulse(e) {
    const pal = paletteOf(e.color);
    wave(e.x, e.y + 8, e.radius * 1.25, pal.core, 9, 0.5);
    wave(e.x, e.y + 8, e.radius * 1.05, pal.mid, 5, 0.5, 0.07);
    stain(e.x, e.y + 4, e.radius * 0.9, '#dff4ff', 0.7);
    for (let i = 0; i < 8; i++) burst(e.x + cos(i * 0.785) * 24, e.y + 8 + sin(i * 0.785) * 15, 2, pal, { ...DUST.ice, g: 60, angle: i * 0.785, spread: 0.5, speed: e.radius * 3.2 });
  }
  const vortex = (x, y, r, pal) => show(1, 0.42, (c, k, t) => {
    c.globalAlpha = min(1, k * 2);
    for (let i = 0; i < 4; i++) crescent(c, x, y, r * (0.35 + k * 0.75), -t * 13 + i * 1.57, -t * 13 + i * 1.57 + 1.15, 8 * k + 2, i % 2 ? pal.core : pal.mid);
    disc(c, x, y, r * 0.42 * min(1, t / 0.08) * k, '#0b0418');
  });
  // foice que desce sobre quem foi eliminado
  const reap = (e) => {
    const pal = paletteOf(e.color);
    show(1, 0.42, (c, k, t) => {
      const turn = -2.4 + min(1, t / 0.14) * 3.2;
      c.globalAlpha = min(1, k * 2);
      c.translate(e.x, e.y - 14); c.rotate(turn);
      crescent(c, 0, 0, 40, -1.1, 0.9, 20, pal.dark); crescent(c, 0, 0, 38, -1, 0.8, 14, pal.mid); crescent(c, 0, 0, 37, -0.9, 0.7, 6, '#ffffff');
    });
    burst(e.x, e.y, 8, pal, { ...DUST.shadow, speed: 150 });
  };

  function shot(e) {
    const def = TOWERS[e.char];
    const look = ATTACKS[e.char];
    const pal = paletteOf(def.color);
    const { element } = def.stats;
    const a = atan2(e.ty - e.y, e.tx - e.x);
    if (look.slash) slashes(e, pal, look);
    else if (look.slam) {
      wave(e.tx, e.ty + 8, look.size * 1.5, pal.core, 8, 0.4);
      wave(e.tx, e.ty + 8, look.size, pal.mid, 5, 0.4, 0.07);
      cracks(e.tx, e.ty + 8, look.size * 1.1, pal.core, 1.1);
      dust(e.tx, e.ty + 6, 9, pal, element, { angle: -1.57, spread: 1.9, speed: 230 });
      burst(e.tx, e.ty + 8, 5, pal, { shape: 'smoke', speed: 60, size: 9, life: 0.6 });
      jolt(3);
    } else {
      const [x, y] = [e.x + cos(a) * 18, e.y + sin(a) * 14];
      show(1, 0.15, (c, k) => {
        glow(c, x, y, 26 * (look.size ?? 1), pal.mid, k);
        c.save(); c.translate(x, y); c.rotate(a); c.scale(0.45, 1); ring(c, 0, 0, 17 * (1.2 - k * 0.7), 17 * (1.2 - k * 0.7), pal.core, 3 * k); c.restore();
      });
      dust(x, y, 2, pal, element, { angle: a, spread: 1, speed: 90, size: DUST[element].size * 0.7 });
    }
  }

  function hit(e, options) {
    const pal = paletteOf(e.color);
    const angle = atan2(e.y - e.fromY, e.x - e.fromX);
    hurt.set(e.id, { k: 1, angle });
    impact(e.x, e.y, pal, e.element, { power: e.crit ? 1.6 : 1, angle });
    if (e.crit) { wave(e.x, e.y, 44, '#ffe07a', 5, 0.3, 0, 1); jolt(2); }
    if (!options.numbers || e.value < 1 || (!e.crit && shows.filter((q) => q.number).length > 14)) return;
    const ui = e.crit ? fx.ui : min(1.2, fx.ui);
    const [x, drift] = [e.x + (random() - 0.5) * 18, (random() - 0.5) * 22];
    show(2, e.crit ? 0.85 : 0.6, (c, k, t) => {
      const pop = t < 0.09 ? 0.6 + (t / 0.09) * 0.9 : 1 + max(0, 0.5 - (t - 0.09) * 5);
      c.globalAlpha = min(1, k * 2.5);
      c.font = `bold ${Math.round((e.crit ? 23 : 13) * pop * ui)}px Barlow Semi Condensed, system-ui`;
      c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = (e.crit ? 5 : 3) * ui;
      const [px, py] = [x + drift * (1 - k), e.y - 16 - 26 * (1 - k * k)];
      c.strokeText(e.value, px, py);
      c.fillStyle = e.crit ? '#ffd45c' : pal.core;
      c.fillText(e.value, px, py);
    });
    shows.at(-1).number = true;
  }

  function death(e) {
    const pal = paletteOf(e.color);
    const big = e.boss ? 4 : e.radius > 18 ? 1.6 : 1;
    flash(e.x, e.y, e.radius * 1.3, pal);
    wave(e.x, e.y + e.radius * 0.6, e.radius * 2.6, pal.mid, 5, 0.35);
    burst(e.x, e.y, 9 * big, pal, { shape: 'rock', speed: 170, g: 380, up: 90, size: 4.5, life: 0.55 });
    burst(e.x, e.y, 4 * big, pal, { shape: 'smoke', speed: 45, g: -40, size: e.radius * 0.5, life: 0.6 });
    // alma que sobe
    show(1, 0.6, (c, k) => { const y = e.y - (1 - k) * 46; glow(c, e.x + sin(k * 9) * 5, y, 15 * k, pal.core, k); disc(c, e.x + sin(k * 9) * 5, y, 3.5 * k, '#fff'); });
    if (!e.boss) return;
    jolt(9);
    for (let i = 0; i < 7; i++) later(i * 0.12, () => { const [x, y] = [e.x + (random() - 0.5) * 90, e.y + (random() - 0.5) * 70]; explosion(x, y, 50 + random() * 40, pal, 'fire'); jolt(6); });
    for (let i = 0; i < 3; i++) wave(e.x, e.y, 260 + i * 90, pal.core, 10, 0.8, i * 0.14);
  }

  // Encenação de cada suprema sobre o mapa. O dano já aconteceu; os atrasos são curtos de propósito.
  function ult(e, g, options) {
    const def = TOWERS[e.char];
    const pal = paletteOf(def.color);
    const { element } = def.stats;
    const { kind } = def.ult;
    const foes = (g?.enemies ?? []).filter((q) => !e.radius || hypot(q.x - e.x, q.y - e.y) <= e.radius).slice(0, 26);
    const each = (run, gap = 0.018) => foes.forEach((q, i) => later(0.12 + i * gap, () => run(q.x, q.y)));
    const world = (life, draw, delay) => show(1, life, draw, delay);

    pillar(e.x, e.y + 16, 46, pal, 0.55);
    wave(e.x, e.y + 14, 90, pal.core, 7, 0.45);
    dust(e.x, e.y, 16, pal, element, { speed: 190, up: 70 });
    burst(e.x, e.y, 12, pal, { speed: 330, color: pal.core, life: 0.4 });
    if (options.local) return;
    jolt(5);
    show(0, 0.95, (c, k, t) => { c.globalAlpha = 0.5 * min(1, t / 0.1, k * 2.5); c.fillStyle = mix(pal.dark, '#07040f', 0.65); c.fillRect(-2000, -2000, 5000, 5000); });
    if (!fx.calm) show(1, 0.14, (c, k) => { c.globalAlpha = k * 0.28; c.fillStyle = pal.core; c.fillRect(-2000, -2000, 5000, 5000); });
    cutIn(e, def, pal);

    if (kind === 'supernova') {
      world(0.6, (c, k) => { const r = e.radius * (1 - k ** 3); glow(c, e.x, e.y, r * 1.35, pal.mid, k); c.globalAlpha = k * 0.75; disc(c, e.x, e.y, r, `${pal.mid}77`); ring(c, e.x, e.y, r, r, pal.core, 12 * k); });
      for (let i = 0; i < 10; i++) later(i * 0.03, () => { const a = (i * TAU) / 10; explosion(e.x + cos(a) * e.radius * 0.6, e.y + sin(a) * e.radius * 0.5, 55, pal, 'fire'); });
    } else if (kind === 'judgement') {
      foes.forEach((q, i) => world(0.75, (c, k, t) => {
        const reach = min(1, t / 0.12);
        c.globalAlpha = min(1, k * 2.5);
        for (const dx of [-90, 10, 100]) chain(c, q.x + dx, q.y - 240, q.x + dx * (1 - reach), q.y - 240 * (1 - reach), pal.mid, pal.dark);
        if (reach === 1) star(c, q.x, q.y, 16, 0.4, 4, t * 4, pal.core);
      }, i * 0.015));
      each((x, y) => impact(x, y, pal, 'shadow', { power: 1.3 }));
    } else if (kind === 'collapse') {
      world(0.75, (c, k) => {
        const x = -160 + (1 - k) * (MAP.width + 320);
        const y = MAP.height * 0.5 + sin(k * 7) * 60;
        for (let i = 4; i >= 0; i--) { if (!fox?.naturalWidth) break; c.globalAlpha = 0.85 - i * 0.18; const w = 230 - i * 12; const h = (w * fox.naturalHeight) / fox.naturalWidth; c.drawImage(fox, x - i * 46 - w / 2, y - h / 2 + sin(k * 7 + i) * 8, w, h); }
        glow(c, x, y, 190, pal.mid, 0.7);
      });
      each((x, y) => { explosion(x, y, 46, pal, 'shadow'); impact(x, y, pal, 'light', { power: 1.4 }); }, 0.022);
    } else if (kind === 'blessing') {
      for (const t of g?.towers ?? []) { pillar(t.x, t.y + 16, 34, pal, 0.8, 0.1); later(0.15, () => { wave(t.x, t.y + 16, 46, pal.core, 5, 0.5); burst(t.x, t.y + 12, 9, pal, { shape: 'twinkle', speed: 30, g: -110, area: 36, areaY: 8, life: 0.9, size: 5 }); }); }
      wave(e.x, e.y, 620, pal.core, 10, 0.7);
    } else if (kind === 'blizzard') {
      world(1.1, (c, k, t) => { c.globalAlpha = 0.24 * min(1, t / 0.15, k * 2); c.fillStyle = '#bfeaff'; c.fillRect(-2000, -2000, 5000, 5000); });
      for (let i = 0; i < 8; i++) later(i * 0.09, () => burst(MAP.width * 0.4, -10, 18, pal, { shape: 'twinkle', angle: 1, spread: 0.5, speed: 620, area: MAP.width * 1.4, areaY: 200, size: 6, life: 1 }));
      each((x, y) => { impact(x, y, pal, 'ice', { power: 1.5 }); stain(x, y, 26, '#e2f6ff', 1.8); });
    } else if (kind === 'form') {
      for (let i = 0; i < 3; i++) wave(e.x, e.y + 10, 70 + i * 60, i % 2 ? pal.mid : pal.dark, 9, 0.5, i * 0.1);
      cracks(e.x, e.y + 18, 70, pal.core, 1.4);
    } else if (e.char === 'yuna') {
      world(1, (c, k) => {
        const at = (q) => { const u = (1 - k) * 1.5 - q; return [-120 + u * (MAP.width + 240), MAP.height * 0.48 + sin(u * 11) * 105]; };
        for (let i = 34; i >= 0; i--) { const [x, y] = at(i * 0.013); const r = 21 * (1 - i / 40); disc(c, x, y, r + 3, pal.dark); disc(c, x, y, r, i % 3 ? pal.mid : pal.core); if (i % 3 === 0) shape(c, [[x - 6, y - r], [x - 12, y - r - 13], [x + 5, y - r]], pal.core); }
        const [x, y] = at(0); const [px, py] = at(0.01);
        glow(c, x, y, 130, pal.mid, 0.9);
        c.translate(x, y); c.rotate(atan2(y - py, x - px));
        shape(c, [[48, -4], [22, -21], [-12, -20], [-46, -40], [-22, -12], [-26, 14], [14, 20], [40, 13], [20, 5]], pal.mid, 4);
        shape(c, [[48, -4], [22, -17], [-10, -14], [10, -5]], pal.core); disc(c, 16, -9, 3.5, '#b0122a');
      });
      each((x, y) => explosion(x, y, 44, pal, 'light'), 0.03);
    } else if (element === 'fire') {
      foes.forEach((q, i) => {
        world(0.2, (c, k) => { const [x, y] = [q.x + 130 * k, q.y - 330 * k]; glow(c, x, y, 48, pal.mid, 1); c.translate(x, y); c.rotate(1.95); c.scale(2, 2); SHOTS.fire(c, pal, k * 3); }, i * 0.018);
        later(0.2 + i * 0.018, () => { explosion(q.x, q.y, 46, pal, 'fire'); jolt(4); });
      });
    } else if (element === 'wind' || element === 'water') {
      world(0.85, (c, k) => {
        const x = MAP.width + 80 - (1 - k) * (MAP.width + 260);
        for (let i = 0; i < 4; i++) {
          c.globalAlpha = (element === 'wind' ? 0.3 - i * 0.05 : 0.75 - i * 0.15) * min(1, k * 3);
          c.fillStyle = [pal.core, pal.mid, pal.mid, pal.dark][i];
          c.beginPath(); c.moveTo(x + i * 26 + 60, -60);
          for (let y = -60; y <= MAP.height + 60; y += 30) c.lineTo(x + i * 26 + sin(y * 0.03 + k * 14 + i) * 20 - 34 * sin(((y + 60) / (MAP.height + 120)) * Math.PI), y);
          c.lineTo(x + i * 26 + 70, MAP.height + 60); c.closePath(); c.fill();
        }
      });
      for (let i = 0; i < 9; i++) later(i * 0.075, () => dust(MAP.width * (1 - i / 8), MAP.height / 2, 11, pal, element, { angle: 3.14, spread: 0.8, speed: 330, area: 60, areaY: MAP.height, size: 6, life: 0.7 }));
      each((x, y) => impact(x, y, pal, element, { power: 1.4, angle: 3.14 }));
    } else if (element === 'earth') {
      cracks(e.x, e.y + 10, e.radius, pal.core, 1.8);
      for (let i = 0; i < 4; i++) later(i * 0.07, () => { wave(e.x, e.y + 8, e.radius * (0.4 + i * 0.25), pal.core, 11, 0.5); const a = i * 1.7; burst(e.x + cos(a) * 80, e.y + sin(a) * 50, 10, pal, { ...DUST.earth, angle: -1.57, spread: 1.2, speed: 340, size: 8 }); });
      each((x, y) => impact(x, y, pal, 'earth', { power: 1.5 }));
      jolt(9);
    } else if (element === 'light') {
      foes.forEach((q, i) => pillar(q.x, q.y + 8, 38, pal, 0.55, 0.06 + i * 0.02));
      each((x, y) => dust(x, y, 7, pal, 'light', { up: 60 }));
    } else {
      foes.forEach((q, i) => world(0.6, (c, k, t) => {
        const r = 34 * min(1, t / 0.12) * min(1, k * 2);
        for (let j = 0; j < 4; j++) crescent(c, q.x, q.y, r * 1.35, t * 12 + j * 1.57, t * 12 + j * 1.57 + 1.1, r * 0.4, pal.mid);
        disc(c, q.x, q.y, r * 0.8, '#0b0418'); ring(c, q.x, q.y, r * 0.8, r * 0.8, pal.core, 2);
      }, i * 0.015));
      each((x, y) => dust(x, y, 6, pal, 'shadow', { speed: 160 }));
    }
  }

  // Faixa com o rosto e o nome da suprema. Várias ao mesmo tempo se empilham.
  function cutIn(e, def, pal) {
    const img = face(e.char);
    const slot = [0, 1, 2].find((i) => !shows.some((q) => q.slot === i)) ?? 2;
    show(2, 1.15, (c, k, t) => {
      const u = min(1.7, fx.ui);
      const [w, h] = [330 * u, 54 * u];
      const slide = fx.calm ? 0 : (1 - min(1, t / 0.13)) ** 2 * -500 + (k < 0.13 ? (0.13 - k) * 3800 : 0);
      c.translate(MAP.width / 2 - w / 2 + slide, 60 + slot * (h + 6));
      c.globalAlpha = min(1, k * 7);
      const band = [[18, 0], [w + 18, 0], [w - 18, h], [-18, h]];
      shape(c, band.map(([x, y]) => [x + 7, y + 6]), 'rgba(10,6,22,.55)');
      shape(c, band, pal.dark, 5);
      c.save(); c.beginPath(); band.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.clip();
      for (let i = 0; i < 7; i++) { c.globalAlpha = 0.35; c.fillStyle = pal.mid; c.fillRect(((i * 97 + t * 900) % (w + 160)) - 90, ((i * 23) % 50) * u, 90, 3); }
      c.globalAlpha = 1;
      if (img?.naturalWidth) { const s = 112 * u; c.drawImage(img, 0, img.naturalHeight * 0.12, img.naturalWidth, (img.naturalWidth * h) / s, -8, 0, s, h); }
      c.restore();
      c.textAlign = 'left';
      c.fillStyle = pal.core; c.font = `600 ${13 * u}px Barlow Semi Condensed, system-ui`; c.fillText(def.name, 122 * u, 19 * u);
      c.fillStyle = '#fff'; c.font = `bold ${25 * u}px Grenze, serif`; c.fillText(e.name, 122 * u, 43 * u, w - 142 * u);
    });
    shows.at(-1).slot = slot;
  }

  Object.assign(fx, {
    ui: 1, // aumenta textos quando o mapa está pequeno na tela
    reset() { shows = []; parts = []; shake = 0; hurt.clear(); },
    show,
    shakeOffset: () => (shake > 0.2 ? [(random() - 0.5) * shake * 2, (random() - 0.5) * shake * 2] : [0, 0]),
    hurtOf: (id) => hurt.get(id),
    isCasting: (id) => shows.some((q) => q.caster === id),

    absorb(events, g, options = {}) {
      for (const e of events) {
        if (e.kind === 'hit') hit(e, options);
        else if (e.kind === 'shot') shot(e);
        else if (e.kind === 'boom') explosion(e.x, e.y, e.radius, paletteOf(e.color), e.element ?? 'fire');
        else if (e.kind === 'beam') beam(e);
        else if (e.kind === 'pulse') pulse(e);
        else if (e.kind === 'pull') vortex(e.x, e.y, e.radius, paletteOf(e.color));
        else if (e.kind === 'warp') { const pal = paletteOf(e.color); vortex(e.x, e.y, 34, pal); vortex(e.tx, e.ty, 34, pal); burst(e.tx, e.ty, 6, pal, { ...DUST.shadow, speed: 140 }); }
        else if (e.kind === 'reap') reap(e);
        else if (e.kind === 'death') death(e);
        else if (e.kind === 'ult') { ult(e, g, options); show(0, 1.1, () => {}); shows.at(-1).caster = e.tower; }
        else if (e.kind === 'place') { const pal = paletteOf(e.color); pillar(e.x, e.y + 16, 34, pal, 0.4); wave(e.x, e.y + 16, 48, pal.core, 6); burst(e.x, e.y + 14, 10, pal, { shape: 'smoke', speed: 90, size: 6 }); burst(e.x, e.y, 9, pal, { shape: 'twinkle', g: -60, area: 30, life: 0.6 }); }
        else if (e.kind === 'roar') { const pal = paletteOf('#ff3d81'); jolt(8); for (let i = 0; i < 4; i++) wave(e.x, e.y, e.radius * 1.1, i % 2 ? pal.core : pal.mid, 11, 0.55, i * 0.09, 1); burst(e.x, e.y, 22, pal, { speed: 420, life: 0.5 }); }
        else if (e.kind === 'leak') {
          const pal = paletteOf('#ff5c7a');
          jolt(min(9, 3 + e.value)); flash(e.x, e.y - 12, 26, pal); wave(e.x, e.y, 80, pal.mid, 7); burst(e.x, e.y - 12, 12, pal, { ...DUST.ice, speed: 190 });
          show(2, 0.8, (c, k) => { c.globalAlpha = min(1, k * 2); c.font = `bold ${26 * fx.ui}px Barlow Semi Condensed, system-ui`; c.lineWidth = 5; c.strokeStyle = INK; c.strokeText(`-${e.value}`, e.x - 20, e.y - 44 - (1 - k) * 24); c.fillStyle = '#ff5c7a'; c.fillText(`-${e.value}`, e.x - 20, e.y - 44 - (1 - k) * 24); });
        } else if (e.kind === 'text') show(2, 1.3, (c, k, t) => { c.globalAlpha = min(1, k * 2); c.font = `bold ${22 * fx.ui * (1 + max(0, 0.15 - t) * 4)}px Grenze, serif`; c.lineWidth = 5; c.strokeStyle = INK; c.strokeText(e.text, e.x, e.y - (1 - k) * 18); c.fillStyle = '#fff'; c.fillText(e.text, e.x, e.y - (1 - k) * 18); });
      }
      events.length = 0;
    },

    update(dt) {
      if (!dt) return;
      slow += (dt - slow) * 0.03;
      lean = fx.calm || slow > (lean ? 0.021 : 0.028); // margem para não ficar alternando
      shake = max(0, shake - dt * 26);
      for (const [id, h] of hurt) if ((h.k -= dt * 7) <= 0) hurt.delete(id);
      const due = [];
      for (const s of shows) { s.t += dt; if (s.run && s.t >= 0) { due.push(s.run); s.t = s.life; } }
      shows = shows.filter((s) => s.t < s.life);
      due.forEach((run) => run());
      const drag = 1 - min(1, dt * 2.2);
      for (const p of parts) { p.life -= dt; p.vx *= drag; p.vy = p.vy * drag + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
      parts = parts.filter((p) => p.life > 0);
    },

    // layer: 0 no chão (sob os heróis), 1 no ar, 2 textos
    draw(c, layer) {
      c.textAlign = 'center';
      for (const s of shows) {
        if (s.layer !== layer || s.t < 0 || s.run) continue;
        c.save();
        s.draw(c, 1 - s.t / s.life, s.t);
        c.restore();
      }
      if (layer !== 1) return;
      c.save();
      for (const p of parts) drawParticle(c, p);
      c.restore();
    },

    // poça de lava: borda escura, corpo e bolhas; encolhe no último instante
    lava(c, z, time, now) {
      const pal = paletteOf(z.color);
      const r = z.radius * min(1, (z.until - time) * 2.5);
      c.save();
      c.globalAlpha = 0.85;
      for (const [q, color] of [[1, pal.dark], [0.86, pal.mid], [0.55, '#ffb347']]) {
        c.fillStyle = color; c.beginPath();
        c.ellipse(z.x, z.y + 4, r * q * (1 + sin(now * 3 + q * 4) * 0.04), r * q * 0.66, 0, 0, TAU); c.fill();
      }
      for (let i = 0; i < 3; i++) { const k = (now * 0.9 + i / 3 + z.x) % 1; c.globalAlpha = 1 - k; disc(c, z.x + cos(i * 2.4 + z.y) * r * 0.55, z.y + 4 + sin(i * 2.4 + z.y) * r * 0.3 - k * 7, 1.5 + k * 3, pal.core); }
      c.restore();
    },
    // clone de sombra correndo pela estrada
    clone(c, q, color, now) {
      const pal = paletteOf(color);
      const step = sin(now * 16 + q.dist * 0.05);
      c.save();
      c.translate(q.x, q.y - 8 - Math.abs(step) * 3);
      glow(c, 0, 0, 24, pal.mid, 0.6);
      shape(c, [[-4, 6], [-7 - step * 4, 17], [-2, 15], [0, 9], [2, 15], [7 + step * 4, 17], [4, 6]], pal.dark, 2);
      shape(c, [[-8, 8], [-7, -4], [0, -9], [7, -4], [8, 8], [0, 11]], pal.dark, 2.5);
      disc(c, 0, -10, 7.5, pal.mid); disc(c, 0, -9, 5.5, '#1a0b33');
      disc(c, -2.4, -10, 1.5, '#fff'); disc(c, 2.4, -10, 1.5, '#fff');
      c.restore();
    },

    projectile(c, p, char, from, target, now, dt) {
      const look = ATTACKS[char];
      const def = TOWERS[char];
      const pal = paletteOf(def.color);
      const size = look.size ?? 1;
      const angle = target ? atan2(target.y - p.y, target.x - p.x) : 0;
      let trail = trails.get(p);
      if (!trail) trails.set(p, (trail = []));
      if (dt) { trail.push([p.x, p.y]); if (trail.length > 9) trail.shift(); if (random() < 0.4 * density()) dust(p.x, p.y, 1, pal, def.stats.element, { speed: 22, size: DUST[def.stats.element].size * 0.75 }); }
      c.save();
      c.lineCap = 'round';
      for (let i = 1; i < trail.length; i++) {
        c.globalAlpha = (i / trail.length) * 0.6;
        c.strokeStyle = i > trail.length * 0.65 ? pal.core : pal.mid;
        c.lineWidth = (i / trail.length) * 9 * size;
        c.beginPath(); c.moveTo(...trail[i - 1]); c.lineTo(...trail[i]); c.stroke();
      }
      c.globalAlpha = 1;
      if (look.shot === 'chain' && from) chain(c, from.x, from.y, p.x, p.y, pal.mid, pal.dark);
      glow(c, p.x, p.y, 24 * size, pal.mid, 0.8);
      c.translate(p.x, p.y);
      if (look.shot === 'fox') {
        if (fox?.naturalWidth) { if (target && target.x < p.x) c.scale(-1, 1); c.translate(0, sin(now * 20) * 3); c.drawImage(fox, -16, -18, 32, (32 * fox.naturalHeight) / fox.naturalWidth); }
      } else { c.rotate(angle); c.scale(size, size); SHOTS[look.shot](c, pal, now); }
      c.restore();
    },

    // Chamas em volta de quem está transformado.
    aura(c, x, y, color, now) {
      const pal = paletteOf(color);
      glow(c, x, y - 8, 58 + sin(now * 9) * 5, pal.mid, 0.75);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        const h = 20 + sin(now * 13 + i * 2.3) * 11;
        const [bx, by] = [x + cos(a) * 21, y + 17 + sin(a) * 8];
        shape(c, [[bx - 5, by], [bx + sin(now * 11 + i) * 4, by - h], [bx + 5, by]], i % 2 ? `${pal.mid}aa` : `${pal.dark}aa`);
      }
    },
  });
  return fx;
}
export const SHOT_NAMES = [...Object.keys(SHOTS), 'fox'];

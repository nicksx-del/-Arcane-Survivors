// Desenho em canvas. Só lê o estado; efeitos visuais vivem aqui, não na simulação.
import { MAP, TOWERS, ENEMIES, CONFIG } from './data.js';
import { stageOf } from './sim.js';
import { THEMES } from './themes.js';
import { ROUTES, routeOf, pointAt, ruleOf, surge, blizzard, computeStats, pickTarget } from './combat.js';
import { sprite, faceUrl, foe, foeFlash, FOX } from './sprites.js';
import { createFx } from './fx.js';

export const RARITY = {
  rare: { name: 'Raro', short: 'R', color: '#4d9bff' },
  epic: { name: 'Épico', short: 'SR', color: '#a866f5' },
  legendary: { name: 'Lendário', short: 'SSR', color: '#eaa93a' },
  mythic: { name: 'Mítico', short: 'UR', color: '#35c98a' },
  secret: { name: 'Secreto', short: '???', color: '#ff4d7e' },
};
const INK = '#161226';

const TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const faces = {};
const face = (char) => (faces[char] ??= Object.assign(new Image(), { src: faceUrl(char) }));
export const makeFx = () => createFx({ fox: FOX, face });
const fx = makeFx();
let backdrop = null;
let backdropKey = '';

const circle = (c, x, y, r, fill, stroke, width = 2) => {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
};
const poly = (c, points, fill) => {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (c.outline) { c.strokeStyle = INK; c.lineWidth = c.outline; c.lineJoin = 'round'; c.stroke(); }
};
const oval = (c, x, y, rx, ry, fill) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = fill;
  c.fill();
};

// Cenário pintado uma vez por tamanho de tela. Cobre a tela toda; a área jogável fica no centro.
export function drawBackdrop(cam, stage) {
  const look = THEMES[stage.id];
  const { path } = stage;
  const { ground } = ROUTES[stage.id];
  const canvas = document.createElement('canvas');
  canvas.width = cam.w;
  canvas.height = cam.h;
  const c = canvas.getContext('2d');
  c.setTransform(cam.s, 0, 0, cam.s, cam.ox, cam.oy);
  const x0 = -cam.ox / cam.s;
  const y0 = -cam.oy / cam.s;
  const x1 = x0 + cam.w / cam.s;
  const y1 = y0 + cam.h / cam.s;
  let s = 11;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const roadPoints = Array.from({ length: Math.ceil(ground.length / 12) }, (_, i) => pointAt(ground, i * 12));
  const roadDist = (x, y) => Math.min(x < 0 ? Math.abs(y - path[0][1]) : Infinity, ...roadPoints.map(([px, py]) => Math.hypot(px - x, py - y)));
  const blob = (x, y, r, color, squash = 0.7) => {
    c.beginPath();
    for (let a = 0; a < 10; a++) {
      const k = r * (0.75 + rnd() * 0.45);
      c.lineTo(x + Math.cos((a / 10) * TAU) * k, y + Math.sin((a / 10) * TAU) * k * squash);
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
  };

  c.fillStyle = look.ground;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  const area = (x1 - x0) * (y1 - y0);
  for (let i = 0; i < area / 3200; i++) blob(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 14 + rnd() * 44, look.patches[i % 3]);
  c.lineCap = 'round';
  for (let i = 0; i < area / 260; i++) {
    const x = x0 + rnd() * (x1 - x0);
    const y = y0 + rnd() * (y1 - y0);
    c.strokeStyle = look.tufts[rnd() < 0.55 ? 0 : 1];
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (rnd() - 0.5) * 4, y - 3 - rnd() * 4);
    c.stroke();
  }

  // calçamento de pedra
  const road = (width, color, dy = 0) => {
    c.beginPath();
    c.moveTo(x0 - 20, path[0][1] + dy);
    path.forEach(([x, y]) => c.lineTo(x, y + dy));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineJoin = 'round';
    c.stroke();
  };
  const w = CONFIG.pathHalfWidth * 2;
  road(w + 12, 'rgba(30,50,30,.35)', 5);
  road(w + 8, look.road[0]);
  road(w + 2, look.road[1]);
  road(w - 8, look.road[2]);
  for (let d = -x0 > 30 ? x0 : -30; d < ground.length; d += 15) {
    const [x, y] = d < 0 ? [path[0][0] + d, path[0][1]] : pointAt(ground, d);
    for (const [ox, oy] of [[-9, -8], [8, -3], [-5, 9]]) blob(x + ox + rnd() * 4, y + oy + rnd() * 4, 6 + rnd() * 3.5, look.stones[Math.floor(rnd() * 4)], 0.8);
  }

  const bush = (x, y, k, tones = look.foliage) => {
    blob(x + 5 * k, y + 8 * k, 20 * k, 'rgba(14,36,30,.35)', 0.45);
    tones.forEach((color, layer) => {
      for (let i = 0; i < 7 - layer; i++) blob(x + (rnd() - 0.5) * (30 - layer * 7) * k - layer * 2 * k, y - layer * 6 * k + (rnd() - 0.5) * 8 * k, (11 - layer * 1.8) * k, color, 0.85);
    });
  };
  const rock = (x, y, k) => {
    blob(x + 5 * k, y + 9 * k, 22 * k, 'rgba(14,36,30,.35)', 0.4);
    poly(c, [[x - 20 * k, y + 9 * k], [x - 15 * k, y - 9 * k], [x - 2 * k, y - 18 * k], [x + 14 * k, y - 10 * k], [x + 21 * k, y + 8 * k], [x + 4 * k, y + 13 * k]], look.rock[1]);
    poly(c, [[x - 15 * k, y - 9 * k], [x - 2 * k, y - 18 * k], [x + 14 * k, y - 10 * k], [x + 1 * k, y - 3 * k]], look.rock[2]);
    poly(c, [[x + 1 * k, y - 3 * k], [x + 14 * k, y - 10 * k], [x + 21 * k, y + 8 * k], [x + 4 * k, y + 13 * k]], look.rock[0]);
  };
  const shadow = (x, y, k) => blob(x + 5 * k, y + 9 * k, 18 * k, 'rgba(10,12,30,.4)', 0.4);
  const crystal = (x, y, k) => {
    shadow(x, y, k);
    const [dark, mid, light] = look.crystal;
    for (const [dx, h, wd] of [[-11, 22, 6], [10, 26, 7], [0, 42, 9]]) {
      const [bx, by] = [x + dx * k, y + 8 * k];
      poly(c, [[bx - wd * k, by - 5 * k], [bx, by - h * k], [bx, by], [bx - wd * 0.5 * k, by]], light);
      poly(c, [[bx + wd * k, by - 5 * k], [bx, by - h * k], [bx, by], [bx + wd * 0.5 * k, by]], dark);
      poly(c, [[bx - wd * 0.3 * k, by - 6 * k], [bx, by - h * 0.9 * k], [bx + wd * 0.25 * k, by - 6 * k]], mid);
    }
  };
  const pine = (x, y, k) => {
    shadow(x, y, k);
    poly(c, [[x - 3 * k, y + 9 * k], [x - 3 * k, y - 6 * k], [x + 3 * k, y - 6 * k], [x + 3 * k, y + 9 * k]], '#4a3a44');
    for (let i = 0; i < 3; i++) {
      const [top, wd] = [y - (22 + i * 13) * k, (19 - i * 4) * k];
      poly(c, [[x - wd, top + 22 * k], [x, top], [x + wd, top + 22 * k], [x, top + 17 * k]], look.foliage[i]);
      poly(c, [[x - wd * 0.55, top + 11 * k], [x, top], [x + wd * 0.4, top + 9 * k], [x, top + 12 * k]], look.foliage[3]);
    }
  };
  const dead = (x, y, k) => {
    shadow(x, y, k);
    c.strokeStyle = look.foliage[0];
    for (const [x1, y1, x2, y2, lw] of [[0, 9, 1, -20, 6], [1, -10, -14, -30, 3.5], [1, -16, 14, -36, 3.5], [1, -20, -3, -42, 3], [-8, -22, -18, -24, 2], [9, -28, 19, -30, 2]]) {
      c.lineWidth = lw * k;
      c.beginPath(); c.moveTo(x + x1 * k, y + y1 * k); c.lineTo(x + x2 * k, y + y2 * k); c.stroke();
    }
  };
  const pillar = (x, y, k) => {
    shadow(x, y, k);
    const h = (30 + rnd() * 26) * k;
    poly(c, [[x - 11 * k, y + 9 * k], [x - 11 * k, y + 2 * k], [x + 11 * k, y + 2 * k], [x + 11 * k, y + 9 * k]], look.rock[1]);
    poly(c, [[x - 7 * k, y + 2 * k], [x - 7 * k, y - h], [x + 7 * k, y - h - 4 * k], [x + 7 * k, y + 2 * k]], look.rock[2]);
    poly(c, [[x + 2 * k, y + 2 * k], [x + 2 * k, y - h - 1 * k], [x + 7 * k, y - h - 4 * k], [x + 7 * k, y + 2 * k]], look.rock[1]);
  };
  // poça de lava, gelo ou energia
  const pool = (x, y, k) => {
    blob(x, y, 34 * k, look.pool[0], 0.55);
    blob(x, y, 27 * k, look.pool[1], 0.5);
    blob(x - 3 * k, y - 2 * k, 14 * k, look.pool[2], 0.45);
  };
  const PROPS = { bush, rock, crystal, pine, dead, pillar, pool };
  const lantern = (x, y) => {
    blob(x + 3, y + 3, 13, 'rgba(14,36,30,.35)', 0.4);
    const glow = c.createRadialGradient(x, y - 20, 2, x, y - 20, 34);
    glow.addColorStop(0, 'rgba(255,205,110,.5)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    c.fillStyle = glow;
    c.fillRect(x - 34, y - 54, 68, 68);
    c.outline = 1.5;
    poly(c, [[x - 8, y + 2], [x - 4, y - 14], [x + 4, y - 14], [x + 8, y + 2]], '#8d899c');
    poly(c, [[x - 8, y - 14], [x - 8, y - 28], [x + 8, y - 28], [x + 8, y - 14]], '#8d899c');
    poly(c, [[x - 4, y - 17], [x - 4, y - 25], [x + 4, y - 25], [x + 4, y - 17]], '#ffd773');
    poly(c, [[x - 14, y - 28], [x, y - 38], [x + 14, y - 28]], '#5f5b72');
    c.outline = 0;
  };

  // vegetação: densa nas margens, rala no interior para não competir com os heróis
  const props = [];
  for (let i = 0; i < area / 1500; i++) {
    const x = x0 + rnd() * (x1 - x0);
    const y = y0 + rnd() * (y1 - y0);
    const inside = x > 20 && x < MAP.width - 20 && y > 20 && y < MAP.height - 20;
    const clear = roadDist(x, y);
    if (clear < (inside ? 70 : 52)) continue;
    if (inside && rnd() > 0.04) continue;
    props.push([x, y, inside ? 0.45 + rnd() * 0.25 : 0.7 + rnd() * 0.6, rnd()]);
  }
  props.sort((a, b) => a[1] - b[1]);
  for (const [x, y, k, kind] of props) {
    if (look.accent && x > 720 && y < 90) { bush(x, y, k * 1.2, look.accent); continue; }
    let pick = kind;
    for (const [name, share] of look.props) if ((pick -= share) < 0) { PROPS[name](x, y, k); break; }
  }
  const torii = (tx, ty) => {
  c.outline = 2;
  for (const dx of [-30, 30]) poly(c, [[tx + dx - 5, ty + 34], [tx + dx - 4, ty - 38], [tx + dx + 4, ty - 38], [tx + dx + 5, ty + 34]], '#c4453f');
  poly(c, [[tx - 40, ty - 26], [tx + 40, ty - 26], [tx + 40, ty - 18], [tx - 40, ty - 18]], '#c4453f');
  poly(c, [[tx - 52, ty - 50], [tx, ty - 44], [tx + 52, ty - 50], [tx + 47, ty - 37], [tx - 47, ty - 37]], '#3a2c4a');
  c.outline = 0;
  };
  for (const [x, y] of look.torii) torii(x, y);
  for (const [x, y] of look.lanterns) lantern(x, y);
  for (let i = 0; i < area / 2600; i++) {
    const x = x0 + rnd() * (x1 - x0);
    const y = y0 + rnd() * (y1 - y0);
    if (roadDist(x, y) < 40) continue;
    const color = look.motes[i % 3];
    for (let k = 0; k < 3; k++) circle(c, x + rnd() * 11, y + rnd() * 8, 1.7, color);
  }

  const [cx, cy] = path.at(-1);
  blob(cx + 4, cy + 22, 46, 'rgba(14,36,30,.4)', 0.45);
  c.outline = 2;
  oval(c, cx, cy + 18, 42, 18, '#5a5578');
  oval(c, cx, cy + 13, 33, 13, '#2d2552');
  c.outline = 0;
  const glow = c.createRadialGradient(cx, cy, 0, cx, cy, 120);
  glow.addColorStop(0, 'rgba(178,120,255,.40)');
  glow.addColorStop(1, 'rgba(178,120,255,0)');
  c.fillStyle = glow;
  c.fillRect(cx - 120, cy - 120, 240, 240);
  // vinheta fria nas bordas da tela
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const veil = c.createRadialGradient(mx, my, 300, mx, my, Math.hypot(x1 - x0, y1 - y0) / 1.7);
  veil.addColorStop(0, 'rgba(20,14,46,0)');
  veil.addColorStop(1, 'rgba(20,14,46,.62)');
  c.fillStyle = veil;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  return canvas;
}

// Fenda de entrada, setas de fluxo e (só quando há voadores) a rota aérea.
function drawRoutes(c, g, now) {
  const stage = stageOf(g);
  const { ground: GROUND, air: AIR } = ROUTES[g.stage];
  const [sx, sy] = stage.path[0];
  for (let i = 0; i < 3; i++) oval(c, sx + 8, sy, 16 - i * 4 + Math.sin(now * 3 + i) * 2, 34 - i * 8, ['rgba(125,60,190,.45)', '#7a35b8', '#1b0b30'][i]);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(255,245,220,.22)';
  c.lineWidth = 3;
  for (let d = (now * 28) % 90 + 40; d < GROUND.length - 40; d += 90) {
    const [x, y] = pointAt(GROUND, d);
    const [nx, ny] = pointAt(GROUND, d + 2);
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(ny - y, nx - x));
    c.beginPath();
    c.moveTo(-4, -6);
    c.lineTo(3, 0);
    c.lineTo(-4, 6);
    c.stroke();
    c.restore();
  }
  const wave = stage.waves[g.phase === 'build' ? g.wave : g.wave - 1];
  if (!wave?.some(({ enemy }) => ENEMIES[enemy].flying) && !g.enemies.some((e) => ENEMIES[e.type].flying)) return;
  for (let d = (now * 40) % 30; d < AIR.length - 30; d += 30) oval(c, ...pointAt(AIR, d), 2.2, 2.2, 'rgba(150,240,225,.55)');
}

// marcas no chão da regra da fase (o que o jogador precisa ver para posicionar)
function drawRule(c, g, now) {
  const r = ruleOf(g);
  for (const [x, y] of r.spots ?? []) {
    oval(c, x, y + 16, r.radius, r.radius * 0.5, 'rgba(255,214,107,.42)');
    circle(c, x, y, r.radius + Math.sin(now * 2 + x) * 2, 'rgba(255,214,107,.14)', '#ffe082', 3.5);
    for (const dx of [-14, 0, 14]) circle(c, x + dx, y + 16 - ((now * 14 + dx + 20) % 30), 2.2, '#fff3c4');
  }
  for (const [x, y] of r.lights ?? []) {
    const glow = c.createRadialGradient(x, y, 10, x, y, r.radius);
    glow.addColorStop(0, 'rgba(255,205,110,.28)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    c.fillStyle = glow;
    c.fillRect(x - r.radius, y - r.radius, r.radius * 2, r.radius * 2);
    circle(c, x, y, r.radius, null, 'rgba(255,220,150,.35)', 1.5);
  }
  if (r.vents) {
    const soon = g.phase === 'wave' && g.waveTime % r.every >= r.every - r.warn;
    for (const [x, y] of r.vents) {
      circle(c, x, y, r.radius, soon ? `rgba(255,90,30,${0.2 + Math.sin(now * 14) * 0.1})` : 'rgba(255,110,40,.07)', soon ? '#ffb04a' : 'rgba(255,150,70,.5)', soon ? 3 : 1.5);
      oval(c, x, y, 20, 10, '#3a1008');
      oval(c, x, y, 13, 6, soon ? '#ffd257' : '#ff6a1f');
    }
  }
}
// véu por cima de tudo: nevasca
function drawWeather(c, g, now) {
  if (!blizzard(g)) return;
  c.fillStyle = 'rgba(200,225,255,.2)';
  c.fillRect(0, 0, MAP.width, MAP.height);
  for (let i = 0; i < 90; i++) oval(c, (i * 137 + now * (90 + (i % 5) * 20)) % MAP.width, (i * 71 + now * (60 + (i % 7) * 12)) % MAP.height, 2.2, 2.2, 'rgba(255,255,255,.85)');
}

function drawCore(c, g, now) {
  const [x, y] = stageOf(g).path.at(-1);
  const hurt = g.core / CONFIG.core;
  const color = hurt > 0.5 ? '#b58cff' : hurt > 0.25 ? '#e8b84b' : '#e5556f';
  c.strokeStyle = color;
  c.lineWidth = 2;
  c.beginPath(); c.ellipse(x, y + 13, 26 + Math.sin(now * 3) * 2, 10, 0, 0, TAU); c.stroke();
  const top = y - 40 + Math.sin(now * 2) * 3;
  oval(c, x, y + 14, 16, 5, 'rgba(8,10,24,.4)');
  c.outline = 2;
  poly(c, [[x, top], [x + 17, top + 28], [x, top + 56], [x - 17, top + 28]], color);
  c.outline = 0;
  poly(c, [[x, top], [x, top + 56], [x - 17, top + 28]], 'rgba(255,255,255,.35)');
  for (let i = 0; i < 3; i++) {
    const a = now * 1.4 + (i * TAU) / 3;
    const [ox, oy] = [x + Math.cos(a) * 28, y - 10 + Math.sin(a) * 9];
    poly(c, [[ox, oy - 5], [ox + 3, oy], [ox, oy + 5], [ox - 3, oy]], color);
  }
}

const HERO_SCALE = 0.6; // pixels da folha de arte para unidades do mapa
const facing = new Map();

// (x, y) é o ponto dos pés. frame: idle | attack | ult.
export function drawHero(c, char, x, y, { frame = 'idle', now = 0, flip = false, push = 0 } = {}) {
  const pose = sprite(char, frame);
  const { img, box: [w, h, ax, ay] } = pose;
  const reach = frame !== 'idle' && pose === sprite(char, 'idle') ? 26 : 17; // quem só tem um desenho se move mais
  if (!img.complete || !img.naturalWidth) return;
  c.save();
  c.translate(x, y);
  c.scale(flip ? -HERO_SCALE : HERO_SCALE, HERO_SCALE);
  c.translate(push * reach, 0);
  c.rotate(push * 0.11);
  c.scale(1 + push * 0.07, 1 - push * 0.07);
  const breath = Math.sin(now * 2.6 + x) * 0.018;
  c.scale(1 - breath * 0.5, 1 + breath);
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, -ax, -ay, w, h);
  c.restore();
}

// altura do desenho em múltiplos do raio de colisão
const FOE_TALL = { matriarca: 2.6, dragonete: 2.8, couracado: 3, cisao: 2.6, fragmento: 2.6, elite: 3.1 };
const tall = (type) => FOE_TALL[type] ?? (ENEMIES[type].boss ? 3.9 : 3.3);

// (x, y) é o centro do corpo, onde os golpes acertam.
export function drawEnemy(c, type, x, y, now, { frozen = false, hidden = false, scale = 1, hurt = 0, flip = false } = {}) {
  const d = ENEMIES[type];
  const img = foe(type);
  if (!img.naturalWidth) return;
  const r = d.size * scale;
  const h = r * tall(type);
  const w = (h * img.naturalWidth) / img.naturalHeight;
  const feet = r * 1.15;
  const floats = d.flying || d.invisible || type === 'glacial';
  const beat = frozen || !now ? 0 : now * (4 + d.speed * 0.07) + x * 0.05;
  c.save();
  c.globalAlpha = hidden ? 0.1 : 1;
  oval(c, x, y + (d.flying ? r * 2 : feet), Math.min(w * 0.36, r * 1.5), r * 0.34, 'rgba(8,6,20,.38)');
  c.globalAlpha = hidden ? 0.25 : d.invisible ? 0.85 : 1;
  c.translate(x, y + feet + (floats ? Math.sin(beat * 0.5) * r * 0.16 : -Math.abs(Math.sin(beat)) * r * (d.boss ? 0.05 : 0.16)));
  if (!floats) c.rotate(Math.sin(beat) * (d.boss ? 0.015 : 0.06));
  const breath = Math.sin(beat * (floats ? 1 : 2)) * 0.03;
  c.scale((flip ? -1 : 1) * (1 + breath + hurt * 0.18), 1 - breath - hurt * 0.16);
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, -w / 2, -h, w, h);
  if (hurt) { c.globalAlpha = hurt * hurt * 0.75; c.drawImage(foeFlash(type), -w / 2, -h, w, h); }
  c.restore();
}
// topo do desenho, para barra de vida e marcas
const foeTop = (type) => ENEMIES[type].size * (tall(type) - 1.15);

const PATH_COLORS = ['#ff5a5f', '#e8b84b', '#62e39a'];

function statusMarks(c, e, now) {
  const r = ENEMIES[e.type].size;
  const top = e.y - foeTop(e.type);
  if (e.status.mark > 0) poly(c, [[e.x, top - 21], [e.x + 5, top - 16], [e.x, top - 11], [e.x - 5, top - 16]], '#ffd45c');
  if (e.status.burn > 0) for (let i = 0; i < 4; i++) {
    const [x, h] = [e.x + (i - 1.5) * r * 0.55, r * (0.8 + Math.sin(now * 14 + i * 2) * 0.35)];
    poly(c, [[x - 5, e.y + r * 0.5], [x + Math.sin(now * 11 + i) * 3, e.y + r * 0.5 - h * 1.7], [x + 5, e.y + r * 0.5]], '#ff7a2ccc');
    poly(c, [[x - 2.5, e.y + r * 0.5], [x, e.y + r * 0.5 - h * 0.9], [x + 2.5, e.y + r * 0.5]], '#ffe07a');
  }
  if (e.status.freeze > 0) {
    const q = r + 5;
    c.outline = 1.5;
    poly(c, [[e.x - q, e.y + q], [e.x - q * 1.15, e.y - q * 0.2], [e.x - q * 0.5, e.y - q * 1.25], [e.x + q * 0.35, e.y - q], [e.x + q * 1.1, e.y - q * 0.45], [e.x + q, e.y + q]], 'rgba(160,226,255,.55)');
    c.outline = 0;
    poly(c, [[e.x - q * 0.75, e.y + q * 0.5], [e.x - q * 0.8, e.y - q * 0.2], [e.x - q * 0.35, e.y - q * 0.95], [e.x - q * 0.45, e.y]], 'rgba(255,255,255,.7)');
  }
  else if (e.status.slow > 0) circle(c, e.x, e.y, r + 3, null, 'rgba(111,214,255,.8)', 1.5);
  if (e.status.silence > 0) { c.strokeStyle = '#b98cff'; c.lineWidth = 2; c.beginPath(); c.moveTo(e.x - 5, e.y + r + 3); c.lineTo(e.x + 5, e.y + r + 8); c.moveTo(e.x + 5, e.y + r + 3); c.lineTo(e.x - 5, e.y + r + 8); c.stroke(); }
  if (e.status.soak > 0) for (let i = 0; i < 3; i++) { const k = (now * 1.6 + i / 3) % 1; oval(c, e.x + (i - 1) * r * 0.7, e.y + r * (k * 1.4 - 0.5), 2.2, 3.6, '#58b8ff'); }
  if (e.status.shred > 0) { c.strokeStyle = '#ff9a6b'; c.lineWidth = 2; c.beginPath(); c.moveTo(e.x + 2, e.y - r * 0.8); c.lineTo(e.x - 3, e.y - r * 0.2); c.lineTo(e.x + 3, e.y + r * 0.1); c.lineTo(e.x - 1, e.y + r * 0.7); c.stroke(); }
  if (e.status.stun > 0) for (let i = 0; i < 3; i++) circle(c, e.x + Math.cos(now * 8 + i * 2.1) * r, top - 1 + Math.sin(now * 8 + i * 2.1) * 3, 2.8, '#ffe36a', INK, 1);
}

export function resetEffects() { fx.reset(); facing.clear(); }

export function draw(c, g, view, dt, now) {
  const { cam } = view;
  const key = `${g.stage},${cam.w},${cam.h},${cam.s},${cam.ox},${cam.oy}`;
  if (key !== backdropKey) {
    backdrop = drawBackdrop(cam, stageOf(g));
    backdropKey = key;
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(backdrop, 0, 0);
  fx.calm = calm.matches || view.softFx;
  fx.ui = Math.min(2, Math.max(1, (0.8 * (devicePixelRatio || 1)) / cam.s));
  for (const e of g.events) {
    if (e.kind === 'death') fx.show(1, 0.2, (q, k) => { q.globalAlpha = k; drawEnemy(q, e.type, e.x, e.y, 0, { hurt: 1, flip: facing.get(e.id), scale: 1 + (1 - k) * 0.5 }); });
  }
  fx.absorb(g.events, g, { numbers: view.showNumbers });
  fx.update(dt);
  const [jx, jy] = fx.shakeOffset();
  if (dt && (jx || jy)) c.drawImage(backdrop, jx * cam.s, jy * cam.s);
  c.setTransform(cam.s, 0, 0, cam.s, cam.ox + (dt ? jx * cam.s : 0), cam.oy + (dt ? jy * cam.s : 0));
  drawRoutes(c, g, now);
  drawRule(c, g, now);
  for (const z of g.zones) fx.lava(c, z, g.time, now);
  fx.draw(c, 0);
  drawCore(c, g, now);
  if (g.rules.refuge > g.time) {
    const [x, y] = stageOf(g).path.at(-1);
    circle(c, x, y - 12, 50 + Math.sin(now * 5) * 3, 'rgba(255,233,176,.22)', TOWERS.deusa.color, 4);
  }

  const selected = g.towers.find((t) => t.id === view.selected);
  if (selected) {
    const range = computeStats(g, selected).range;
    circle(c, selected.x, selected.y, range, 'rgba(236,232,244,.07)', 'rgba(236,232,244,.4)', 1);
  }
  for (const t of [...g.towers].sort((a, b) => a.y - b.y)) {
    const def = TOWERS[t.char];
    const stats = computeStats(g, t);
    const target = pickTarget(g, t, stats);
    // golpe: recua um instante antes, avança rápido, volta devagar
    const since = 1 / stats.rate - t.cooldown;
    const swing = Math.min(0.32, 0.55 / stats.rate);
    const attacking = t.shots > 0 && since < swing;
    const beat = since / swing;
    const push = attacking ? (beat < 0.2 ? beat / 0.2 : (1 - beat) / 0.8) : target && t.cooldown > 0 && t.cooldown < 0.12 ? -0.5 * (1 - t.cooldown / 0.12) : 0;
    if (target) facing.set(t.id, target.x < t.x);
    const casting = t.formUntil > g.time || fx.isCasting(t.id);
    if ((g.stars[t.char] ?? 0) >= 5) {
      // aura de 5 estrelas: anel dourado girando aos pés
      const spin = now * 1.6;
      oval(c, t.x, t.y + 17, 27, 12, '#ffd66b44');
      for (let i = 0; i < 6; i++) circle(c, t.x + Math.cos(spin + i) * 27, t.y + 17 + Math.sin(spin + i) * 12, 2.2, '#fff3c4');
    }
    if (t.formUntil > g.time) fx.aura(c, t.x, t.y, def.color, now);
    else if (t.eclipse > g.time) {
      fx.aura(c, t.x, t.y, TOWERS.despertar.color, now);
      oval(c, t.x, t.y + 17, 31 + Math.sin(now * 6) * 2, 14, '#2a0a5ecc');
      oval(c, t.x, t.y + 17, 25, 11, TOWERS.despertar.color);
    }
    oval(c, t.x, t.y + 17, 22, 10, `${def.color}40`);
    c.strokeStyle = def.color;
    c.lineWidth = t.id === view.selected ? 5 : 3;
    c.beginPath(); c.ellipse(t.x, t.y + 17, 21, 9, 0, 0, TAU); c.stroke();
    c.strokeStyle = t.id === view.selected ? '#fff' : 'rgba(255,255,255,.55)';
    c.lineWidth = 1.2;
    c.beginPath(); c.ellipse(t.x, t.y + 17, 16, 6.5, 0, 0, TAU); c.stroke();
    drawHero(c, t.char, t.x, t.y + 20, { frame: casting ? 'ult' : attacking ? 'attack' : 'idle', now, flip: facing.get(t.id), push });
    if (t.buffs?.until > g.time) for (let i = 0; i < 3; i++) oval(c, t.x + (i - 1) * 13, t.y + 16 - ((now * 26 + i * 13) % 40), 1.6, 4, '#e3b8ff');
    const pips = t.paths.flatMap((n, i) => Array(n).fill(PATH_COLORS[i]));
    pips.forEach((color, i) => {
      const px = t.x + (i - (pips.length - 1) / 2) * 7.5;
      poly(c, [[px, t.y + 21], [px + 3.5, t.y + 25], [px, t.y + 29], [px - 3.5, t.y + 25]], color);
    });
    if (t.charge >= 1) {
      const top = t.y - 64 + Math.sin(now * 5) * 3;
      c.outline = 1.5;
      poly(c, [[t.x, top - 7], [t.x + 6, top], [t.x, top + 7], [t.x - 6, top]], def.color);
      c.outline = 0;
    }
    if (t.stun > 0) for (let i = 0; i < 3; i++) circle(c, t.x + Math.cos(now * 7 + i * 2.1) * 14, t.y - 48 + Math.sin(now * 7 + i * 2.1) * 4, 3, '#ffe36a');
  }

  const order = [...g.enemies].sort((a, b) => (ENEMIES[a.type].flying ? 1 : 0) - (ENEMIES[b.type].flying ? 1 : 0) || a.y - b.y);
  for (const e of order) {
    const d = ENEMIES[e.type];
    const hidden = d.invisible && !e.revealed && !(e.status.mark > 0);
    const [ahead] = pointAt(routeOf(g, e), e.dist + 6);
    if (Math.abs(ahead - e.x) > 1) facing.set(e.id, ahead < e.x);
    const blow = fx.hurtOf(e.id);
    const kick = blow ? blow.k * (d.boss ? 2 : 6) : 0;
    drawEnemy(c, e.type, e.x + (kick && Math.cos(blow.angle) * kick), e.y + (kick && Math.sin(blow.angle) * kick), now, { frozen: e.status.freeze > 0, hidden, hurt: hidden ? 0 : (blow?.k ?? 0), flip: facing.get(e.id) });
    statusMarks(c, e, now);
    if (g.rules.chain > g.time) circle(c, e.x, e.y, d.size + 6 + Math.sin(now * 9) * 2, null, TOWERS.vazio.color, 2.5);
    if (e.shield > 0) circle(c, e.x, e.y - d.size * 0.8, d.size * 2.1, 'rgba(150,120,255,.12)', '#b9a4ff', 3);
    if (e.casting > 0) circle(c, e.x, e.y, d.roar.radius, `rgba(255,61,129,${0.1 + Math.sin(now * 20) * 0.05})`, '#ff3d81', 2);
    if (!d.boss && !d.mini && e.hp < e.maxHp && !hidden) {
      const bar = Math.max(26, d.size * 2);
      const hp = Math.max(0, e.hp / e.maxHp);
      c.fillStyle = '#161226'; c.fillRect(e.x - bar / 2 - 1, e.y - foeTop(e.type) - 9, bar + 2, 6);
      c.fillStyle = hp > 0.5 ? '#7ddf8b' : hp > 0.25 ? '#e8b84b' : '#e5556f';
      c.fillRect(e.x - bar / 2, e.y - foeTop(e.type) - 8, bar * hp, 4);
    }
  }
  for (const p of g.projectiles) {
    const t = g.towers.find((q) => q.id === p.tower);
    if (t) fx.projectile(c, p, t.char, t, g.enemies.find((q) => q.id === p.target), now, dt);
  }
  for (const q of g.clones) fx.clone(c, q, TOWERS.caos.color, now);
  fx.draw(c, 1);

  drawWeather(c, g, now);
  const boss = g.enemies.find((e) => ENEMIES[e.type].boss) ?? g.enemies.find((e) => ENEMIES[e.type].mini);
  if (boss) {
    const w = 480;
    const x = (MAP.width - w) / 2;
    c.fillStyle = 'rgba(14,9,26,.85)'; c.fillRect(x - 8, 8, w + 16, 44);
    c.fillStyle = '#ff3d81'; c.fillRect(x, 34, (w * Math.max(0, boss.hp)) / boss.maxHp, 10);
    c.strokeStyle = '#fff'; c.lineWidth = 1; c.strokeRect(x, 34, w, 10);
    c.font = 'bold 15px Grenze, serif'; c.fillStyle = '#fff'; c.textAlign = 'center';
    c.fillText(`${ENEMIES[boss.type].name}${boss.bossPhase ? ` · Fase ${boss.bossPhase}/3` : ''}${boss.shield > 0 ? ` · Escudo ${boss.shield}` : ''}${boss.casting > 0 ? ' · CARREGANDO GRITO' : ''}`, MAP.width / 2, 27);
  }

  if (view.ghost) {
    const { x, y, char, valid } = view.ghost;
    circle(c, x, y, TOWERS[char].stats.range, valid ? 'rgba(255,255,255,.1)' : 'rgba(255,80,80,.12)', valid ? '#fff' : '#ff5c7a', 1.5);
    c.globalAlpha = 0.7;
    drawHero(c, char, x, y + 20, { now });
    c.globalAlpha = 1;
    circle(c, x, y + 12, 20, null, valid ? '#7ef08a' : '#ff5c7a', 3);
  }
  fx.draw(c, 2);
}

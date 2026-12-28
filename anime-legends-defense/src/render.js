// Desenho em canvas. Só lê o estado; efeitos visuais vivem aqui, não na simulação.
import { MAP, TOWERS, ENEMIES, CONFIG } from './data.js';
import { GROUND, AIR, pointAt, computeStats } from './combat.js';

const TAU = Math.PI * 2;
let effects = [];
let backdrop = null;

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
};

function drawBackdrop() {
  const canvas = document.createElement('canvas');
  canvas.width = MAP.width;
  canvas.height = MAP.height;
  const c = canvas.getContext('2d');
  c.fillStyle = '#1f3a2e';
  c.fillRect(0, 0, MAP.width, MAP.height);
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) circle(c, rnd() * MAP.width, rnd() * MAP.height, 6 + rnd() * 26, `rgba(${rnd() < 0.5 ? '58,105,72' : '18,42,36'},.28)`);
  for (let i = 0; i < 420; i++) {
    const x = rnd() * MAP.width;
    const y = rnd() * MAP.height;
    c.strokeStyle = 'rgba(132,190,120,.35)';
    c.beginPath();
    c.moveTo(x - 3, y - 4);
    c.lineTo(x, y);
    c.lineTo(x + 3, y - 4);
    c.stroke();
  }
  const trace = (width, color) => {
    c.beginPath();
    MAP.path.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.stroke();
  };
  trace(CONFIG.pathHalfWidth * 2 + 8, '#4a3d33');
  trace(CONFIG.pathHalfWidth * 2, '#8d775c');
  trace(CONFIG.pathHalfWidth * 2 - 14, '#9b8466');
  for (let d = 20; d < GROUND.length; d += 17) {
    const [x, y] = pointAt(GROUND, d);
    circle(c, x + (rnd() - 0.5) * 30, y + (rnd() - 0.5) * 30, 1.5 + rnd() * 3, 'rgba(60,48,40,.3)');
  }
  c.setLineDash([4, 12]);
  c.strokeStyle = 'rgba(160,230,220,.28)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(...pointAt(AIR, 0));
  c.lineTo(...pointAt(AIR, AIR.length));
  c.stroke();
  return canvas;
}

function drawCore(c, g, now) {
  const [x, y] = MAP.path.at(-1);
  const hurt = g.core / CONFIG.core;
  const color = hurt > 0.5 ? '#6ff0ff' : hurt > 0.25 ? '#ffd45c' : '#ff5c7a';
  const pulse = 1 + Math.sin(now * 3) * 0.06;
  circle(c, x, y, 38 * pulse, 'rgba(120,220,255,.14)');
  circle(c, x, y + 22, 24, '#2b2540');
  const h = 34 * pulse;
  poly(c, [[x, y - h], [x + 18, y - 4], [x, y + 24], [x - 18, y - 4]], color);
  poly(c, [[x, y - h], [x + 6, y - 4], [x, y + 24], [x - 18, y - 4]], 'rgba(255,255,255,.3)');
}

// Chibi original de cada personagem, desenhado em vetor. Usado no mapa e nos retratos.
export function drawHero(c, char, x, y, scale = 1, attack = 0, now = 0, powered = false) {
  const color = TOWERS[char].color;
  c.save();
  c.translate(x, y + Math.sin(now * 2.6 + char.length) * 1.2);
  c.scale(scale, scale);
  if (powered) circle(c, 0, -4, 30 + Math.sin(now * 12) * 3, 'rgba(255,70,130,.25)', '#ff5c7a');
  const lean = attack * 3;
  const cloak = { lyra: '#8a6a1f', kael: powered ? '#a0124a' : '#3d1f35', nyx: '#3b2766', brann: '#7a2e14', sora: '#1d5873' }[char];
  poly(c, [[-13, 18], [-7, -3], [7, -3], [13, 18]], cloak);
  poly(c, [[-4, -2], [4, -2], [2, 17], [-2, 17]], color);
  const hair = { lyra: '#ffe7a0', kael: powered ? '#ff3d6e' : '#f2f2f7', nyx: '#8d5cf0', brann: '#e8531f', sora: '#bfefff' }[char];
  // cabelo de trás
  if (char === 'lyra') poly(c, [[-13, -14], [-18, 10], [-8, 0]], hair);
  if (char === 'nyx') { poly(c, [[-12, -14], [-16, 9], [-6, -2]], hair); poly(c, [[12, -14], [16, 9], [6, -2]], hair); }
  if (char === 'sora') circle(c, 11, -18, 6, hair);
  circle(c, lean, -12, 11, '#f7d3bd');
  const tufts = {
    lyra: [[-12, -12], [-10, -25], [2, -28], [12, -21], [12, -9], [6, -18], [-2, -15]],
    kael: [[-13, -10], [-15, -27], [-6, -22], [-2, -31], [5, -22], [15, -27], [12, -10], [3, -17]],
    nyx: [[-12, -10], [-11, -25], [0, -29], [11, -25], [12, -10], [2, -19]],
    brann: [[-12, -13], [-16, -24], [-7, -23], [-6, -33], [2, -24], [9, -32], [10, -22], [17, -23], [11, -12], [0, -19]],
    sora: [[-12, -8], [-12, -24], [2, -27], [13, -18], [11, -8], [8, -18], [-6, -17]],
  }[char];
  poly(c, tufts.map(([px, py]) => [px + lean, py]), hair);
  circle(c, -4 + lean, -10, 1.8, '#241a2e');
  circle(c, 5 + lean, -10, 1.8, powered ? '#ff1f4f' : '#241a2e');
  c.lineCap = 'round';
  if (char === 'lyra') {
    c.strokeStyle = '#ffd45c'; c.lineWidth = 2.5; c.beginPath(); c.arc(11, 3, 13, -1.2, 1.2); c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.moveTo(16, -9); c.lineTo(10 - attack * 9, 3); c.lineTo(16, 15); c.stroke();
  } else if (char === 'kael') {
    c.save(); c.translate(11, 5); c.rotate(0.6 + attack * 1.6);
    poly(c, [[-2.5, 0], [2.5, 0], [2, -28], [0, -33], [-2, -28]], '#e9dcff'); poly(c, [[-7, 0], [7, 0], [7, 3], [-7, 3]], '#ff5c7a'); c.restore();
  } else if (char === 'nyx') {
    for (let i = 0; i < 3; i++) { const a = now * 2 + (i * TAU) / 3; circle(c, Math.cos(a) * (18 + attack * 5), 2 + Math.sin(a) * 7, 3, '#d5bcff'); }
  } else if (char === 'brann') {
    c.save(); c.translate(15, 11); c.rotate(0.35 + attack * 1.1);
    poly(c, [[-1.5, 8], [1.5, 8], [1.5, -18], [-1.5, -18]], '#6b4a34'); poly(c, [[-8, -26], [8, -26], [8, -16], [-8, -16]], '#ffb35c'); c.restore();
  } else {
    c.strokeStyle = '#d8f6ff'; c.lineWidth = 2; c.beginPath(); c.moveTo(13, 17); c.lineTo(15, -12); c.stroke();
    poly(c, [[15, -22 - attack * 3], [20, -15], [15, -9], [10, -15]], '#6fd6ff');
  }
  c.restore();
}

export function drawEnemy(c, type, x, y, now, { frozen = false, hidden = false, scale = 1 } = {}) {
  const d = ENEMIES[type];
  const r = d.size * scale;
  c.save();
  c.translate(x, y);
  c.globalAlpha = hidden ? 0.22 : d.invisible ? 0.75 : 1;
  const color = frozen ? '#bfeaff' : d.color;
  c.fillStyle = 'rgba(0,0,0,.25)';
  c.beginPath();
  c.ellipse(0, r * (d.flying ? 1.7 : 0.9), r * 0.85, r * 0.3, 0, 0, TAU);
  c.fill();
  if (d.flying) {
    const flap = Math.sin(now * 14) * r * 0.5;
    poly(c, [[-r * 0.5, 0], [-r * 2, -flap], [-r * 1.2, r * 0.6]], color);
    poly(c, [[r * 0.5, 0], [r * 2, -flap], [r * 1.2, r * 0.6]], color);
  }
  if (type === 'corredor') poly(c, [[-r * 1.8, -r * 0.6], [-r * 0.4, -r * 0.3], [-r * 0.6, r * 0.5]], color);
  if (type === 'elite' || d.boss) {
    poly(c, [[-r * 0.8, -r * 0.3], [-r * 1.3, -r * 1.5], [-r * 0.2, -r * 0.9]], '#efe3c2');
    poly(c, [[r * 0.8, -r * 0.3], [r * 1.3, -r * 1.5], [r * 0.2, -r * 0.9]], '#efe3c2');
  }
  if (d.boss) {
    c.strokeStyle = '#5a1640'; c.lineWidth = 5; c.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      c.beginPath(); c.moveTo(i * r * 0.35, r * 0.6);
      c.quadraticCurveTo(i * r * 0.6 + Math.sin(now * 3 + i) * 9, r * 1.2, i * r * 0.55, r * 1.55); c.stroke();
    }
  }
  const squash = 1 + Math.sin(now * 8 + x * 0.05) * 0.05;
  if (type === 'cisao') { circle(c, -r * 0.35, 0, r * 0.75, color); circle(c, r * 0.35, 0, r * 0.75, color); } else {
    c.beginPath(); c.ellipse(0, 0, r * squash, r / squash, 0, 0, TAU); c.fillStyle = color; c.fill();
  }
  if (d.armor > 100) { poly(c, [[-r, -r * 0.1], [0, -r * 1.15], [r, -r * 0.1], [0, r * 0.15]], '#cfd6e2'); c.strokeStyle = '#596276'; c.lineWidth = 2; c.stroke(); }
  if (d.regen) { c.fillStyle = '#fff'; c.fillRect(-2, -r * 0.95, 4, 10); c.fillRect(-5, -r * 0.95 + 3, 10, 4); }
  if (d.explode) { circle(c, 0, -r * 1.05, 3 + Math.sin(now * 12) * 1.5, '#ffe36a'); circle(c, 0, 0, r * 0.45, 'rgba(255,230,100,.55)'); }
  if (d.summon) { poly(c, [[-r * 1.05, -r * 0.1], [0, -r * 1.6], [r * 1.05, -r * 0.1]], '#3b2766'); }
  const eye = d.boss ? '#ffe9f3' : '#161022';
  circle(c, -r * 0.3, r * 0.05, Math.max(1.6, r * 0.13), eye);
  circle(c, r * 0.3, r * 0.05, Math.max(1.6, r * 0.13), eye);
  c.restore();
}

function statusMarks(c, e, now) {
  const r = ENEMIES[e.type].size;
  if (e.status.mark > 0) poly(c, [[e.x, e.y - r - 19], [e.x + 5, e.y - r - 14], [e.x, e.y - r - 9], [e.x - 5, e.y - r - 14]], '#ffd45c');
  if (e.status.burn > 0) for (let i = 0; i < 3; i++) circle(c, e.x + Math.sin(now * 9 + i * 2) * r, e.y - ((now * 30 + i * 9) % 22), 2.5, '#ff8a3d');
  if (e.status.freeze > 0) { c.fillStyle = 'rgba(180,235,255,.45)'; c.fillRect(e.x - r - 3, e.y - r - 3, r * 2 + 6, r * 2 + 6); }
  else if (e.status.slow > 0) circle(c, e.x, e.y, r + 3, null, 'rgba(111,214,255,.8)', 1.5);
  if (e.status.stun > 0) circle(c, e.x + Math.cos(now * 8) * r, e.y - r, 2.5, '#fff');
}

function addEffects(events, showNumbers) {
  for (const e of events) {
    if (e.kind === 'hit') {
      if (showNumbers && e.value >= 1 && effects.length < 90) effects.push({ ...e, x: e.x + (Math.random() - 0.5) * 16, life: 0.6, max: 0.6 });
    } else {
      const life = { boom: 0.35, slash: 0.18, roar: 0.6, ult: 1.1, death: 0.35, leak: 0.7, text: 1.3 }[e.kind] ?? 0.4;
      effects.push({ ...e, life, max: life });
    }
  }
  events.length = 0;
}

function drawEffects(c, dt) {
  c.textAlign = 'center';
  for (const e of effects) {
    e.life -= dt;
    const k = Math.max(0, e.life / e.max);
    c.globalAlpha = k;
    if (e.kind === 'hit') {
      c.font = `${e.crit ? 'bold 17px' : '12px'} system-ui`;
      c.fillStyle = e.crit ? '#ffd45c' : '#fff';
      c.fillText(e.value, e.x, e.y - 18 - (1 - k) * 18);
    } else if (e.kind === 'boom') circle(c, e.x, e.y, e.radius * (1 - k * 0.6), null, e.color, 4);
    else if (e.kind === 'death') for (let i = 0; i < 6; i++) circle(c, e.x + Math.cos(i) * (1 - k) * 30, e.y + Math.sin(i) * (1 - k) * 30, 3, e.color);
    else if (e.kind === 'slash') {
      c.strokeStyle = e.color; c.lineWidth = 5 * k + 1; c.beginPath(); c.arc(e.x, e.y, 18, -2.4 + (1 - k) * 2, 0.4 + (1 - k) * 2); c.stroke();
    } else if (e.kind === 'roar') circle(c, e.x, e.y, e.radius * (1.1 - k * 0.3), 'rgba(255,61,129,.2)', '#ff3d81', 5);
    else if (e.kind === 'leak') { c.font = 'bold 22px system-ui'; c.fillStyle = '#ff5c7a'; c.fillText(`-${e.value}`, e.x - 20, e.y - 44 - (1 - k) * 20); }
    else if (e.kind === 'ult') {
      circle(c, e.x, e.y, (e.radius ?? 420) * (1 - k * k), null, e.color, 6 * k + 2);
      c.font = 'bold 26px Cinzel, serif'; c.fillStyle = e.color; c.fillText(e.name, MAP.width / 2, 70);
    } else if (e.kind === 'text') { c.font = 'bold 18px system-ui'; c.fillStyle = '#fff'; c.fillText(e.text, e.x, e.y - (1 - k) * 16); }
    c.globalAlpha = 1;
  }
  effects = effects.filter((e) => e.life > 0);
}

export function resetEffects() { effects = []; }

export function draw(c, g, view, dt, now) {
  backdrop ??= drawBackdrop();
  c.drawImage(backdrop, 0, 0);
  addEffects(g.events, view.showNumbers);
  drawCore(c, g, now);

  const selected = g.towers.find((t) => t.id === view.selected);
  if (selected) {
    const range = computeStats(g, selected).range;
    circle(c, selected.x, selected.y, range, 'rgba(255,255,255,.08)', 'rgba(255,255,255,.6)', 1.5);
  }
  for (const t of g.towers) {
    const def = TOWERS[t.char];
    const rate = computeStats(g, t).rate;
    const attack = Math.max(0, (t.cooldown * rate - 0.6) / 0.4);
    circle(c, t.x, t.y + 12, 20, 'rgba(10,12,28,.45)', t.id === view.selected ? '#fff' : def.color, t.id === view.selected ? 3 : 1.5);
    drawHero(c, t.char, t.x, t.y, 1, attack, now, t.formUntil > g.time);
    for (let i = 0; i < t.level; i++) circle(c, t.x - 8 + i * 8, t.y + 26, 2.6, '#fff');
    if (t.charge >= 1) circle(c, t.x, t.y + 12, 24 + Math.sin(now * 6) * 2, null, '#ffd45c', 2.5);
    if (t.stun > 0) for (let i = 0; i < 3; i++) circle(c, t.x + Math.cos(now * 7 + i * 2.1) * 14, t.y - 32 + Math.sin(now * 7 + i * 2.1) * 4, 3, '#ffe36a');
  }

  const order = [...g.enemies].sort((a, b) => (ENEMIES[a.type].flying ? 1 : 0) - (ENEMIES[b.type].flying ? 1 : 0) || a.y - b.y);
  for (const e of order) {
    const d = ENEMIES[e.type];
    const hidden = d.invisible && !e.revealed && !(e.status.mark > 0);
    drawEnemy(c, e.type, e.x, e.y, now, { frozen: e.status.freeze > 0, hidden });
    statusMarks(c, e, now);
    if (e.shield > 0) circle(c, e.x, e.y, d.size + 10, 'rgba(150,120,255,.2)', '#b9a4ff', 3);
    if (e.casting > 0) circle(c, e.x, e.y, d.roar.radius, `rgba(255,61,129,${0.1 + Math.sin(now * 20) * 0.05})`, '#ff3d81', 2);
    if (!d.boss && e.hp < e.maxHp && !hidden) {
      c.fillStyle = '#120d1f'; c.fillRect(e.x - 15, e.y - d.size - 8, 30, 4);
      c.fillStyle = '#7ef08a'; c.fillRect(e.x - 15, e.y - d.size - 8, (30 * e.hp) / e.maxHp, 4);
    }
  }
  for (const p of g.projectiles) {
    circle(c, p.x, p.y, 7, `${p.color}55`);
    circle(c, p.x, p.y, 3.5, p.color);
  }

  const boss = g.enemies.find((e) => ENEMIES[e.type].boss);
  if (boss) {
    const w = 480;
    const x = (MAP.width - w) / 2;
    c.fillStyle = 'rgba(14,9,26,.85)'; c.fillRect(x - 8, 8, w + 16, 44);
    c.fillStyle = '#ff3d81'; c.fillRect(x, 34, (w * Math.max(0, boss.hp)) / boss.maxHp, 10);
    c.strokeStyle = '#fff'; c.lineWidth = 1; c.strokeRect(x, 34, w, 10);
    c.font = 'bold 15px Cinzel, serif'; c.fillStyle = '#fff'; c.textAlign = 'center';
    c.fillText(`${ENEMIES[boss.type].name} · Fase ${boss.bossPhase}/3${boss.shield > 0 ? ` · Escudo ${boss.shield}` : ''}${boss.casting > 0 ? ' · CARREGANDO GRITO' : ''}`, MAP.width / 2, 27);
  }

  if (view.ghost) {
    const { x, y, char, valid } = view.ghost;
    circle(c, x, y, TOWERS[char].stats.range, valid ? 'rgba(255,255,255,.1)' : 'rgba(255,80,80,.12)', valid ? '#fff' : '#ff5c7a', 1.5);
    c.globalAlpha = 0.7;
    drawHero(c, char, x, y, 1, 0, now);
    c.globalAlpha = 1;
    circle(c, x, y + 12, 20, null, valid ? '#7ef08a' : '#ff5c7a', 3);
  }
  drawEffects(c, dt);
}

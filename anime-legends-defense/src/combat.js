// Atributos, alvo, dano e status. Funções puras sobre o estado; sem DOM.
import { CONFIG, LIMITS, TOWERS, ENEMIES, STAGES } from './data.js';

export function measure(points) {
  const seg = [];
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const len = Math.hypot(bx - ax, by - ay);
    seg.push({ ax, ay, bx, by, len, start: length });
    length += len;
  }
  return { seg, length };
}
export const ROUTES = Object.fromEntries(STAGES.map((s) => [s.id, { ground: measure(s.path), air: measure(s.air) }]));

export function pointAt(route, dist) {
  const s = route.seg.find((q) => dist <= q.start + q.len) ?? route.seg.at(-1);
  const k = Math.max(0, Math.min(1, (dist - s.start) / s.len));
  return [s.ax + (s.bx - s.ax) * k, s.ay + (s.by - s.ay) * k];
}

export const dist2d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const routeOf = (g, enemy) => ROUTES[g.stage][ENEMIES[enemy.type].flying ? 'air' : 'ground'];

// Número fixo nunca piora o que outro caminho já deu. freezeEvery é o único em que menor é melhor.
function applyMods(stats, mods) {
  for (const [k, v] of Object.entries(mods.mul ?? {})) stats[k] *= v;
  for (const [k, v] of Object.entries(mods.set ?? {})) {
    stats[k] = typeof v !== 'number' || stats[k] === undefined ? v : k === 'freezeEvery' ? Math.min(stats[k], v) : Math.max(stats[k], v);
  }
}

// Regra da fase
export const ruleOf = (g) => STAGES.find((s) => s.id === g.stage).rule;
export const surge = (g) => ruleOf(g).elements?.[Math.max(0, g.wave - (g.phase === 'build' ? 0 : 1)) % ruleOf(g).elements.length];
export const blizzard = (g) => ruleOf(g).id === 'nevasca' && g.phase === 'wave' && g.waveTime % ruleOf(g).every >= ruleOf(g).every - ruleOf(g).length;
const near = (tower, spots, radius) => spots.some(([x, y]) => Math.hypot(tower.x - x, tower.y - y) <= radius);
function applyRule(g, tower, s) {
  const r = ruleOf(g);
  if (r.spots && near(tower, r.spots, r.radius)) { s.damage *= r.damage; s.range *= r.range; }
  if (r.lights && s.element !== 'light' && !near(tower, r.lights, r.radius)) s.range *= r.range;
  if (blizzard(g) && !g.towers.some((a) => TOWERS[a.char].stats.element === 'fire' && (a === tower || dist2d(a, tower) <= builtStats(a).range))) s.rate *= r.rate;
}

// Atributos com as melhorias compradas; refeitos só quando a torre evolui.
const built = new WeakMap();
export function builtStats(tower) {
  const key = tower.paths.join();
  let hit = built.get(tower);
  if (hit?.key !== key) {
    const def = TOWERS[tower.char];
    const stats = { ...def.stats };
    tower.paths.forEach((tier, i) => { for (let n = 0; n < tier; n++) applyMods(stats, def.paths[i][n]); });
    built.set(tower, (hit = { key, stats }));
  }
  return hit.stats;
}

function ownStats(g, tower) {
  const s = { ...builtStats(tower) };
  s.damage *= 1 + CONFIG.starDamage * (g.stars[tower.char] ?? 0);
  if (tower.formUntil > g.time) {
    for (const [k, v] of Object.entries(TOWERS[tower.char].ult.form)) s[k] *= v;
  }
  return s;
}

// Bônus de área mais forte entre os aliados que cobrem a torre; iguais não acumulam.
const AURAS = ['auraRate', 'auraDamage', 'auraRange', 'auraCharge', 'ward'];
export function auras(g, tower) {
  const best = Object.fromEntries(AURAS.map((k) => [k, 0]));
  for (const ally of g.towers) {
    if (ally === tower || ally.stun > 0) continue;
    const a = builtStats(ally);
    if (AURAS.some((k) => a[k]) && dist2d(ally, tower) <= a.range) for (const k of AURAS) best[k] = Math.max(best[k], a[k] ?? 0);
  }
  return best;
}

export function computeStats(g, tower) {
  const s = ownStats(g, tower);
  if (tower.buffs && tower.buffs.until > g.time) {
    s.rate *= tower.buffs.rate;
    s.damage *= tower.buffs.damage;
  }
  if (tower.eclipse > g.time) Object.assign(s, { element: 'shadow', eclipse: true });
  const aura = auras(g, tower);
  s.rate *= 1 + aura.auraRate;
  s.damage *= 1 + aura.auraDamage;
  s.range *= 1 + aura.auraRange;
  applyRule(g, tower, s);
  for (const [k, max] of Object.entries(LIMITS)) if (s[k] > max) s[k] = max;
  return s;
}

export function targetable(g, stats, enemy) {
  if (enemy.dead) return false;
  const def = ENEMIES[enemy.type];
  if (def.flying && !stats.air) return false;
  if (def.invisible && !(stats.detect || enemy.revealed || enemy.status.mark > 0)) return false;
  return true;
}

// Cada chave devolve [critério, desempate]; vence o maior.
const SCORE = {
  first: (e, t, g) => [e.dist / routeOf(g, e).length, 0],
  last: (e, t, g) => [-e.dist / routeOf(g, e).length, 0],
  strongest: (e) => [ENEMIES[e.type].leak, e.maxHp],
  weakest: (e) => [-ENEMIES[e.type].leak, -e.hp],
  boss: (e, t, g) => [ENEMIES[e.type].boss ? 1 : 0, e.dist / routeOf(g, e).length],
  closest: (e, t) => [-dist2d(e, t), 0],
  highestHp: (e) => [e.hp, 0],
};

export function targetsInRange(g, tower, stats) {
  const score = SCORE[tower.priority];
  return g.enemies
    .filter((e) => targetable(g, stats, e) && dist2d(e, tower) <= stats.range + ENEMIES[e.type].size)
    .map((e) => [score(e, tower, g), e])
    .sort(([a], [b]) => b[0] - a[0] || b[1] - a[1])
    .map(([, e]) => e);
}
export const pickTarget = (g, tower, stats) => targetsInRange(g, tower, stats)[0] ?? null;

export function emit(g, event) {
  g.events.push(event);
  if (g.events.length > 400) g.events.splice(0, 200);
}

export function applyStatus(g, enemy, name, duration, value = 0) {
  const def = ENEMIES[enemy.type];
  if (def.immune?.includes(name)) return;
  if (name === 'mark') value ||= CONFIG.markBonus;
  if (name === 'slow' || name === 'burn' || name === 'shred' || name === 'mark' || name === 'soak') {
    if (name === 'slow') value *= 1 - (def.slowResist ?? 0);
    // o efeito mais forte prevalece; efeitos iguais só renovam a duração
    enemy.power[name] = enemy.status[name] > 0 ? Math.max(enemy.power[name], value) : value;
  }
  enemy.status[name] = Math.max(enemy.status[name] ?? 0, duration);
}

export function dealDamage(g, enemy, amount, { type, element, pen = 0, tower, stats, crit = false, raw = false } = {}) {
  if (enemy.dead) return;
  const def = ENEMIES[enemy.type];
  let dmg = amount;
  if (enemy.status.mark > 0) dmg *= (1 + enemy.power.mark) * (1 + (stats?.vsMarked ?? 0));
  if (enemy.status.soak > 0 && type === 'magic') dmg *= 1 + enemy.power.soak;
  if (enemy.status.freeze > 0) dmg *= 1 + (stats?.vsFrozen ?? 0);
  if (def.flying) dmg *= 1 + (stats?.vsAir ?? 0);
  if (def.boss || def.mini) dmg *= 1 + (stats?.bossDamage ?? 0);
  if (element && element === surge(g)) dmg *= 1 + ruleOf(g).bonus;
  if (element && element !== 'none') dmg *= (def.weak?.[element] ?? 1) * (1 + (stats?.elementDamage ?? 0));
  if (!raw && !stats?.eclipse) {
    const shred = enemy.status.shred > 0 ? enemy.power.shred : 0;
    const defense = type === 'physical' ? def.armor * (1 - shred) * (1 - pen) : def.mres;
    dmg *= 100 / (100 + defense);
  }
  if (enemy.shield > 0) {
    dmg *= def.shield.damageTaken;
    if (!raw) enemy.shield -= 1;
  }
  if (tower) tower.damageDone += Math.min(dmg, enemy.hp);
  enemy.hp -= dmg;
  if (enemy.hp <= 0) enemy.dead = true;
  if (!raw && tower) emit(g, { kind: 'hit', id: enemy.id, x: enemy.x, y: enemy.y, fromX: tower.x, fromY: tower.y, value: Math.round(dmg), crit, element, color: stats?.eclipse ? TOWERS.despertar.color : TOWERS[tower.char].color });
}

// Todo deslocamento forçado passa por aqui: chefes não se movem, elites resistem, e há um respiro entre um e outro.
export function shove(g, enemy, distance, floor = 0) {
  const def = ENEMIES[enemy.type];
  if (enemy.dead || def.boss || g.time < (enemy.shoveAt ?? 0)) return false;
  const to = Math.max(floor, enemy.dist - distance * (1 - (def.slowResist ?? 0)) * CONFIG.shoveFade ** (enemy.shoves ?? 0));
  if (to >= enemy.dist) return false;
  enemy.dist = to;
  enemy.shoves = (enemy.shoves ?? 0) + 1;
  enemy.shoveAt = g.time + CONFIG.shoveEvery;
  [enemy.x, enemy.y] = pointAt(routeOf(g, enemy), to);
  return true;
}

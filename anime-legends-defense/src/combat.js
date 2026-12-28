// Atributos, alvo, dano e status. Funções puras sobre o estado; sem DOM.
import { CONFIG, LIMITS, TOWERS, ENEMIES, STAGES } from './data.js';

function measure(points) {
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

function applyMods(stats, mods) {
  for (const [k, v] of Object.entries(mods.mul ?? {})) stats[k] *= v;
  Object.assign(stats, mods.set);
}

function ownStats(g, tower) {
  const def = TOWERS[tower.char];
  const s = { ...def.stats };
  s.damage *= 1 + CONFIG.starDamage * (g.stars[tower.char] ?? 0);
  if (tower.level >= 2) applyMods(s, def.upgrades[0]);
  if (tower.level >= 3) applyMods(s, def.branches[tower.branch]);
  if (tower.formUntil > g.time) {
    for (const [k, v] of Object.entries(def.ult.form)) s[k] *= v;
  }
  return s;
}

// Bônus de área mais forte entre os aliados que cobrem a torre; iguais não acumulam.
const AURAS = ['auraRate', 'auraDamage', 'auraRange', 'auraCharge', 'ward'];
const GIVES_AURA = new Set(Object.keys(TOWERS).filter((c) => [TOWERS[c].stats, ...Object.values(TOWERS[c].branches).map((b) => b.set ?? {})].some((s) => AURAS.some((k) => s[k]))));
export function auras(g, tower) {
  const best = Object.fromEntries(AURAS.map((k) => [k, 0]));
  for (const ally of g.towers) {
    if (ally === tower || ally.stun > 0 || !GIVES_AURA.has(ally.char)) continue;
    const a = ownStats(g, ally);
    if (dist2d(ally, tower) <= a.range) for (const k of AURAS) best[k] = Math.max(best[k], a[k] ?? 0);
  }
  return best;
}

export function computeStats(g, tower) {
  const s = ownStats(g, tower);
  if (tower.buffs && tower.buffs.until > g.time) {
    s.rate *= tower.buffs.rate;
    s.damage *= tower.buffs.damage;
  }
  const aura = auras(g, tower);
  s.rate *= 1 + aura.auraRate;
  s.damage *= 1 + aura.auraDamage;
  s.range *= 1 + aura.auraRange;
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
  if (name === 'slow' || name === 'burn' || name === 'shred') {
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
  if (enemy.status.mark > 0) dmg *= (1 + CONFIG.markBonus) * (1 + (stats?.vsMarked ?? 0));
  if (def.boss) dmg *= 1 + (stats?.bossDamage ?? 0);
  if (element && element !== 'none') dmg *= (def.weak?.[element] ?? 1) * (1 + (stats?.elementDamage ?? 0));
  if (!raw) {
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
  if (!raw && tower) emit(g, { kind: 'hit', id: enemy.id, x: enemy.x, y: enemy.y, fromX: tower.x, fromY: tower.y, value: Math.round(dmg), crit, element, color: TOWERS[tower.char].color });
}

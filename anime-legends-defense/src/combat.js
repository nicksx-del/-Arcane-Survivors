// Atributos, alvo, dano e status. Funções puras sobre o estado; sem DOM.
import { CONFIG, LIMITS, TOWERS, ENEMIES, MAP } from './data.js';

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
export const GROUND = measure(MAP.path);
export const AIR = measure(MAP.air);

export function pointAt(route, dist) {
  const s = route.seg.find((q) => dist <= q.start + q.len) ?? route.seg.at(-1);
  const k = Math.max(0, Math.min(1, (dist - s.start) / s.len));
  return [s.ax + (s.bx - s.ax) * k, s.ay + (s.by - s.ay) * k];
}

export const dist2d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const routeOf = (enemy) => (ENEMIES[enemy.type].flying ? AIR : GROUND);

function applyMods(stats, mods) {
  for (const [k, v] of Object.entries(mods.mul ?? {})) stats[k] *= v;
  Object.assign(stats, mods.set);
}

function ownStats(g, tower) {
  const def = TOWERS[tower.char];
  const s = { ...def.stats };
  if (tower.level >= 2) applyMods(s, def.upgrades[0]);
  if (tower.level >= 3) applyMods(s, def.branches[tower.branch]);
  if (tower.formUntil > g.time) {
    for (const [k, v] of Object.entries(def.ult.form)) s[k] *= v;
  }
  return s;
}

export function computeStats(g, tower) {
  const s = ownStats(g, tower);
  if (tower.buffs && tower.buffs.until > g.time) {
    s.rate *= tower.buffs.rate;
    s.damage *= tower.buffs.damage;
  }
  let aura = 0;
  for (const ally of g.towers) {
    if (ally === tower || ally.stun > 0 || !TOWERS[ally.char].stats.auraRate) continue;
    const a = ownStats(g, ally);
    if (dist2d(ally, tower) <= a.range) aura = Math.max(aura, a.auraRate);
  }
  s.rate *= 1 + aura;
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
  first: (e) => [e.dist / routeOf(e).length, 0],
  last: (e) => [-e.dist / routeOf(e).length, 0],
  strongest: (e) => [ENEMIES[e.type].leak, e.maxHp],
  weakest: (e) => [-ENEMIES[e.type].leak, -e.hp],
  boss: (e) => [ENEMIES[e.type].boss ? 1 : 0, e.dist / routeOf(e).length],
  closest: (e, t) => [-dist2d(e, t), 0],
  highestHp: (e) => [e.hp, 0],
};

export function targetsInRange(g, tower, stats) {
  const score = SCORE[tower.priority];
  return g.enemies
    .filter((e) => targetable(g, stats, e) && dist2d(e, tower) <= stats.range + ENEMIES[e.type].size)
    .map((e) => [score(e, tower), e])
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
  if (!raw) emit(g, { kind: 'hit', x: enemy.x, y: enemy.y, value: Math.round(dmg), crit });
}

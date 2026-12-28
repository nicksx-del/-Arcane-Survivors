// Núcleo determinístico: estado + comandos + step(dt). Sem DOM, para rodar igual no servidor (co-op).
import { CONFIG, TOWERS, ENEMIES, STAGES, MAP, UPGRADE_COST, PRIORITIES } from './data.js';
import {
  ROUTES, pointAt, dist2d, routeOf, computeStats, auras, targetable, targetsInRange,
  applyStatus, dealDamage, emit,
} from './combat.js';

export const stageOf = (g) => STAGES.find((s) => s.id === g.stage);

// squad: quem pode ser posicionado (null = todos). stars: estrelas de repetido por herói.
export function createGame({ seed = Date.now(), stage = STAGES[0].id, squad = null, stars = {} } = {}) {
  const { gold } = STAGES.find((s) => s.id === stage);
  return {
    stage, squad, stars,
    seed: seed >>> 0, time: 0, gold, core: CONFIG.core, wave: 0, waveTime: 0,
    phase: 'build', towers: [], enemies: [], projectiles: [], queue: [], events: [], nextId: 1, kills: 0,
  };
}

function random(g) {
  g.seed = (g.seed + 0x6d2b79f5) >>> 0;
  let t = g.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function segmentDistance(x, y, { ax, ay, bx, by }) {
  const dx = bx - ax;
  const dy = by - ay;
  const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - dx * k, y - ay - dy * k);
}

export function canPlace(g, x, y, ignoreId) {
  const r = CONFIG.towerRadius;
  if (!(x >= r && y >= r && x <= MAP.width - r && y <= MAP.height - r)) return false;
  if (ROUTES[g.stage].ground.seg.some((s) => segmentDistance(x, y, s) < CONFIG.pathHalfWidth + r)) return false;
  const [cx, cy] = stageOf(g).path.at(-1);
  if (Math.hypot(x - cx, y - cy) < 55) return false;
  return !g.towers.some((t) => t.id !== ignoreId && Math.hypot(x - t.x, y - t.y) < r * 2);
}

export function upgradeCost(tower) {
  const mult = UPGRADE_COST[tower.level - 1];
  return mult ? Math.round(TOWERS[tower.char].cost * mult) : null;
}
export const sellValue = (tower) => Math.floor(tower.invested * CONFIG.sellRefund);

export function spawnEnemy(g, type, { dist = 0, summoned = false } = {}) {
  const def = ENEMIES[type];
  const scale = def.noScale ? stageOf(g).bossHp : stageOf(g).hp * (1 + CONFIG.hpPerWave * Math.max(0, g.wave - 1));
  const hp = Math.round(def.hp * scale);
  const [x, y] = pointAt(routeOf(g, { type }), dist);
  const e = {
    id: g.nextId++, type, dist, x, y, hp, maxHp: hp, status: {}, power: {},
    dead: false, revealed: false, summoned, timer: 0, shield: 0,
  };
  if (def.boss) Object.assign(e, { bossPhase: 1, casting: 0 });
  g.enemies.push(e);
  return e;
}

const fail = (error) => ({ ok: false, error });
const OK = { ok: true };

const COMMANDS = {
  place(g, { char, x, y }) {
    if (!Object.hasOwn(TOWERS, char)) return fail('Personagem desconhecido.');
    if (g.squad && !g.squad.includes(char)) return fail('Fora do esquadrão.');
    if (g.towers.filter((t) => t.char === char).length >= CONFIG.maxCopies) return fail(`Limite de ${CONFIG.maxCopies} cópias.`);
    if (!canPlace(g, x, y)) return fail('Posição inválida.');
    const { cost } = TOWERS[char];
    if (g.gold < cost) return fail('Ouro insuficiente.');
    g.gold -= cost;
    g.towers.push({ id: g.nextId++, char, x, y, level: 1, branch: null, priority: 'first', cooldown: 0, charge: 0, stun: 0, formUntil: 0, shots: 0, damageDone: 0, invested: cost });
    return OK;
  },
  move(g, { id, x, y }) {
    const t = g.towers.find((q) => q.id === id);
    if (!t) return fail('Personagem não encontrado.');
    if (g.phase !== 'build') return fail('Só é possível reposicionar entre ondas.');
    if (!canPlace(g, x, y, id)) return fail('Posição inválida.');
    Object.assign(t, { x, y });
    return OK;
  },
  sell(g, { id }) {
    const t = g.towers.find((q) => q.id === id);
    if (!t) return fail('Personagem não encontrado.');
    g.gold += sellValue(t);
    g.towers.splice(g.towers.indexOf(t), 1);
    return OK;
  },
  upgrade(g, { id, branch }) {
    const t = g.towers.find((q) => q.id === id);
    if (!t) return fail('Personagem não encontrado.');
    const cost = upgradeCost(t);
    if (cost === null) return fail('Nível máximo.');
    if (t.level === 2 && branch !== 'a' && branch !== 'b') return fail('Escolha um caminho.');
    if (g.gold < cost) return fail('Ouro insuficiente.');
    g.gold -= cost;
    t.invested += cost;
    if (t.level === 2) t.branch = branch;
    t.level += 1;
    return OK;
  },
  priority(g, { id, value }) {
    const t = g.towers.find((q) => q.id === id);
    if (!t || !PRIORITIES.includes(value)) return fail('Prioridade inválida.');
    t.priority = value;
    return OK;
  },
  ult(g, { id }) {
    const t = g.towers.find((q) => q.id === id);
    if (!t) return fail('Personagem não encontrado.');
    if (g.phase !== 'wave') return fail('Só durante uma onda.');
    if (t.charge < 1) return fail('Suprema ainda carregando.');
    if (t.stun > 0) return fail('Personagem atordoado.');
    t.charge = 0;
    castUlt(g, t);
    return OK;
  },
  startWave(g) {
    if (g.phase !== 'build') return fail('Onda em andamento ou partida encerrada.');
    g.wave += 1;
    g.waveTime = 0;
    g.phase = 'wave';
    g.queue = stageOf(g).waves[g.wave - 1]
      .flatMap(({ enemy, count, gap, delay }) => Array.from({ length: count }, (_, i) => ({ enemy, at: delay + i * gap })))
      .sort((a, b) => a.at - b.at);
    return OK;
  },
};

export function command(g, cmd) {
  if (!cmd || !Object.hasOwn(COMMANDS, cmd.type)) return fail('Comando desconhecido.');
  if (g.phase === 'won' || g.phase === 'lost') return fail('A partida terminou.');
  return COMMANDS[cmd.type](g, cmd);
}

const healCore = (g, amount = 0) => { g.core = Math.min(CONFIG.core, g.core + amount); };

function stunTower(g, t, seconds) {
  if (!computeStats(g, t).ward && !auras(g, t).ward) t.stun = seconds;
}

function castUlt(g, t) {
  const def = TOWERS[t.char];
  const u = def.ult;
  const stats = computeStats(g, t);
  const power = (u.power ?? 0) * (stats.damage / def.stats.damage);
  const hit = (e, amount) => dealDamage(g, e, amount, { type: 'magic', element: stats.element, tower: t, stats });
  emit(g, { kind: 'ult', tower: t.id, char: t.char, x: t.x, y: t.y, name: u.name, radius: u.radius });
  const alive = g.enemies.filter((e) => !e.dead);
  if (u.kind === 'judgement') {
    for (const e of alive) {
      applyStatus(g, e, 'mark', u.duration);
      hit(e, power);
    }
  } else if (u.kind === 'form') {
    t.formUntil = g.time + u.duration;
  } else if (u.kind === 'collapse') {
    for (const e of alive) {
      hit(e, e.status.mark > 0 ? power : u.weak);
      delete e.status.mark;
    }
  } else if (u.kind === 'supernova') {
    for (const e of alive.filter((q) => dist2d(q, t) <= u.radius)) {
      hit(e, power);
      applyStatus(g, e, 'burn', 4, stats.burn * 3);
    }
  } else if (u.kind === 'blessing') {
    for (const ally of g.towers) {
      ally.stun = 0;
      ally.buffs = { ...u.buff, until: g.time + u.duration };
    }
    healCore(g, u.heal);
  } else if (u.kind === 'nova') {
    for (const e of alive.filter((q) => !u.radius || dist2d(q, t) <= u.radius)) {
      if (power) hit(e, power);
      for (const [name, [duration, value]] of Object.entries(u.status ?? {})) applyStatus(g, e, name, duration, value);
      if (u.push && !ENEMIES[e.type].boss) e.dist = Math.max(0, e.dist - u.push);
    }
  } else if (u.kind === 'blizzard') {
    for (const e of alive) {
      applyStatus(g, e, 'freeze', u.duration);
      if (e.casting > 0) {
        e.casting = 0;
        e.timer = 0;
        emit(g, { kind: 'text', x: e.x, y: e.y - 40, text: 'Interrompido!' });
      }
    }
  }
}

function onHit(g, tower, stats, target, amount, crit) {
  const wasMarked = target.status.mark > 0;
  const opts = { type: stats.damageType, element: stats.element, pen: stats.armorPen, tower, stats, crit };
  const near = (radius) => g.enemies.filter((e) => e !== target && !e.dead && dist2d(e, target) <= radius && (stats.air || !ENEMIES[e.type].flying));
  const afflict = (e) => {
    if (random(g) > stats.statusChance) return;
    if (stats.slow) applyStatus(g, e, 'slow', 1.5, stats.slow);
    if (stats.burn) applyStatus(g, e, 'burn', 3, stats.burn);
    if (stats.stunOnHit) applyStatus(g, e, 'stun', stats.stunOnHit);
    if (stats.silence) applyStatus(g, e, 'silence', stats.silence);
  };

  dealDamage(g, target, amount, opts);
  if (stats.shred) applyStatus(g, target, 'shred', stats.mark ?? 4, stats.shred);
  if (stats.mark) applyStatus(g, target, 'mark', stats.mark);
  if (stats.execute && wasMarked && !ENEMIES[target.type].boss && target.hp < target.maxHp * stats.execute) {
    target.hp = 0;
    target.dead = true;
  }
  if (stats.freezeEvery && tower.shots % stats.freezeEvery === 0) for (const e of [target, ...near(stats.splash ?? 0)]) applyStatus(g, e, 'freeze', 1.2);

  if (stats.splash) {
    emit(g, { kind: 'boom', x: target.x, y: target.y, radius: stats.splash, element: stats.element, color: TOWERS[tower.char].color });
    for (const e of near(stats.splash)) {
      dealDamage(g, e, amount, opts);
      afflict(e);
    }
    afflict(target);
  } else if (stats.spread) {
    if (wasMarked) {
      emit(g, { kind: 'boom', x: target.x, y: target.y, radius: stats.spread, element: stats.element, color: TOWERS[tower.char].color });
      for (const e of near(stats.spread)) {
        applyStatus(g, e, 'mark', 4);
        dealDamage(g, e, amount * stats.echo, opts);
        afflict(e);
      }
      afflict(target);
    }
  } else {
    afflict(target);
  }
}

function towerStep(g, t, dt) {
  if (g.phase === 'wave' && g.enemies.length) {
    const { cdr } = computeStats(g, t);
    t.charge = Math.min(1, t.charge + (dt * (1 + auras(g, t).auraCharge)) / (TOWERS[t.char].ult.cooldown * (1 - cdr)));
  }
  if (t.stun > 0) {
    t.stun -= dt;
    return;
  }
  t.cooldown -= dt;
  if (t.cooldown > 0) return;
  const stats = computeStats(g, t);
  const targets = targetsInRange(g, t, stats).slice(0, stats.targets ?? 1);
  if (!targets.length) return;
  t.cooldown = 1 / stats.rate;
  t.shots += 1;
  for (const e of targets) {
    const crit = random(g) < stats.critChance;
    const amount = stats.damage * (crit ? stats.critDamage : 1);
    emit(g, { kind: 'shot', char: t.char, x: t.x, y: t.y, tx: e.x, ty: e.y, crit });
    if (stats.projectileSpeed) {
      g.projectiles.push({ x: t.x, y: t.y, target: e.id, tower: t.id, stats, amount, crit, color: TOWERS[t.char].color });
    } else {
      onHit(g, t, stats, e, amount, crit);
    }
  }
}

function projectileStep(g, p, dt) {
  const e = g.enemies.find((q) => q.id === p.target && !q.dead);
  const t = g.towers.find((q) => q.id === p.tower);
  if (!e || !t) return false;
  const d = dist2d(p, e);
  const move = p.stats.projectileSpeed * dt;
  if (d <= move + 6) {
    onHit(g, t, p.stats, e, p.amount, p.crit);
    return false;
  }
  p.x += ((e.x - p.x) / d) * move;
  p.y += ((e.y - p.y) / d) * move;
  return true;
}

function bossStep(g, e, def, dt) {
  const ratio = e.hp / e.maxHp;
  const phase = ratio <= def.fury.at ? 3 : ratio <= def.shield.at ? 2 : 1;
  if (phase !== e.bossPhase) {
    Object.assign(e, { bossPhase: phase, timer: 0, casting: 0, shield: phase === 2 ? def.shield.hits : 0 });
    emit(g, { kind: 'text', x: e.x, y: e.y - 40, text: phase === 2 ? 'Escudo do Eclipse' : 'FÚRIA' });
  }
  if (phase === 1) {
    if (e.casting > 0) {
      e.casting -= dt;
      if (e.casting <= 0) {
        for (const t of g.towers) if (dist2d(t, e) <= def.roar.radius) stunTower(g, t, def.roar.stun);
        emit(g, { kind: 'roar', x: e.x, y: e.y, radius: def.roar.radius });
      }
    } else if ((e.timer += dt) >= def.roar.every) {
      e.timer = 0;
      e.casting = def.roar.cast;
    }
  } else if (phase === 2) {
    if ((e.timer += dt) >= def.shield.every) {
      e.timer = 0;
      e.shield = def.shield.hits;
    }
  } else {
    delete e.status.slow;
    if ((e.timer += dt) >= def.fury.every) {
      e.timer = 0;
      def.fury.summons.forEach((type, i) => {
        // alados nascem na rota aérea, na mesma fração do trajeto que o chefe
        const at = ENEMIES[type].flying ? (e.dist / ROUTES[g.stage].ground.length) * ROUTES[g.stage].air.length : e.dist;
        spawnEnemy(g, type, { dist: Math.max(0, at - i * 18), summoned: true });
      });
    }
  }
}

function enemyStep(g, e, dt) {
  const def = ENEMIES[e.type];
  if (def.boss) bossStep(g, e, def, dt);
  if (e.status.burn > 0) dealDamage(g, e, e.power.burn * dt, { element: 'fire', raw: true });
  else if (def.regen && !e.dead && !(e.status.silence > 0)) e.hp = Math.min(e.maxHp, e.hp + def.regen * dt);
  if (e.dead) return;

  const stopped = e.status.freeze > 0 || e.status.stun > 0 || e.casting > 0;
  if (def.summon && !stopped && !(e.status.silence > 0) && (e.timer += dt) >= def.summon.every) {
    e.timer = 0;
    spawnEnemy(g, def.summon.enemy, { dist: Math.max(0, e.dist - 20), summoned: true });
  }
  if (!stopped) {
    const slow = e.status.slow > 0 ? e.power.slow : 0;
    const fury = def.boss && e.bossPhase === 3 ? def.fury.speed : 1;
    e.dist += def.speed * fury * (1 - slow) * dt;
  }
  for (const k of Object.keys(e.status)) if ((e.status[k] -= dt) <= 0) delete e.status[k];
  [e.x, e.y] = pointAt(routeOf(g, e), e.dist);
}

function onDeath(g, e) {
  const def = ENEMIES[e.type];
  g.kills += 1;
  if (!e.summoned) g.gold += def.gold; // lacaios invocados não dão ouro (evita farm)
  emit(g, { kind: 'death', x: e.x, y: e.y, color: def.color, radius: def.size, type: e.type, boss: Boolean(def.boss) });
  if (def.explode) {
    emit(g, { kind: 'boom', x: e.x, y: e.y, radius: def.explode.radius, color: def.color });
    for (const t of g.towers) if (dist2d(t, e) <= def.explode.radius) stunTower(g, t, def.explode.stun);
  }
  if (def.split) {
    for (let i = 0; i < def.split.count; i++) {
      spawnEnemy(g, def.split.into, { dist: Math.max(0, e.dist - i * 16), summoned: e.summoned });
    }
  }
}

export function step(g, dt) {
  if (g.phase === 'won' || g.phase === 'lost') return;
  g.time += dt;

  if (g.phase === 'wave') {
    g.waveTime += dt;
    while (g.queue.length && g.queue[0].at <= g.waveTime) spawnEnemy(g, g.queue.shift().enemy);
  }

  const detectors = g.towers.filter((t) => TOWERS[t.char].stats.detectAura && !(t.stun > 0));
  const ranges = detectors.map((t) => computeStats(g, t).range);
  for (const e of g.enemies) e.revealed = detectors.some((t, i) => dist2d(t, e) <= ranges[i]);

  for (const e of [...g.enemies]) if (!e.dead) enemyStep(g, e, dt);
  for (const t of g.towers) towerStep(g, t, dt);
  g.projectiles = g.projectiles.filter((p) => projectileStep(g, p, dt));

  const alive = [];
  const dead = [];
  for (const e of g.enemies) {
    if (e.dead) dead.push(e);
    else if (e.dist >= routeOf(g, e).length) {
      g.core = Math.max(0, g.core - ENEMIES[e.type].leak);
      emit(g, { kind: 'leak', x: e.x, y: e.y, value: ENEMIES[e.type].leak });
    } else alive.push(e);
  }
  g.enemies = alive;
  dead.forEach((e) => onDeath(g, e));

  if (g.core <= 0) {
    g.phase = 'lost';
  } else if (g.phase === 'wave' && !g.queue.length && !g.enemies.length) {
    g.gold += CONFIG.waveBonus(g.wave);
    healCore(g, Math.max(0, ...g.towers.map((t) => computeStats(g, t).coreHeal ?? 0)));
    g.projectiles = [];
    for (const t of g.towers) t.stun = 0;
    g.phase = g.wave >= stageOf(g).waves.length ? 'won' : 'build';
  }
}

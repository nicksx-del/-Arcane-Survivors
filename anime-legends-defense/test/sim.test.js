import { test } from 'node:test';
import assert from 'node:assert/strict';
import './classic-map.js';
import { createGame, command, step, spawnEnemy, canPlace } from '../src/sim.js';
import { computeStats, pickTarget, dealDamage, targetable, applyStatus } from '../src/combat.js';
import { CONFIG, TOWERS, ENEMIES, STAGES, LIMITS, PRIORITIES } from '../src/data.js';

const SPOT = [120, 170];
const WAVES = STAGES[0].waves;

function game(gold = 99999) {
  const g = createGame({ seed: 1 });
  g.gold = gold;
  return g;
}
function place(g, char, [x, y] = SPOT) {
  const r = command(g, { type: 'place', char, x, y });
  assert.equal(r.ok, true, r.error);
  return g.towers.at(-1);
}
function run(g, seconds) {
  for (let i = 0; i < seconds * 60; i++) step(g, 1 / 60);
}
// Onda artificial: deixa a simulação rodando sem a fila real de inimigos.
function fighting(g) {
  g.phase = 'wave';
  g.wave = 1;
}

test('conteúdo: 10 categorias de inimigo no Reino Verde, chefe na última onda de toda fase', () => {
  const categories = new Set(Object.values(ENEMIES).map((e) => e.category).filter((c) => !['boss', 'child', 'mini'].includes(c)));
  assert.equal(categories.size, 10);
  for (const s of STAGES) assert.ok(s.waves.at(-1).some((grp) => ENEMIES[grp.enemy].boss), s.id);
  const used = new Set(STAGES.flatMap((s) => s.waves.flat()).map((grp) => grp.enemy));
  for (const [id, e] of Object.entries(ENEMIES)) if (e.category !== 'child') assert.ok(used.has(id), `${id} nunca aparece`);
});

test('posicionamento: rejeita caminho, sobreposição, fora do mapa, falta de ouro e 3ª cópia', () => {
  const g = game();
  assert.equal(canPlace(g, 100, 100), false);
  assert.equal(canPlace(g, 5, 5), false);
  place(g, 'lilith');
  assert.equal(command(g, { type: 'place', char: 'kaito', x: 130, y: 175 }).ok, false);
  place(g, 'lilith', [120, 250]);
  assert.equal(command(g, { type: 'place', char: 'lilith', x: 350, y: 250 }).ok, false);
  const poor = game(10);
  assert.equal(command(poor, { type: 'place', char: 'lilith', x: 120, y: 170 }).ok, false);
  assert.equal(poor.towers.length, 0);
});

test('comando inválido não derruba a simulação', () => {
  const g = game();
  for (const cmd of [null, {}, { type: 'x' }, { type: 'place', char: 'nope', x: 1, y: 1 }, { type: 'place', char: 'lilith', x: NaN, y: 1 }, { type: 'place', char: '__proto__', x: 120, y: 170 }, { type: 'sell', id: 999 }]) {
    assert.equal(command(g, cmd).ok, false);
  }
  assert.equal(g.towers.length, 0);
});

test('venda devolve parte do investido; reposicionar só entre ondas', () => {
  const g = game(1000);
  const t = place(g, 'lilith');
  assert.equal(command(g, { type: 'move', id: t.id, x: 120, y: 250 }).ok, true);
  assert.equal(t.y, 250);
  fighting(g);
  assert.equal(command(g, { type: 'move', id: t.id, x: 120, y: 170 }).ok, false);
  command(g, { type: 'sell', id: t.id });
  assert.equal(g.gold, 1000 - TOWERS.lilith.cost + Math.floor(TOWERS.lilith.cost * CONFIG.sellRefund));
  assert.equal(g.towers.length, 0);
});

test('melhoria aumenta o atributo prometido', () => {
  const g = game();
  const t = place(g, 'kaito');
  const base = computeStats(g, t).damage;
  assert.equal(command(g, { type: 'upgrade', id: t.id, path: 0 }).ok, true);
  assert.ok(Math.abs(computeStats(g, t).damage - base * 1.3) < 1e-9);
});

test('atributos respeitam os limites', () => {
  const g = game();
  const t = place(g, 'lilith');
  t.buffs = { rate: 100, damage: 1, until: Infinity };
  assert.equal(computeStats(g, t).rate, LIMITS.rate);
});

test('prioridades de alvo', () => {
  const g = game();
  const t = place(g, 'lilith');
  fighting(g);
  const tank = spawnEnemy(g, 'couracado', { dist: 100 });
  const runner = spawnEnemy(g, 'corredor', { dist: 260 });
  const near = spawnEnemy(g, 'rastejante', { dist: 150 });
  const elite = spawnEnemy(g, 'elite', { dist: 60 });
  elite.hp = 50;
  const want = { first: runner, last: elite, strongest: elite, weakest: runner, closest: near, highestHp: tank };
  for (const [priority, enemy] of Object.entries(want)) {
    t.priority = priority;
    assert.equal(pickTarget(g, t, computeStats(g, t))?.type, enemy.type, priority);
  }
  const boss = spawnEnemy(g, 'devorador', { dist: 80 });
  t.priority = 'boss';
  assert.equal(pickTarget(g, t, computeStats(g, t)), boss);
  assert.deepEqual(PRIORITIES, ['first', 'last', 'strongest', 'weakest', 'boss', 'closest', 'highestHp']);
});

test('voadores só são alvo de quem alcança o ar; invisíveis exigem detecção ou marca', () => {
  const g = game();
  const kaito = place(g, 'kaito');
  const lilith = place(g, 'lilith', [120, 250]);
  const flyer = spawnEnemy(g, 'alado', { dist: 100 });
  const ghost = spawnEnemy(g, 'espectro', { dist: 100 });
  assert.equal(targetable(g, computeStats(g, kaito), flyer), false);
  assert.equal(targetable(g, computeStats(g, lilith), flyer), true);
  assert.equal(targetable(g, computeStats(g, lilith), ghost), false);
  applyStatus(g, ghost, 'mark', 2);
  assert.equal(targetable(g, computeStats(g, lilith), ghost), true);
  delete ghost.status.mark;
  place(g, 'mizuki', [120, 30]);
  step(g, 1 / 60);
  assert.equal(targetable(g, computeStats(g, lilith), ghost), true);
});

test('armadura reduz dano físico, penetração compensa, magia ignora armadura', () => {
  const g = game();
  const hit = (type, pen) => {
    const e = spawnEnemy(g, 'couracado', { dist: 10 });
    dealDamage(g, e, 100, { type, element: 'none', pen });
    return e.maxHp - e.hp;
  };
  const physical = hit('physical', 0);
  assert.ok(physical < 50);
  assert.ok(hit('physical', 0.5) > physical);
  assert.equal(hit('magic', 0), 100);
});

test('sinergia: Kaito bate mais forte em inimigo marcado e Haru propaga a marca', () => {
  const g = game();
  fighting(g);
  const kaito = place(g, 'kaito');
  const plain = spawnEnemy(g, 'elite', { dist: 100 });
  const marked = spawnEnemy(g, 'elite', { dist: 100 });
  applyStatus(g, marked, 'mark', 5);
  const s = computeStats(g, kaito);
  dealDamage(g, plain, 50, { type: 'magic', element: 'none', tower: kaito, stats: s });
  dealDamage(g, marked, 50, { type: 'magic', element: 'none', tower: kaito, stats: s });
  assert.ok(marked.maxHp - marked.hp > (plain.maxHp - plain.hp) * 1.4);

  const h = game();
  fighting(h);
  place(h, 'haru');
  const a = spawnEnemy(h, 'elite', { dist: 150 });
  const b = spawnEnemy(h, 'elite', { dist: 130 });
  applyStatus(h, a, 'mark', 10);
  run(h, 1.5);
  assert.ok(b.status.mark > 0);
});

test('elite é imune a atordoamento e congelamento', () => {
  const g = game();
  const e = spawnEnemy(g, 'elite', { dist: 10 });
  applyStatus(g, e, 'freeze', 3);
  applyStatus(g, e, 'stun', 3);
  assert.equal(e.status.freeze, undefined);
  assert.equal(e.status.stun, undefined);
});

test('cisão divide, volátil atordoa torres próximas, invocador cria lacaios', () => {
  const g = game();
  fighting(g);
  const t = place(g, 'lilith');
  const split = spawnEnemy(g, 'cisao', { dist: 700 });
  dealDamage(g, split, 1e6, { type: 'magic', element: 'none' });
  step(g, 1 / 60);
  assert.equal(g.enemies.filter((e) => e.type === 'fragmento').length, ENEMIES.cisao.split.count);

  const bomb = spawnEnemy(g, 'volatil', { dist: 150 });
  dealDamage(g, bomb, 1e6, { type: 'magic', element: 'none' });
  step(g, 1 / 60);
  assert.ok(t.stun > 0);

  const h = game();
  fighting(h);
  spawnEnemy(h, 'invocador', { dist: 100 });
  run(h, ENEMIES.invocador.summon.every + 0.5);
  assert.ok(h.enemies.length > 1);
});

test('regenerador se cura, mas queimadura bloqueia a cura', () => {
  const g = game();
  fighting(g);
  const a = spawnEnemy(g, 'regenerador', { dist: 10 });
  const b = spawnEnemy(g, 'regenerador', { dist: 10 });
  a.hp = b.hp = 50;
  applyStatus(g, b, 'burn', 5, 0);
  run(g, 1);
  assert.ok(a.hp > 60);
  assert.equal(b.hp, 50);
});

test('suprema: precisa estar carregada e gasta a carga', () => {
  const g = game();
  fighting(g);
  const t = place(g, 'sora');
  const e = spawnEnemy(g, 'rastejante', { dist: 100 });
  t.charge = 0.2;
  assert.equal(command(g, { type: 'ult', id: t.id }).ok, false);
  t.charge = 1;
  assert.equal(command(g, { type: 'ult', id: t.id }).ok, true);
  assert.equal(t.charge, 0);
  assert.ok(e.status.freeze > 0);
});

test('todas as supremas executam sem erro e a transformação é temporária', () => {
  for (const char of Object.keys(TOWERS)) {
    const g = game();
    fighting(g);
    const t = place(g, char);
    spawnEnemy(g, 'elite', { dist: 100 });
    t.charge = 1;
    assert.equal(command(g, { type: 'ult', id: t.id }).ok, true, char);
  }
  const g = game();
  fighting(g);
  const t = place(g, 'kaito');
  const base = computeStats(g, t).damage;
  t.charge = 1;
  command(g, { type: 'ult', id: t.id });
  assert.ok(computeStats(g, t).damage > base);
  g.time += 30;
  assert.equal(computeStats(g, t).damage, base);
});

test('chefe: muda de fase, escudo absorve golpes e o grito atordoa', () => {
  const g = game();
  fighting(g);
  const t = place(g, 'lilith');
  const boss = spawnEnemy(g, 'devorador', { dist: 150 });
  run(g, 12);
  assert.ok(t.stun > 0 || g.events.some((e) => e.kind === 'roar'));
  boss.hp = boss.maxHp * 0.5;
  step(g, 1 / 60);
  assert.equal(boss.bossPhase, 2);
  assert.ok(boss.shield > 0);
  const before = boss.hp;
  const shield = boss.shield;
  dealDamage(g, boss, 100, { type: 'magic', element: 'none' });
  assert.equal(boss.shield, shield - 1);
  assert.ok(before - boss.hp <= 10);
  boss.hp = boss.maxHp * 0.2;
  step(g, 1 / 60);
  assert.equal(boss.bossPhase, 3);
});

test('derrota quando o núcleo zera', () => {
  const g = createGame({ seed: 1 });
  command(g, { type: 'startWave' });
  g.core = 1;
  run(g, 60);
  assert.equal(g.phase, 'lost');
  assert.equal(command(g, { type: 'startWave' }).ok, false);
});

test('limpar a última onda dá vitória; ondas intermediárias voltam à preparação com bônus', () => {
  const g = createGame({ seed: 1 });
  command(g, { type: 'startWave' });
  assert.equal(command(g, { type: 'startWave' }).ok, false);
  g.queue = [];
  const gold = g.gold;
  step(g, 1 / 60);
  assert.equal(g.phase, 'build');
  assert.ok(g.gold > gold);

  g.wave = WAVES.length - 1;
  command(g, { type: 'startWave' });
  g.queue = [];
  step(g, 1 / 60);
  assert.equal(g.phase, 'won');
});

test('mesma seed e mesmos comandos produzem o mesmo resultado (base do co-op)', () => {
  const play = () => {
    const g = createGame({ seed: 42 });
    place(g, 'lilith');
    place(g, 'kaito', [350, 340]);
    command(g, { type: 'startWave' });
    run(g, 30);
    return JSON.stringify([g.gold, g.core, g.enemies, g.towers]);
  };
  assert.equal(play(), play());
});

test('aura de suporte acelera aliados próximos e não acumula', () => {
  const g = game();
  const lilith = place(g, 'lilith');
  const base = computeStats(g, lilith).rate;
  place(g, 'mizuki', [120, 250]);
  const one = computeStats(g, lilith).rate;
  place(g, 'mizuki', [120, 30]);
  assert.ok(one > base);
  assert.equal(computeStats(g, lilith).rate, one);
});

test('redução de recarga vinda de melhoria acelera a suprema', () => {
  const charge = () => {
    const g = game();
    fighting(g);
    const t = place(g, 'lilith', [900, 40]);
    command(g, { type: 'upgrade', id: t.id, path: 0 });
    spawnEnemy(g, 'elite', { dist: 0 });
    run(g, 3);
    return t.charge;
  };
  const before = charge();
  const set = (TOWERS.lilith.paths[0][0].set = {});
  set.cdr = 0.4;
  try {
    assert.ok(charge() > before * 1.5);
  } finally {
    delete TOWERS.lilith.paths[0][0].set;
  }
});

test('suprema de Mizuki fortalece todos os aliados por tempo limitado e remove atordoamento', () => {
  const g = game();
  fighting(g);
  const kaito = place(g, 'kaito', [600, 300]);
  const t = place(g, 'mizuki');
  const base = computeStats(g, kaito);
  kaito.stun = 5;
  t.charge = 1;
  assert.equal(command(g, { type: 'ult', id: t.id }).ok, true);
  assert.equal(kaito.stun, 0);
  const buffed = computeStats(g, kaito);
  assert.ok(buffed.damage > base.damage && buffed.rate > base.rate);
  g.time += TOWERS.mizuki.ult.duration + 1;
  assert.equal(computeStats(g, kaito).damage, base.damage);
});

test('fases: rota cabe no mapa, sobra espaço para posicionar e toda torre de recompensa existe', () => {
  for (const s of STAGES) {
    const g = createGame({ seed: 1, stage: s.id });
    let free = 0;
    for (let x = 30; x < 940; x += 20) for (let y = 30; y < 520; y += 20) free += canPlace(g, x, y);
    assert.ok(free > 150, `${s.id}: ${free}`);
    assert.ok(Object.hasOwn(TOWERS, s.reward));
    for (const [x, y] of s.path.slice(1)) assert.ok(x > 20 && x < 940 && y > 20 && y < 520, s.id);
    command(g, { type: 'startWave' });
    run(g, 5);
    assert.ok(g.enemies.length, s.id);
  }
});

test('só o esquadrão escolhido entra em campo, e estrelas aumentam o dano', () => {
  const g = createGame({ seed: 1, squad: ['kaito'], stars: { kaito: 2 } });
  assert.equal(command(g, { type: 'place', char: 'lilith', x: 120, y: 170 }).ok, false);
  const t = place(g, 'kaito');
  assert.ok(Math.abs(computeStats(g, t).damage - TOWERS.kaito.stats.damage * 1.1) < 1e-9);
});

test('auras de dano, alcance e carga de suprema', () => {
  const g = game();
  const t = place(g, 'kaito');
  place(g, 'miyu', [120, 230]);
  place(g, 'shirogane', [60, 170]);
  const s = computeStats(g, t);
  assert.ok(Math.abs(s.damage - 45 * 1.2) < 1e-9);
  assert.ok(Math.abs(s.range - 135 * 1.15) < 1e-9);
  const charge = (withDaichi) => {
    const q = game();
    const k = place(q, 'kaito');
    if (withDaichi) place(q, 'daichi', [120, 230]);
    fighting(q);
    spawnEnemy(q, 'elite', { dist: 1200 });
    run(q, 2);
    return k.charge;
  };
  assert.ok(Math.abs(charge(true) / charge(false) - 1.25) < 0.01);
});

test('Torre Sagrada impede atordoamento e cura o núcleo no fim da onda', () => {
  const g = game();
  const t = place(g, 'kaito');
  place(g, 'sagrada', [120, 230]);
  fighting(g);
  g.core = 10;
  const e = spawnEnemy(g, 'volatil', { dist: 150 });
  e.hp = 0;
  e.dead = true;
  step(g, 1 / 60);
  assert.equal(t.stun, 0);
  assert.equal(g.core, 11);
});

test('silêncio bloqueia cura e invocação; empurrão recua inimigos, menos chefes', () => {
  const g = game();
  const t = place(g, 'vazio');
  fighting(g);
  const regen = spawnEnemy(g, 'regenerador', { dist: 900 });
  const summoner = spawnEnemy(g, 'invocador', { dist: 900 });
  const boss = spawnEnemy(g, 'devorador', { dist: 900 });
  t.charge = 1;
  command(g, { type: 'ult', id: t.id });
  assert.equal(regen.dist, 740);
  assert.equal(boss.dist, 900);
  assert.ok(!boss.status.silence);
  const hp = regen.hp;
  const n = g.enemies.length;
  run(g, 4);
  assert.ok(regen.hp <= hp);
  assert.equal(g.enemies.length, n);
  assert.ok(summoner.status.silence > 0);
});

test('dinheiro infinito compra e melhora sem gastar ouro', () => {
  const g = createGame({ seed: 1, squad: ['kaito'] });
  g.gold = 0;
  assert.equal(command(g, { type: 'place', char: 'kaito', x: 120, y: 170 }).ok, false);
  g.infinite = true;
  assert.ok(command(g, { type: 'place', char: 'kaito', x: 120, y: 170 }).ok);
  assert.ok(command(g, { type: 'upgrade', id: g.towers[0].id, path: 0 }).ok);
  assert.equal(g.gold, 0);
});

test('3 estrelas: a suprema carrega 25% mais rápido', () => {
  const charge = (stars) => {
    const g = createGame({ seed: 1, squad: ['kaito'], stars: { kaito: stars } });
    command(g, { type: 'place', char: 'kaito', x: 120, y: 170 });
    g.phase = 'wave';
    g.queue = [{ enemy: 'rastejante', at: 999 }];
    spawnEnemy(g, 'rastejante', { dist: 10 });
    step(g, 1);
    return g.towers[0].charge;
  };
  assert.ok(Math.abs(charge(3) / charge(2) - 1.25) < 1e-9);
});

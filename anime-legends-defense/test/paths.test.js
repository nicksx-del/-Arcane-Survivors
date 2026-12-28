import { existsSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './classic-map.js';
import { createGame, command, step, spawnEnemy, upgradeCost, upgradeBlock } from '../src/sim.js';
import { computeStats, dealDamage, applyStatus } from '../src/combat.js';
import { TOWERS, PATHS, CONFIG, ENEMIES } from '../src/data.js';
import { mods, TEXT } from '../src/text.js';
import { ICONS, ROLES } from '../src/icons.js';

function field(char, at = [120, 170]) {
  const g = createGame({ seed: 1 });
  g.gold = 1e6;
  g.phase = 'wave';
  g.wave = 1;
  g.queue = [{ enemy: 'rastejante', at: 1e9 }];
  assert.ok(command(g, { type: 'place', char, x: at[0], y: at[1] }).ok);
  return [g, g.towers[0]];
}
const buy = (g, t, path, n = 1) => { for (let i = 0; i < n; i++) assert.ok(command(g, { type: 'upgrade', id: t.id, path }).ok, `${t.char} ${path} ${i}`); };
const run = (g, s) => { for (let i = 0; i < s * 60; i++) step(g, 1 / 60); };
const until = (g, done, s = 4) => { for (let i = 0; i < s * 60 && !done(); i++) step(g, 1 / 60); return done(); };

test('cada herói tem especialidade e ícone próprios, e três caminhos de 4 níveis descritos', () => {
  const list = Object.entries(TOWERS);
  assert.equal(new Set(list.map(([, d]) => d.job[0])).size, list.length);
  assert.equal(new Set(list.map(([, d]) => d.job[2])).size, list.length);
  for (const [char, d] of list) {
    assert.ok(ROLES[d.role], char);
    assert.ok(ICONS[d.job[2]], `${char}: sem ícone ${d.job[2]}`);
    assert.equal(d.paths.length, 3, char);
    const names = d.paths.flat().map((q) => q.name);
    assert.equal(new Set(names).size, 12, `${char}: nomes repetidos`);
    for (const p of d.paths) assert.equal(p.length, PATHS.max, char);
    for (const q of d.paths.flat()) {
      for (const k of Object.keys(q.set ?? {})) assert.ok(TEXT[k], `${char}/${q.name}: sem texto para ${k}`);
      assert.ok(mods(q).length > 5 && !/NaN|undefined/.test(mods(q)), `${char}/${q.name}: ${mods(q)}`);
    }
  }
});

test('toda melhoria muda os atributos para melhor, em qualquer combinação permitida', () => {
  for (const char of Object.keys(TOWERS)) {
    for (const [main, side] of [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]]) {
      const [g, t] = field(char);
      for (const path of [side, side, main, main, main, main]) {
        const before = computeStats(g, t);
        buy(g, t, path);
        const after = computeStats(g, t);
        let better = 0;
        for (const k of Object.keys(after)) {
          if (typeof after[k] !== 'number') { better += after[k] !== before[k]; continue; }
          const delta = (after[k] - (before[k] ?? (k === 'freezeEvery' ? 99 : 0))) * (k === 'freezeEvery' ? -1 : 1);
          assert.ok(Number.isFinite(after[k]) && delta >= 0, `${char} ${t.paths}: ${k} ${before[k]} → ${after[k]}`);
          better += delta > 0;
        }
        assert.ok(better, `${char} ${t.paths}: melhoria sem efeito`);
      }
    }
  }
});

test('regra dos caminhos: um até 4, outro até 2, o terceiro fechado', () => {
  const [g, t] = field('kaito');
  buy(g, t, 0, 2);
  buy(g, t, 1, 2);
  assert.ok(upgradeBlock(t, 2));
  assert.equal(command(g, { type: 'upgrade', id: t.id, path: 2 }).ok, false);
  buy(g, t, 1, 2);
  assert.ok(upgradeBlock(t, 0));
  assert.equal(command(g, { type: 'upgrade', id: t.id, path: 0 }).ok, false);
  assert.equal(command(g, { type: 'upgrade', id: t.id, path: 1 }).ok, false);
  assert.deepEqual(t.paths, [2, 4, 0]);
  assert.equal(t.invested, 350 + 140 + 245 + 140 + 245 + 490 + 980);
  for (const path of [undefined, null, 3, -1, '0', 'length', 0.5]) assert.equal(command(g, { type: 'upgrade', id: t.id, path }).ok, false, String(path));
});

test('melhoria custa mais a cada nível e sem ouro é recusada', () => {
  const [g, t] = field('kaito');
  assert.equal(upgradeCost(t, 0), 140);
  g.gold = 100;
  assert.equal(command(g, { type: 'upgrade', id: t.id, path: 0 }).ok, false);
  g.gold = 1000;
  buy(g, t, 0);
  assert.equal(g.gold, 860);
  assert.equal(upgradeCost(t, 0), 245);
});

test('Rin elimina feridos, mas não chefes', () => {
  const [g] = field('rin');
  const weak = spawnEnemy(g, 'elite', { dist: 150 });
  weak.hp = weak.maxHp * 0.1;
  assert.ok(until(g, () => weak.dead));
  const boss = spawnEnemy(g, 'devorador', { dist: 150 });
  boss.hp = boss.maxHp * 0.1;
  run(g, 1);
  assert.ok(!boss.dead);
});

test('Yuna perfura todos na linha', () => {
  const [g] = field('yuna', [60, 150]);
  const line = [130, 170, 210].map((dist) => spawnEnemy(g, 'elite', { dist }));
  for (const e of line) { e.y = 100; }
  assert.ok(until(g, () => line.filter((e) => e.hp < e.maxHp).length >= 2, 1));
});

test('Kaizen tira parte da vida máxima, bem menos em chefes', () => {
  const [g, t] = field('kaizen');
  const e = spawnEnemy(g, 'elite', { dist: 150 });
  e.maxHp = e.hp = 100000;
  assert.ok(until(g, () => e.hp < e.maxHp));
  const s = computeStats(g, t);
  assert.ok(e.maxHp - e.hp > 100000 * s.crush * 0.5);
  assert.ok(CONFIG.crushBoss <= 0.2);
});

test('Haru Celestial bate mais forte em voadores', () => {
  const [g, t] = field('celeste');
  const s = computeStats(g, t);
  const opts = { type: 'magic', element: 'none', stats: s };
  const [fly, walk] = [spawnEnemy(g, 'alado'), spawnEnemy(g, 'rastejante')];
  dealDamage(g, fly, 10, opts);
  dealDamage(g, walk, 10, opts);
  assert.ok(Math.abs((fly.maxHp - fly.hp) / (walk.maxHp - walk.hp) - 1.8) < 1e-9);
});

test('O Despertar embala no mesmo alvo e recomeça ao trocar', () => {
  const [g, t] = field('despertar');
  const a = spawnEnemy(g, 'elite', { dist: 150 });
  a.maxHp = a.hp = 1e7;
  run(g, 5);
  assert.ok(t.focus.n >= 4);
  a.dead = true;
  const b = spawnEnemy(g, 'elite', { dist: 150 });
  assert.ok(until(g, () => b.hp < b.maxHp));
  assert.equal(t.focus.n, 0);
});

test('Torre de Chamas deixa lava que fere quem passa e some depois', () => {
  const [g] = field('chamas');
  const e = spawnEnemy(g, 'couracado', { dist: 150 });
  assert.ok(until(g, () => g.zones.length));
  const fresh = spawnEnemy(g, 'couracado', { dist: e.dist });
  g.towers = [];
  step(g, 1 / 60);
  assert.ok(fresh.hp < fresh.maxHp);
  g.enemies = [];
  run(g, 5);
  assert.equal(g.zones.length, 0);
});

test('Lilith aprofunda a marca; Marina encharca só para dano mágico', () => {
  const [g, t] = field('lilith');
  buy(g, t, 1);
  const e = spawnEnemy(g, 'elite', { dist: 150 });
  assert.ok(until(g, () => e.status.mark));
  assert.equal(e.power.mark, 0.2);
  const take = (type, soak) => { const q = spawnEnemy(g, 'rastejante'); if (soak) applyStatus(g, q, 'soak', 3, 0.5); dealDamage(g, q, 10, { type, element: 'none' }); return q.maxHp - q.hp; };
  assert.equal(take('magic', true), 15);
  assert.equal(take('physical', true), 10);
});

test('Ren empurra, Dimensão teleporta e nada disso prende o inimigo para sempre nem move chefes', () => {
  const [g] = field('ren');
  const e = spawnEnemy(g, 'rastejante', { dist: 150 });
  e.maxHp = e.hp = 1e6;
  let back = 0;
  let last = e.dist;
  for (let i = 0; i < 240; i++) { step(g, 1 / 60); if (e.dist < last) back++; last = e.dist; }
  assert.ok(back >= 1 && back <= Math.ceil(4 / CONFIG.shoveEvery) + 1, `${back}`);
  assert.ok(e.dist > 150);

  const [h, t] = field('dimensao');
  buy(h, t, 1, 4);
  const boss = spawnEnemy(h, 'devorador', { dist: 150 });
  run(h, 4);
  assert.ok(boss.dist > 150);
  h.enemies = [];
  const foe = spawnEnemy(h, 'elite', { dist: 260 });
  foe.maxHp = foe.hp = 1e6;
  assert.ok(until(h, () => foe.dist < 200, 8));
});

test('O Vazio junta o grupo no mais atrasado', () => {
  const [g] = field('vazio');
  const list = [180, 160, 140].map((dist) => spawnEnemy(g, 'couracado', { dist }));
  for (const e of list) e.maxHp = e.hp = 1e6;
  assert.ok(until(g, () => list[0].dist - list[2].dist < 5));
});

test('Torre de Gelo pulsa em todos ao redor de uma vez', () => {
  const [g, t] = field('gelo');
  const list = [110, 130, 150].map((dist) => spawnEnemy(g, 'couracado', { dist }));
  step(g, 1 / 60);
  assert.equal(t.shots, 1);
  assert.ok(list.every((e) => e.status.slow > 0 && e.hp < e.maxHp));
});

test('Meiko congela a cada N golpes e estilhaça congelados', () => {
  const [g, t] = field('meiko');
  const e = spawnEnemy(g, 'couracado', { dist: 120 });
  e.maxHp = e.hp = 1e6;
  assert.ok(until(g, () => e.status.freeze > 0, 6));
  buy(g, t, 0, 3);
  const stats = computeStats(g, t);
  const before = e.hp;
  dealDamage(g, e, 10, { type: 'magic', element: 'none', stats });
  assert.ok(Math.abs(before - e.hp - 16) < 1e-6);
});

test('Torre do Caos solta clones que correm contra os inimigos e se gastam', () => {
  const [g] = field('caos');
  const e = spawnEnemy(g, 'couracado', { dist: 100 });
  assert.ok(until(g, () => g.clones.length));
  assert.ok(until(g, () => e.hp < e.maxHp, 6));
  g.towers = [];
  run(g, 20);
  assert.equal(g.clones.length, 0);
});

test('Shirogane rende ouro no fim da onda', () => {
  const end = (char) => {
    const [g] = field(char);
    g.gold = 0;
    g.queue = [];
    step(g, 1 / 60);
    return g.gold;
  };
  assert.equal(end('shirogane') - end('kaito'), TOWERS.shirogane.stats.income);
});

test('visão e auras compradas em melhoria passam a valer', () => {
  const [g, t] = field('sora');
  const ghost = spawnEnemy(g, 'espectro', { dist: 150 });
  step(g, 1 / 60);
  assert.equal(ghost.revealed, false);
  buy(g, t, 2, 2);
  step(g, 1 / 60);
  assert.equal(ghost.revealed, true);

  const [h, k] = field('kaito');
  buy(h, k, 2, 4);
  command(h, { type: 'place', char: 'lilith', x: 120, y: 250 });
  assert.ok(Math.abs(computeStats(h, h.towers[1]).damage - TOWERS.lilith.stats.damage * 1.2) < 1e-9);
});

test('todos os heróis no máximo, em todos os caminhos, rodam sem erro nem número inválido', () => {
  for (const char of Object.keys(TOWERS)) {
    for (const main of [0, 1, 2]) {
      const [g, t] = field(char);
      buy(g, t, main, 4);
      for (const type of Object.keys(ENEMIES)) spawnEnemy(g, type, { dist: 120 });
      run(g, 6);
      for (const e of g.enemies) assert.ok(Number.isFinite(e.hp) && Number.isFinite(e.dist), `${char} ${main} ${e.type}`);
      assert.ok(Number.isFinite(t.damageDone));
    }
  }
});

test('controle no máximo não trava a partida: sozinho, sem dano que baste, o inimigo ainda chega ou morre', () => {
  for (const char of ['ren', 'dimensao', 'vazio', 'marina', 'meiko', 'kurohime', 'sora', 'gelo', 'sombras']) {
    const [g, t] = field(char);
    buy(g, t, 1, 4);
    const e = spawnEnemy(g, 'regenerador', { dist: 0 });
    assert.ok(until(g, () => !g.enemies.includes(e) || e.dist > 400, 120), char);
  }
});

test('cada personagem combina 2 ou mais mecânicas, sem repetir a combinação de outro', () => {
  const plain = ['damageType', 'element', 'damage', 'rate', 'range', 'projectileSpeed', 'critDamage', 'air', 'cdr', 'statusChance', 'elementDamage', 'freezeTime', 'poolRadius', 'warpDistance'];
  const kits = Object.entries(TOWERS).map(([char, d]) => {
    const kit = Object.keys(d.stats).filter((k) => !plain.includes(k) && d.stats[k] && !(k === 'critChance' && d.stats[k] < 0.15));
    assert.ok(kit.length >= 2 || d.stats.pool, `${char}: ${kit}`);
    return kit.sort().join();
  });
  assert.equal(new Set(kits).size, kits.length);
});

const ult = (g, t) => { t.charge = 1; assert.ok(command(g, { type: 'ult', id: t.id }).ok); };

test('O Despertar: ataques de aliados próximos viram sombrios e ignoram defesas, por tempo limitado', () => {
  const [g, t] = field('despertar');
  for (const [char, x, y] of [['ren', 120, 250], ['ren', 820, 250]]) assert.ok(command(g, { type: 'place', char, x, y }).ok);
  const [, near, far] = g.towers;
  ult(g, t);
  const s = computeStats(g, near);
  assert.equal(s.element, 'shadow');
  assert.equal(computeStats(g, far).element, 'wind');
  const e = spawnEnemy(g, 'couracado');
  dealDamage(g, e, 10, { type: 'physical', element: s.element, stats: s });
  assert.equal(e.maxHp - e.hp, 10);
  g.time += TOWERS.despertar.ult.duration + 1;
  assert.equal(computeStats(g, near).element, 'wind');
});

test('O Vazio: quem morre explode e fere os vizinhos enquanto a regra vale', () => {
  const hurt = (active) => {
    const [g, t] = field('vazio', [820, 250]);
    if (active) ult(g, t);
    const [a, b] = [spawnEnemy(g, 'couracado', { dist: 300 }), spawnEnemy(g, 'couracado', { dist: 310 })];
    a.dead = true;
    step(g, 1 / 60);
    return b.maxHp - b.hp;
  };
  assert.equal(hurt(false), 0);
  assert.ok(hurt(true) > 0);
});

test('A Deusa: quem chega ao núcleo volta ao começo, menos chefes', () => {
  const [g, t] = field('deusa');
  ult(g, t);
  const core = g.core;
  const e = spawnEnemy(g, 'couracado', { dist: 1e5 });
  step(g, 1 / 60);
  assert.equal(g.core, core);
  assert.ok(g.enemies.includes(e) && e.dist === 0);
  spawnEnemy(g, 'devorador', { dist: 1e5 });
  step(g, 1 / 60);
  assert.ok(g.core < core);
});

test('todo inimigo tem arte', () => {
  for (const type of Object.keys(ENEMIES)) assert.ok(existsSync(new URL(`../assets/foe-${type === 'fragmento' ? 'cisao' : type}.webp`, import.meta.url)), type);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, command, step, spawnEnemy } from '../src/sim.js';
import { computeStats, dealDamage, surge } from '../src/combat.js';
import { STAGES, ENEMIES, TOWERS } from '../src/data.js';

const stage = (id) => STAGES.find((s) => s.id === id);
function field(id, char, [x, y]) {
  const g = createGame({ seed: 1, stage: id });
  g.gold = 1e6;
  assert.ok(command(g, { type: 'place', char, x, y }).ok, `${id} ${char} ${x},${y}`);
  g.phase = 'wave';
  g.wave = 1;
  g.queue = [{ enemy: 'rastejante', at: 1e9 }];
  return [g, g.towers[0]];
}
const run = (g, s) => { for (let i = 0; i < s * 60; i++) step(g, 1 / 60); };

test('toda fase tem uma regra própria e um minichefe antes da última onda', () => {
  assert.equal(new Set(STAGES.map((s) => s.rule.id)).size, STAGES.length);
  const minis = STAGES.map((s) => {
    const found = s.waves.slice(0, -1).flat().filter((q) => ENEMIES[q.enemy].mini);
    assert.equal(found.length, 1, s.id);
    return found[0].enemy;
  });
  assert.equal(new Set(minis).size, STAGES.length);
});

test('santuário fortalece só quem está em cima', () => {
  const [x, y] = stage('verde').rule.spots[0];
  const [g, t] = field('verde', 'kaito', [x, y]);
  const on = computeStats(g, t);
  t.y += 200;
  assert.ok(on.damage > computeStats(g, t).damage && on.range > computeStats(g, t).range);
});

test('nevasca deixa lento, menos quem tem um herói de fogo por perto', () => {
  const [g, t] = field('gelo', 'kaito', [195, 200]);
  const calm = computeStats(g, t).rate;
  g.waveTime = stage('gelo').rule.every - 1;
  assert.ok(computeStats(g, t).rate < calm);
  assert.ok(command(g, { type: 'place', char: 'ryuji', x: 195, y: 140 }).ok);
  assert.equal(computeStats(g, t).rate, calm);
});

test('névoa encurta o alcance longe das lanternas', () => {
  const [lx, ly] = stage('sombras').rule.lights[0];
  const [g, t] = field('sombras', 'kaito', [lx, ly]);
  const lit = computeStats(g, t).range;
  [t.x, t.y] = [60, 60];
  assert.ok(computeStats(g, t).range < lit);
});

test('erupção avisa antes e atordoa quem fica na área', () => {
  const { vents, every, warn } = stage('forja').rule;
  const [g, t] = field('forja', 'kaito', vents[0]);
  run(g, every - warn + 0.5);
  assert.equal(t.stun, 0);
  run(g, warn);
  assert.ok(t.stun > 0);
});

test('ventania acelera só os voadores', () => {
  const [g] = field('templo', 'kaito', [230, 220]);
  const [bird, foot] = [spawnEnemy(g, 'alado'), spawnEnemy(g, 'rastejante')];
  run(g, 1);
  assert.ok(bird.dist > ENEMIES.alado.speed * 1.1);
  assert.ok(Math.abs(foot.dist - ENEMIES.rastejante.speed) < 1);
});

test('fenda: o elemento fortalecido muda a cada onda', () => {
  const [g] = field('caos', 'kaito', [470, 150]);
  const { elements, bonus } = stage('caos').rule;
  for (const element of elements) assert.ok(Object.values(TOWERS).some((d) => d.stats.element === element), element);
  assert.notEqual(surge(g), ((g.wave = 2), surge(g)));
  const hit = (element) => { const e = spawnEnemy(g, 'couracado'); dealDamage(g, e, 50, { element, raw: true }); return e.maxHp - e.hp; };
  assert.ok(Math.abs(hit(surge(g)) - 50 * (1 + bonus)) < 1e-9);
  assert.equal(hit(elements.find((q) => q !== surge(g))), 50);
});

test('minichefes: escudo, grito e divisão funcionam', () => {
  const [g, t] = field('verde', 'kaito', [200, 150]);
  t.cooldown = 1e9;
  const guard = spawnEnemy(g, 'escudeiro');
  run(g, ENEMIES.escudeiro.shield.every + 0.2);
  assert.ok(guard.shield > 0);
  const knight = spawnEnemy(g, 'cavaleiro', { dist: 120 });
  run(g, ENEMIES.cavaleiro.roar.every + ENEMIES.cavaleiro.roar.cast + 0.2);
  assert.ok(t.stun > 0 && !knight.dead);
  const core = spawnEnemy(g, 'sentinela');
  core.dead = true;
  run(g, 0.1);
  assert.equal(g.enemies.filter((e) => e.type === 'fragmento').length, ENEMIES.sentinela.split.count);
});

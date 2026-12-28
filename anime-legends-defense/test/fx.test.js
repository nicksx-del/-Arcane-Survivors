import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ATTACKS, SHOT_NAMES } from '../src/fx.js';
import { TOWERS } from '../src/data.js';
import './classic-map.js';
import { createGame, command, step, spawnEnemy } from '../src/sim.js';

test('todo herói tem um ataque desenhado que combina com o tipo de golpe', () => {
  for (const [char, def] of Object.entries(TOWERS)) {
    const look = ATTACKS[char];
    assert.ok(look, char);
    if (def.stats.pierce || def.stats.pulse || def.stats.clones) assert.ok(look.beam || look.pulse || look.clones, char);
    else if (def.stats.projectileSpeed === 0) assert.ok(look.slash || look.slam, `${char} é corpo a corpo`);
    else assert.ok(SHOT_NAMES.includes(look.shot), `${char} precisa de projétil`);
  }
});

test('eventos de ataque e impacto dizem quem, de onde e com qual elemento', () => {
  const g = createGame({ seed: 1, squad: ['kaito'] });
  command(g, { type: 'place', char: 'kaito', x: 120, y: 170 });
  spawnEnemy(g, 'rastejante', { dist: 100 });
  g.phase = 'wave';
  g.queue = [{ enemy: 'rastejante', at: 999 }];
  for (let i = 0; i < 120 && !g.events.some((e) => e.kind === 'hit'); i++) step(g, 1 / 60);
  const shot = g.events.find((e) => e.kind === 'shot');
  const hit = g.events.find((e) => e.kind === 'hit');
  assert.equal(shot.char, 'kaito');
  assert.equal(hit.element, 'shadow');
  assert.deepEqual([hit.fromX, hit.fromY], [120, 170]);
  assert.ok(Number.isFinite(hit.id));
});

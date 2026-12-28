import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GACHA, BANNERS, MISSIONS, CHALLENGES, newSave, readSave, pull, redeem, buy, payout, progress } from '../src/meta.js';
import { TOWERS, STAGES, CONFIG } from '../src/data.js';

const rarityOf = (r) => TOWERS[r.char].rarity;
const rich = () => ({ ...newSave(), gems: 1e7 });
const low = () => 0; // sempre cai na primeira raridade (rara) e no primeiro herói

test('garantias: Lendário a cada 10 e Secreto em 200', () => {
  const s = rich();
  const got = [];
  for (let i = 0; i < 200; i++) got.push(rarityOf(pull(s, 'geral', 1, low).results[0]));
  assert.equal(got[9], 'legendary');
  assert.ok(got.slice(0, 9).every((r) => r === 'rare'));
  assert.equal(got[199], 'secret');
});

test('perdeu o destaque: o próximo da mesma raridade é ele', () => {
  const s = rich();
  s.pity.legendary = GACHA.pityLegendary - 1;
  const lose = [0, 0.99, 0]; // raridade, 50/50 perdido, herói
  const a = pull(s, 'chamas', 1, () => lose.shift() ?? 0).results[0];
  assert.equal(rarityOf(a), 'legendary');
  assert.ok(!BANNERS[0].featured.includes(a.char));
  s.pity.legendary = GACHA.pityLegendary - 1;
  const b = pull(s, 'chamas', 1, () => 0.9).results[0];
  assert.ok(BANNERS[0].featured.includes(b.char));
});

test('150 pontos escolhem um herói do destaque', () => {
  const s = newSave();
  assert.equal(redeem(s, 'chamas', 'dante').ok, false);
  s.points = GACHA.pickCost;
  assert.equal(redeem(s, 'chamas', 'rin').ok, false);
  assert.equal(redeem(s, 'chamas', 'dante').ok, true);
  assert.equal(s.owned.dante, 0);
  assert.equal(s.points, 0);
  const t = rich();
  pull(t, 'geral', 10, low);
  assert.equal(t.points, 10);
});

test('repetido dá estrela e fragmentos; a loja vende o que falta, menos Secretos', () => {
  const s = rich();
  pull(s, 'geral', 1, low);
  const again = pull(s, 'geral', 1, low).results[0];
  assert.equal(again.stars, 1);
  assert.equal(again.frags, GACHA.frags.rare);
  assert.equal(buy(s, 'rin').ok, false);
  s.frags = GACHA.price.epic;
  assert.equal(buy(s, 'rin').ok, true);
  assert.equal(s.frags, 0);
  s.frags = 1e6;
  assert.equal(buy(s, 'rin').ok, false);
  assert.equal(buy(s, 'deusa').ok, false);
  assert.equal(buy(s, 'sagrada').ok, false);
});

test('missão diária paga uma vez por dia e zera no dia seguinte', () => {
  const s = { ...newSave(), gems: 0 };
  const m = MISSIONS.find((q) => q.id === 'ondas');
  assert.equal(progress(s, 'ondas', m.goal - 1, '2026-01-01').length, 0);
  assert.equal(progress(s, 'ondas', 5, '2026-01-01').length, 1);
  assert.equal(progress(s, 'ondas', 50, '2026-01-01').length, 0);
  assert.equal(s.gems, m.gems);
  assert.equal(progress(s, 'ondas', m.goal, '2026-01-02').length, 1);
});

test('desafio de fase paga uma vez, só em vitória que cumpre a função pedida', () => {
  const s = newSave();
  const [stage] = STAGES;
  const win = (squad) => payout(s, stage.id, { won: true, waves: 1, core: CONFIG.core, squad, team: squad });
  assert.equal(win(['kaito', 'mizuki']).challenge, false);
  assert.equal(payout(s, stage.id, { won: false, waves: 1, core: 0, squad: ['kaito'], team: ['kaito'] }).challenge, false);
  assert.equal(win(['kaito']).challenge, true);
  assert.equal(win(['kaito']).challenge, false);
  assert.deepEqual(Object.keys(CHALLENGES), STAGES.map((q) => q.id));
});

test('o progresso novo sobrevive ao recarregar e não aceita lixo', () => {
  const s = rich();
  pull(s, 'chamas', 10, () => 0.99);
  s.frags = 7;
  progress(s, 'fase', 1, '2026-01-01');
  assert.deepEqual(readSave(JSON.stringify(s)), s);
  const bad = readSave('{"points":-3,"frags":"x","guaranteed":{"nope":true},"pity":{"secret":9999},"daily":{"day":7},"challenges":{"nope":true}}');
  assert.equal(bad.points, 0);
  assert.equal(bad.frags, 0);
  assert.equal(bad.pity.secret, GACHA.pitySecret - 1);
  assert.deepEqual([bad.guaranteed, bad.challenges, bad.daily], [{}, {}, { day: '', done: {} }]);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GACHA, BANNERS, RANKS, rankOf, MISSIONS, newSave, readSave, pool, pull, payout, toggleSquad, unlocked } from '../src/meta.js';
import { TOWERS, STAGES, CONFIG } from '../src/data.js';

const high = () => 0.999; // sorteio fixo no fim da tabela não serve: cada teste escolhe o seu
const seq = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rich = () => ({ ...newSave(), gems: 1e7 });
const novos = BANNERS[0].id;

test('as chances somam 100% e todo herói de invocação está em alguma raridade', () => {
  assert.ok(Math.abs(Object.values(GACHA.rates).reduce((a, b) => a + b) - 1) < 1e-9);
  for (const r of Object.keys(GACHA.rates)) assert.ok(pool(r).length, r);
  for (const [id, t] of Object.entries(TOWERS)) assert.equal(pool(t.rarity).includes(id), !STAGES.some((s) => s.reward === id), id);
});

test('sem cristais não invoca nem altera o progresso', () => {
  const s = { ...newSave(), gems: GACHA.cost - 1 };
  const before = structuredClone(s);
  assert.equal(pull(s, novos, 1, high).ok, false);
  assert.equal(pull(s, 'nao-existe', 1, high).ok, false);
  assert.deepEqual(s, before);
});

test('invocar cobra o preço certo, entrega o herói e registra no histórico', () => {
  const s = { ...newSave(), gems: GACHA.cost + GACHA.cost10 };
  assert.equal(pull(s, novos, 1, seq(3)).results.length, 1);
  assert.equal(s.gems >= GACHA.cost10, true);
  s.gems = GACHA.cost10;
  const r = pull(s, novos, 10, seq(5));
  assert.equal(r.results.length, 10);
  assert.equal(s.gems, 50); // só a missão diária de 10 invocações
  assert.equal(s.history.length, 11);
  for (const q of r.results) assert.ok(Object.hasOwn(s.owned, q.char));
});

test('dez invocações sempre trazem ao menos um Épico', () => {
  const s = rich();
  const r = pull(s, novos, 10, () => 0); // 0 cai sempre na raridade mais comum
  assert.equal(r.results.filter((q) => TOWERS[q.char].rarity !== 'rare').length, 1);
});

test('garantias: Lendário e Mítico chegam no limite mesmo com o pior azar', () => {
  const s = rich();
  let legendary = 0;
  let mythic = 0;
  for (let i = 1; i <= GACHA.pityMythic; i++) {
    const rarity = TOWERS[pull(s, novos, 1, () => 0).results[0].char].rarity;
    if (rarity === 'legendary' && !legendary) legendary = i;
    if (rarity === 'mythic' && !mythic) mythic = i;
  }
  assert.equal(legendary, GACHA.pityLegendary);
  assert.equal(mythic, GACHA.pityMythic);
  assert.equal(s.pity.mythic, 0);
});

test('a frequência real bate com as chances anunciadas e o destaque sai em metade das vezes', () => {
  const s = rich();
  const rnd = seq(42);
  const count = {};
  let featured = 0;
  const total = 20000;
  for (let i = 0; i < total; i++) {
    const { char } = pull(s, novos, 1, rnd).results[0];
    const { rarity } = TOWERS[char];
    count[rarity] = (count[rarity] ?? 0) + 1;
    if (rarity === 'mythic' && BANNERS[0].featured.includes(char)) featured += 1;
  }
  assert.ok(count.secret / total >= GACHA.rates.secret && count.secret / total < 0.012); // a garantia em 200 sobe a taxa real
  assert.ok(count.legendary / total >= GACHA.rates.legendary - 0.01);
  assert.ok(featured / count.mythic > 0.5, 'destaque ao menos em metade');
});

test('repetido vira estrela até o limite; depois fragmentos em dobro', () => {
  const s = rich();
  const seen = [];
  for (let i = 0; i < 40; i++) seen.push(pull(s, 'geral', 1, () => 0).results[0]);
  const ren = seen.filter((q) => q.char === seen[0].char);
  assert.equal(ren[0].isNew, true);
  assert.equal(ren[1].stars, 1);
  assert.equal(s.owned[seen[0].char], GACHA.maxStars);
  assert.equal(ren.at(-1).frags, 2 * GACHA.frags[TOWERS[ren[0].char].rarity]);
});

test('recompensa: primeira vitória libera a torre e a próxima fase; a nota só paga o que melhorar', () => {
  const s = newSave();
  const [first, second] = STAGES;
  assert.equal(unlocked(s, first.id), true);
  assert.equal(unlocked(s, second.id), false);
  const a = payout(s, first.id, { won: true, waves: 15, core: CONFIG.core });
  assert.equal(RANKS[a.rank], 'SSS');
  assert.equal(a.reward, first.reward);
  assert.ok(Object.hasOwn(s.owned, first.reward));
  assert.equal(unlocked(s, second.id), true);
  const b = payout(s, first.id, { won: true, waves: 15, core: CONFIG.core });
  assert.equal(b.reward, null);
  assert.equal(b.gems, 15 * GACHA.perWave + MISSIONS[0].gems); // 30 ondas no dia cumprem a missão
  assert.ok(a.gems > b.gems);
});

test('derrota paga só as ondas vencidas e não libera nada', () => {
  const s = newSave();
  const r = payout(s, STAGES[0].id, { won: false, waves: 4, core: 0 });
  assert.equal(r.gems, 4 * GACHA.perWave);
  assert.equal(unlocked(s, STAGES[1].id), false);
});

test('esquadrão: no máximo 6, nunca vazio, só com heróis obtidos', () => {
  const s = newSave();
  assert.equal(s.squad.length, 6);
  s.owned.rin = 0;
  assert.equal(toggleSquad(s, 'rin').ok, false);
  assert.equal(toggleSquad(s, s.squad[0]).ok, true);
  assert.equal(toggleSquad(s, 'rin').ok, true);
  assert.equal(toggleSquad(s, 'dante').ok, false);
  s.squad = ['rin'];
  assert.equal(toggleSquad(s, 'rin').ok, false);
});

test('progresso salvo corrompido ou adulterado não quebra o jogo', () => {
  for (const bad of [null, '', 'x', '[]', '{"gems":"muitos","owned":{"nope":2,"rin":99},"squad":["nope","rin","rin"],"pity":5,"stages":{"nope":{"stars":3}},"history":7}']) {
    const s = readSave(bad);
    assert.ok(Number.isInteger(s.gems) && s.gems >= 0);
    assert.ok(s.squad.length >= 1 && s.squad.every((c) => Object.hasOwn(s.owned, c)));
    assert.equal(new Set(s.squad).size, s.squad.length);
    assert.ok(Object.values(s.owned).every((n) => n >= 0 && n <= GACHA.maxStars));
    assert.equal(pull({ ...s, gems: 1e4 }, novos, 10, seq(9)).ok, true);
  }
  const s = newSave();
  pull(s, novos, 1, seq(8));
  assert.deepEqual(readSave(JSON.stringify(s)), s);
});

test('gemas infinitas invoca sem gastar, e a opção sobrevive ao recarregar', () => {
  const s = { ...newSave(), gems: 0, infinite: true };
  assert.equal(pull(s, novos, 10, seq(7)).results.length, 10);
  assert.ok(s.gems >= 0 && s.gems < GACHA.cost10);
  assert.equal(readSave(JSON.stringify(s)).infinite, true);
  assert.equal(readSave(JSON.stringify({ infinite: 'sim' })).infinite, undefined);
});

test('nota pela vida do núcleo: derrota é F, núcleo intacto é SSS', () => {
  const letter = (won, core) => RANKS[rankOf(won, core)];
  assert.equal(letter(false, 40), 'F');
  assert.deepEqual([1, 8, 15, 22, 30, 36, 40].map((c) => letter(true, c)), ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS']);
});

test('estrelas salvas antes viram nota sem perder fase aberta', () => {
  const old = JSON.stringify({ stages: { [STAGES[0].id]: { stars: 1, waves: 15 }, [STAGES[1].id]: { stars: 3, waves: 12 } } });
  const s = readSave(old);
  assert.equal(RANKS[s.stages[STAGES[0].id].rank], 'D');
  assert.equal(RANKS[s.stages[STAGES[1].id].rank], 'SSS');
  assert.equal(unlocked(s, STAGES[2].id), true);
});

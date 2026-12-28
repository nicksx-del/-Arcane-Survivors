import { test } from 'node:test';
import assert from 'node:assert/strict';
import { play, SQUAD, mono } from '../tools/bot.js';
import { TOWERS, STAGES } from '../src/data.js';

test('um esquadrão completo com supremas vence, em qualquer seed', () => {
  for (const seed of [1, 2, 3]) assert.equal(play(SQUAD, { seed }).phase, 'won', `seed ${seed}`);
});

test('nenhum personagem sozinho vence a partida', () => {
  for (const c of Object.keys(TOWERS)) assert.equal(play(mono(c)).phase, 'lost', c);
});

test('comprar pouco e nunca melhorar perde antes do fim', () => {
  assert.equal(play(['lilith', 'kaito']).phase, 'lost');
});

test('toda fase pode ser vencida só com os heróis iniciais, sem invocar', () => {
  for (const { id } of STAGES.slice(1)) assert.equal(play(SQUAD, { stage: id }).phase, 'won', id);
});

// Progresso fora da partida: cristais, invocações, coleção, esquadrão e fases. Sem DOM.
import { TOWERS, STAGES, CONFIG } from './data.js';

export const GACHA = {
  cost: 100,
  cost10: 900,
  startGems: 900,
  perWave: 10,
  perRank: 50,
  firstClear: 300,
  maxStars: 5,
  squad: 6,
  // da mais comum à mais rara
  rates: { rare: 0.45, epic: 0.38, legendary: 0.145, mythic: 0.02, secret: 0.005 },
  pityLegendary: 30,
  pityMythic: 90,
  featured: 0.5,
  refund: { rare: 20, epic: 30, legendary: 60, mythic: 200, secret: 400 },
};
const ORDER = Object.keys(GACHA.rates);

// Nota da fase, do pior ao melhor; o índice é o que fica salvo. F = derrota.
export const RANKS = ['F', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
// núcleo restante (fração) a partir do qual vale C, B, A, S, SS e SSS
const RANK_CORE = [0.2, 0.375, 0.55, 0.75, 0.9, 1];
export const rankOf = (won, core) => (won ? 1 + RANK_CORE.filter((f) => core >= f * CONFIG.core).length : 0);
// progresso antigo, de 0 a 3 estrelas
const FROM_STARS = [0, 1, 3, 7];

export const BANNERS = [
  { id: 'chamas', name: 'Chama e Dragão', featured: ['dante', 'yuna', 'kurohime'] },
  { id: 'celeste', name: 'Coro Celestial', featured: ['celeste', 'miyu', 'daichi'] },
  { id: 'geral', name: 'Portal das Lendas', featured: [] },
];

const STARTERS = ['lilith', 'kaito', 'haru', 'ryuji', 'sora', 'mizuki'];
const TOWER_REWARDS = STAGES.map((s) => s.reward);

export const pool = (rarity) => Object.keys(TOWERS).filter((id) => TOWERS[id].rarity === rarity && !TOWER_REWARDS.includes(id));

export const newSave = () => ({
  gems: GACHA.startGems, owned: Object.fromEntries(STARTERS.map((c) => [c, 0])), squad: [...STARTERS],
  pity: { legendary: 0, mythic: 0 }, stages: {}, history: [],
});

const count = (v, max = Number.MAX_SAFE_INTEGER) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);
// O progresso vem do armazenamento do navegador: só entra o que for reconhecido.
export function readSave(text) {
  const s = newSave();
  let raw;
  try { raw = JSON.parse(text); } catch { return s; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return s;
  if (Number.isInteger(raw.gems)) s.gems = count(raw.gems);
  for (const [c, n] of Object.entries(raw.owned ?? {})) if (Object.hasOwn(TOWERS, c)) s.owned[c] = count(n, GACHA.maxStars);
  if (Array.isArray(raw.squad)) {
    const squad = [...new Set(raw.squad)].filter((c) => Object.hasOwn(s.owned, c)).slice(0, GACHA.squad);
    if (squad.length) s.squad = squad;
  }
  s.pity = { legendary: count(raw.pity?.legendary, GACHA.pityLegendary - 1), mythic: count(raw.pity?.mythic, GACHA.pityMythic - 1) };
  for (const { id } of STAGES) {
    const q = raw.stages?.[id];
    if (q) s.stages[id] = { rank: count(q.rank ?? FROM_STARS[q.stars], RANKS.length - 1), waves: count(q.waves) };
  }
  if (raw.infinite === true) s.infinite = true;
  if (Array.isArray(raw.history)) s.history = raw.history.filter((c) => Object.hasOwn(TOWERS, c)).slice(0, 50);
  return s;
}

function rollRarity(save, rnd, floor) {
  if (save.pity.mythic + 1 >= GACHA.pityMythic) return 'mythic';
  let k = rnd();
  let rarity = ORDER.at(-1);
  for (const r of ORDER) {
    if (k < GACHA.rates[r]) { rarity = r; break; }
    k -= GACHA.rates[r];
  }
  const min = save.pity.legendary + 1 >= GACHA.pityLegendary ? 'legendary' : floor;
  return ORDER.indexOf(rarity) < ORDER.indexOf(min) ? min : rarity;
}

function grant(save, char) {
  if (!Object.hasOwn(save.owned, char)) {
    save.owned[char] = 0;
    return { char, isNew: true, stars: 0, refund: 0 };
  }
  if (save.owned[char] < GACHA.maxStars) return { char, isNew: false, stars: ++save.owned[char], refund: 0 };
  const refund = GACHA.refund[TOWERS[char].rarity];
  save.gems += refund;
  return { char, isNew: false, stars: GACHA.maxStars, refund };
}

export function pull(save, bannerId, times, rnd = Math.random) {
  const banner = BANNERS.find((b) => b.id === bannerId);
  if (!banner || (times !== 1 && times !== 10)) return { ok: false, error: 'Invocação inválida.' };
  const cost = times === 10 ? GACHA.cost10 : GACHA.cost;
  // save.infinite: modo de teste, não toca no saldo real.
  if (!save.infinite) {
    if (save.gems < cost) return { ok: false, error: `Faltam ${cost - save.gems} cristais.` };
    save.gems -= cost;
  }
  const results = [];
  for (let i = 0; i < times; i++) {
    const dry = i === 9 && results.every((q) => TOWERS[q.char].rarity === 'rare');
    const rarity = rollRarity(save, rnd, dry ? 'epic' : 'rare');
    const rank = ORDER.indexOf(rarity);
    save.pity.legendary = rank >= ORDER.indexOf('legendary') ? 0 : save.pity.legendary + 1;
    save.pity.mythic = rank >= ORDER.indexOf('mythic') ? 0 : save.pity.mythic + 1;
    const featured = banner.featured.filter((c) => TOWERS[c].rarity === rarity);
    const from = featured.length && rnd() < GACHA.featured ? featured : pool(rarity);
    const char = from[Math.floor(rnd() * from.length)];
    results.push(grant(save, char));
    save.history.unshift(char);
  }
  save.history.length = Math.min(save.history.length, 50);
  return { ok: true, results };
}

export function toggleSquad(save, char) {
  if (!Object.hasOwn(save.owned, char)) return { ok: false, error: 'Você ainda não tem este herói.' };
  if (save.squad.includes(char)) {
    if (save.squad.length === 1) return { ok: false, error: 'O esquadrão precisa de pelo menos um herói.' };
    save.squad = save.squad.filter((c) => c !== char);
  } else {
    if (save.squad.length >= GACHA.squad) return { ok: false, error: `Esquadrão cheio: tire alguém antes (máximo ${GACHA.squad}).` };
    save.squad = [...save.squad, char];
  }
  return { ok: true };
}

export function unlocked(save, stageId) {
  const i = STAGES.findIndex((s) => s.id === stageId);
  return i === 0 || (i > 0 && (save.stages[STAGES[i - 1].id]?.rank ?? 0) > 0);
}

// waves: ondas vencidas nesta partida.
export function payout(save, stageId, { won, waves, core }) {
  const stage = STAGES.find((s) => s.id === stageId);
  const old = save.stages[stageId] ?? { rank: 0, waves: 0 };
  const rank = rankOf(won, core);
  const first = won && old.rank === 0;
  const gems = waves * GACHA.perWave + Math.max(0, rank - old.rank) * GACHA.perRank + (first ? GACHA.firstClear : 0);
  save.gems += gems;
  save.stages[stageId] = { rank: Math.max(old.rank, rank), waves: Math.max(old.waves, waves) };
  let reward = null;
  if (first && !Object.hasOwn(save.owned, stage.reward)) {
    save.owned[stage.reward] = 0;
    reward = stage.reward;
  }
  return { gems, rank, reward };
}

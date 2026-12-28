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
  rates: { rare: 0.3, epic: 0.475, legendary: 0.2, mythic: 0.02, secret: 0.005 },
  pityLegendary: 10,
  pityMythic: 90,
  pitySecret: 200,
  featured: 0.5,
  pickCost: 150,
  // fragmentos por repetido (em dobro depois das 5 estrelas) e preço na loja
  frags: { rare: 5, epic: 10, legendary: 30, mythic: 100, secret: 300 },
  price: { rare: 30, epic: 80, legendary: 250, mythic: 800 },
};
const ORDER = Object.keys(GACHA.rates);

// Nota da fase, do pior ao melhor; o índice é o que fica salvo. F = derrota.
export const RANKS = ['F', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
// núcleo restante (fração) a partir do qual vale C, B, A, S, SS e SSS
const RANK_CORE = [0.2, 0.375, 0.55, 0.75, 0.9, 1];
export const rankOf = (won, core) => (won ? 1 + RANK_CORE.filter((f) => core >= f * CONFIG.core).length : 0);
// progresso antigo, de 0 a 3 estrelas
const FROM_STARS = [0, 1, 3, 7];

export const MISSIONS = [
  { id: 'ondas', text: 'Vença 20 ondas', goal: 20, gems: 100 },
  { id: 'fase', text: 'Vença 1 fase', goal: 1, gems: 150 },
  { id: 'invocar', text: 'Invoque 10 vezes', goal: 10, gems: 50 },
];

// Um desafio por fase. squad: quem foi escalado; team: quem terminou em campo.
const without = (role) => (squad) => squad.every((c) => TOWERS[c].role !== role);
export const CHALLENGES = {
  verde: { text: 'sem Suporte no esquadrão', ok: without('Suporte') },
  gelo: { text: '2 heróis de Controle em campo', ok: (_, team) => new Set(team.filter((c) => TOWERS[c].role === 'Controle')).size >= 2 },
  forja: { text: 'sem Área no esquadrão', ok: without('AOE') },
  sombras: { text: '2 heróis de Área em campo', ok: (_, team) => new Set(team.filter((c) => TOWERS[c].role === 'AOE')).size >= 2 },
  templo: { text: 'sem Enfraquecer no esquadrão', ok: without('Debuffer') },
  caos: { text: 'só 4 heróis no esquadrão', ok: (squad) => squad.length <= 4 },
};
export const CHALLENGE_GEMS = 200;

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
  pity: { legendary: 0, mythic: 0, secret: 0 }, stages: {}, history: [],
  guaranteed: {}, points: 0, frags: 0, challenges: {}, daily: { day: '', done: {} },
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
  s.pity = { legendary: count(raw.pity?.legendary, GACHA.pityLegendary - 1), mythic: count(raw.pity?.mythic, GACHA.pityMythic - 1), secret: count(raw.pity?.secret, GACHA.pitySecret - 1) };
  s.points = count(raw.points);
  s.frags = count(raw.frags);
  for (const r of ORDER) if (raw.guaranteed?.[r] === true) s.guaranteed[r] = true;
  for (const { id } of STAGES) if (raw.challenges?.[id] === true) s.challenges[id] = true;
  if (typeof raw.daily?.day === 'string') {
    s.daily.day = raw.daily.day.slice(0, 10);
    for (const { id, goal } of MISSIONS) if (raw.daily.done?.[id] !== undefined) s.daily.done[id] = count(raw.daily.done[id], goal);
  }
  for (const { id } of STAGES) {
    const q = raw.stages?.[id];
    if (q) s.stages[id] = { rank: count(q.rank ?? FROM_STARS[q.stars], RANKS.length - 1), waves: count(q.waves) };
  }
  if (raw.infinite === true) s.infinite = true;
  if (Array.isArray(raw.history)) s.history = raw.history.filter((c) => Object.hasOwn(TOWERS, c)).slice(0, 50);
  return s;
}

function rollRarity(save, rnd, floor) {
  if (save.pity.secret + 1 >= GACHA.pitySecret) return 'secret';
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
    return { char, isNew: true, stars: 0, frags: 0 };
  }
  const full = save.owned[char] >= GACHA.maxStars;
  const frags = GACHA.frags[TOWERS[char].rarity] * (full ? 2 : 1);
  save.frags += frags;
  if (!full) save.owned[char] += 1;
  return { char, isNew: false, stars: save.owned[char], frags };
}

export const today = () => new Date().toLocaleDateString('sv');

// Soma n numa missão do dia e devolve as que acabaram de ser cumpridas.
export function progress(save, id, n, day = today()) {
  const mission = MISSIONS.find((q) => q.id === id);
  if (save.daily.day !== day) save.daily = { day, done: {} };
  const before = save.daily.done[id] ?? 0;
  save.daily.done[id] = Math.min(mission.goal, before + n);
  if (before >= mission.goal || save.daily.done[id] < mission.goal) return [];
  save.gems += mission.gems;
  return [mission];
}

function draw(save, banner, rarity, rnd) {
  const all = pool(rarity);
  const featured = banner.featured.filter((c) => TOWERS[c].rarity === rarity);
  if (!featured.length) return all[Math.floor(rnd() * all.length)];
  // 50/50: quem perde o destaque leva ele na próxima da mesma raridade
  const won = save.guaranteed[rarity] || rnd() < GACHA.featured;
  if (won) delete save.guaranteed[rarity];
  else save.guaranteed[rarity] = true;
  const from = won ? featured : all.filter((c) => !featured.includes(c));
  return from[Math.floor(rnd() * from.length)];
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
    for (const r of ['legendary', 'mythic', 'secret']) save.pity[r] = rank >= ORDER.indexOf(r) ? 0 : save.pity[r] + 1;
    const char = draw(save, banner, rarity, rnd);
    results.push(grant(save, char));
    save.history.unshift(char);
  }
  save.history.length = Math.min(save.history.length, 50);
  save.points += times;
  progress(save, 'invocar', times);
  return { ok: true, results };
}

export function redeem(save, bannerId, char) {
  const banner = BANNERS.find((b) => b.id === bannerId);
  if (!banner?.featured.includes(char)) return { ok: false, error: 'Esse herói não está em destaque.' };
  if (save.points < GACHA.pickCost) return { ok: false, error: `Faltam ${GACHA.pickCost - save.points} pontos.` };
  save.points -= GACHA.pickCost;
  return { ok: true, results: [grant(save, char)] };
}

export const forSale = (save) => Object.keys(GACHA.price).flatMap(pool).filter((c) => !Object.hasOwn(save.owned, c));

export function buy(save, char) {
  if (!forSale(save).includes(char)) return { ok: false, error: 'Esse herói não está à venda.' };
  const price = GACHA.price[TOWERS[char].rarity];
  if (save.frags < price) return { ok: false, error: `Faltam ${price - save.frags} fragmentos.` };
  save.frags -= price;
  return { ok: true, results: [grant(save, char)] };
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
export function payout(save, stageId, { won, waves, core, squad = [], team = [] }) {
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
  const challenge = won && squad.length > 0 && !save.challenges[stageId] && CHALLENGES[stageId].ok(squad, team);
  if (challenge) {
    save.challenges[stageId] = true;
    save.gems += CHALLENGE_GEMS;
  }
  const before = save.gems;
  const missions = [...progress(save, 'ondas', waves), ...(won ? progress(save, 'fase', 1) : [])];
  return { gems: gems + (challenge ? CHALLENGE_GEMS : 0) + save.gems - before, rank, reward, challenge, missions: missions.map((q) => q.text) };
}

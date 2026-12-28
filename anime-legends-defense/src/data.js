// Balanceamento de heróis e inimigos (fases em stages.js, economia em meta.js). A simulação não tem números mágicos de conteúdo.

export { STAGES } from './stages.js';
export { TOWERS } from './heroes.js';

export const CONFIG = {
  core: 40,
  sellRefund: 0.7,
  maxCopies: 2,
  markBonus: 0.1,
  hpPerWave: 0.12,
  waveBonus: (wave) => 100 + 18 * wave,
  towerRadius: 22,
  pathHalfWidth: 22,
  shoveEvery: 1.2, // s entre empurrões, puxões ou teleportes no mesmo inimigo
  shoveFade: 0.85, // cada um rende menos que o anterior: ninguém fica preso para sempre
  crushBoss: 0.1, // quanto do dano por vida máxima vale em chefes
  chain: { radius: 80, power: 0.25 }, // O Vazio: parte da vida máxima de quem morreu
  rampMax: 10, // golpes seguidos que ainda somam dano
  starDamage: 0.05, // por estrela de repetido
  starUlt: 0.25, // 3 estrelas: a suprema carrega mais rápido
};

export const LIMITS = { rate: 4, critChance: 0.75, critDamage: 3, armorPen: 0.8, range: 420, cdr: 0.4, statusChance: 1 };

export const PRIORITIES = ['first', 'last', 'strongest', 'weakest', 'boss', 'closest', 'highestHp'];

export const MAP = { width: 960, height: 540 };

// Caminhos de melhoria, como em Bloons: um vai até o nível 4, outro até o 2, o terceiro fica fechado.
export const PATHS = { names: ['Dano', 'Especialidade', 'Apoio'], cost: [0.4, 0.7, 1.4, 2.8], max: 4, second: 2, open: 2 };

const BOSS = {
  name: 'Dragão do Véu', category: 'boss', hp: 10000, speed: 20, armor: 60, mres: 60, gold: 300, leak: 40, color: '#ff3d81', size: 34,
  boss: true, tip: 'CHEFE: o Grito atordoa quem está perto; o Escudo cai com muitos golpes rápidos; na Fúria chegam reforços.', immune: ['stun', 'freeze', 'silence'], slowResist: 0.7, noScale: true,
  roar: { every: 8, cast: 2, radius: 135, stun: 2.5 },
  shield: { hits: 45, every: 14, damageTaken: 0.1, at: 0.66 },
  fury: { at: 0.33, speed: 1.5, every: 7, summons: ['espectro', 'espectro', 'alado', 'alado'] },
};

const MINI = { category: 'mini', mini: true, speed: 30, armor: 30, mres: 30, gold: 90, leak: 15, color: '#ff8fb8', size: 23, immune: ['stun', 'freeze'], slowResist: 0.5 };

// weak: multiplicador por elemento (>1 fraqueza, <1 resistência)
export const ENEMIES = {
  rastejante: { name: 'Ninja', category: 'basic', hp: 60, speed: 55, armor: 0, mres: 0, gold: 6, leak: 1, color: '#7bd17b', size: 13 },
  corredor: { name: 'Corredor', category: 'fast', hp: 45, speed: 115, armor: 0, mres: 0, gold: 6, leak: 1, color: '#e9e36a', size: 11 },
  couracado: { name: 'Couraçado', category: 'armored', hp: 200, speed: 38, armor: 150, mres: 0, gold: 14, leak: 3, color: '#9aa4b5', size: 17, tip: 'Couraçados: dano físico quase não passa. Use magia ou quem corrói armadura.' },
  alado: { name: 'Alado', category: 'flying', hp: 70, speed: 62, armor: 0, mres: 0, gold: 9, leak: 2, color: '#8fe3d0', size: 13, flying: true, weak: { light: 1.4 }, tip: 'Alados voam em linha reta (rota pontilhada). Nem todo herói alcança o ar.' },
  regenerador: { name: 'Regenerador', category: 'regen', hp: 200, speed: 48, armor: 0, mres: 20, gold: 14, leak: 3, color: '#d96cc0', size: 15, regen: 22, weak: { fire: 1.5 }, tip: 'Regeneradores: queimadura e silêncio bloqueiam a cura.' },
  espectro: { name: 'Espectro', category: 'invisible', hp: 100, speed: 65, armor: 0, mres: 0, gold: 12, leak: 2, color: '#cfd6ff', size: 13, invisible: true, weak: { light: 1.5, shadow: 0.6 }, tip: 'Espectros são invisíveis: use quem enxerga, revela ou marca.' },
  volatil: { name: 'Volátil', category: 'explosive', hp: 120, speed: 60, armor: 0, mres: 0, gold: 10, leak: 3, color: '#ff6b4a', size: 14, explode: { radius: 85, stun: 1.8 }, weak: { fire: 0.6, ice: 1.4 }, tip: 'Voláteis atordoam quem estiver perto quando morrem.' },
  cisao: { name: 'Cisão', category: 'splitter', hp: 160, speed: 48, armor: 0, mres: 0, gold: 8, leak: 3, color: '#58c6a0', size: 17, split: { into: 'fragmento', count: 3 }, tip: 'Cisões se dividem em três. Dano em área ajuda.' },
  fragmento: { name: 'Fragmento', category: 'child', hp: 45, speed: 80, armor: 0, mres: 0, gold: 2, leak: 1, color: '#9df0cd', size: 9 },
  invocador: { name: 'Invocador', category: 'summoner', hp: 320, speed: 34, armor: 20, mres: 40, gold: 22, leak: 5, color: '#c58cff', size: 17, summon: { enemy: 'rastejante', every: 3 }, tip: 'Invocadores criam lacaios. Foque neles (alvo "Mais forte") ou silencie.' },
  elite: { name: 'Colosso', category: 'elite', hp: 800, speed: 38, armor: 80, mres: 60, gold: 40, leak: 10, color: '#ffb347', size: 21, immune: ['stun', 'freeze'], slowResist: 0.5, tip: 'Colossos são imunes a congelamento e atordoamento.' },
  matriarca: { ...MINI, name: 'Matriarca Aranha', hp: 1500, summon: { enemy: 'fragmento', every: 2.5 }, tip: 'MINICHEFE: a Matriarca solta crias enquanto anda. Dano em área ajuda.' },
  escudeiro: { ...MINI, name: 'Escudeiro do Eclipse', hp: 1500, armor: 90, shield: { hits: 25, every: 9, damageTaken: 0.15 }, tip: 'MINICHEFE: o escudo do Escudeiro volta a cada 9s e cai com muitos golpes rápidos.' },
  cavaleiro: { ...MINI, name: 'Cavaleiro Rubro', hp: 2000, armor: 70, mres: 30, roar: { every: 7, cast: 1.5, radius: 110, stun: 2 }, tip: 'MINICHEFE: o grito do Cavaleiro atordoa quem está perto. Ataque de longe.' },
  observador: { ...MINI, name: 'Observador', hp: 1400, mres: 40, speed: 34, regen: 30, invisible: true, tip: 'MINICHEFE: o Observador é invisível e se cura. Precisa de detecção ou marca.' },
  dragonete: { ...MINI, name: 'Dragonete', hp: 600, speed: 38, flying: true, weak: { light: 1.4 }, tip: 'MINICHEFE: o Dragonete voa. Leve quem acerta o ar.' },
  sentinela: { ...MINI, name: 'Sentinela do Vazio', hp: 2200, mres: 80, split: { into: 'fragmento', count: 8 }, tip: 'MINICHEFE: a Sentinela se parte em oito ao cair.' },
  devorador: BOSS,
  glacial: { ...BOSS, name: 'Chama Glacial', color: '#6fc8ff', armor: 90, weak: { fire: 1.3, ice: 0.5 }, fury: { ...BOSS.fury, summons: ['couracado', 'alado', 'alado'] } },
  fornalha: { ...BOSS, name: 'Senhor da Fornalha', color: '#ff6a2b', speed: 24, weak: { water: 1.3, ice: 1.2, fire: 0.5 }, fury: { ...BOSS.fury, summons: ['volatil', 'corredor', 'corredor'] } },
  ceifador: { ...BOSS, name: 'Ceifador do Bosque', color: '#8f5bff', weak: { light: 1.3, shadow: 0.85 }, fury: { ...BOSS.fury, summons: ['espectro', 'espectro', 'espectro'] } },
  serafim: { ...BOSS, name: 'Serafim Caído', color: '#ffd76b', weak: { shadow: 1.2, light: 0.6 }, fury: { ...BOSS.fury, summons: ['alado', 'alado', 'alado'] } },
  caotico: { ...BOSS, name: 'Arauto do Caos', color: '#ff3dcb', armor: 90, mres: 90, fury: { ...BOSS.fury, summons: ['espectro', 'volatil', 'alado', 'corredor'] } },
};

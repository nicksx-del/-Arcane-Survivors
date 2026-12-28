// Todo valor de balanceamento vive aqui. A simulação não tem números mágicos de conteúdo.

export const CONFIG = {
  startGold: 700,
  core: 40,
  sellRefund: 0.7,
  maxCopies: 2,
  markBonus: 0.1,
  hpPerWave: 0.12,
  waveBonus: (wave) => 100 + 18 * wave,
  towerRadius: 22,
  pathHalfWidth: 22,
};

export const LIMITS = { rate: 4, critChance: 0.75, critDamage: 3, armorPen: 0.8, range: 320, cdr: 0.4, statusChance: 1 };

export const PRIORITIES = ['first', 'last', 'strongest', 'weakest', 'boss', 'closest', 'highestHp'];

export const MAP = {
  width: 960,
  height: 540,
  path: [[-30, 100], [220, 100], [220, 410], [480, 410], [480, 140], [730, 140], [730, 420], [900, 420]],
  air: [[-30, 100], [900, 420]],
};

const BASE = {
  critChance: 0.05, critDamage: 1.5, armorPen: 0, projectileSpeed: 600, elementDamage: 0,
  bossDamage: 0, cdr: 0, statusChance: 1, air: true, detect: false,
};

export const TOWERS = {
  lyra: {
    name: 'Lyra Vessel', title: 'Arqueira do Prisma', classes: ['Debuffer', 'DPS'], rarity: 'rare',
    color: '#ffd45c', cost: 250,
    story: 'Cartógrafa das fendas. Marca o que não pode ser visto para que outros possam destruir.',
    passive: 'Flechas aplicam Marca: +10% de dano recebido e revela invisíveis.',
    stats: { ...BASE, damage: 18, rate: 1.4, range: 170, damageType: 'physical', element: 'light', mark: 4 },
    upgrades: [
      { name: 'Olho do Prisma', desc: '+30% cadência e passa a enxergar invisíveis.', mul: { rate: 1.3 }, set: { detect: true } },
    ],
    branches: {
      a: { name: 'Marca Profunda', desc: 'A marca corrói 50% da armadura.', set: { shred: 0.5 } },
      b: { name: 'Chuva de Prisma', desc: 'Atira em 3 alvos por vez.', set: { targets: 3 } },
    },
    ult: { name: 'Julgamento Prisma', desc: 'Marca e revela todos os inimigos do mapa.', cooldown: 30, kind: 'judgement', power: 30, duration: 6 },
  },
  kael: {
    name: 'Kael Rhun', title: 'Lâmina do Vazio', classes: ['Boss Killer', 'DPS'], rarity: 'epic',
    color: '#ff5c7a', cost: 350,
    story: 'Exilado de uma dimensão que já não existe. Corta apenas o que foi marcado para cair.',
    passive: '+60% de dano contra marcados e +40% contra chefes. Não alcança voadores.',
    stats: { ...BASE, damage: 45, rate: 0.9, range: 135, critChance: 0.15, critDamage: 2, armorPen: 0.25, bossDamage: 0.4, projectileSpeed: 0, damageType: 'physical', element: 'shadow', air: false, vsMarked: 0.6 },
    upgrades: [
      { name: 'Fio Gêmeo', desc: '+45% de dano.', mul: { damage: 1.45 } },
    ],
    branches: {
      a: { name: 'Executor', desc: 'Elimina marcados abaixo de 20% de vida (menos chefes).', set: { execute: 0.2 } },
      b: { name: 'Caçador de Titãs', desc: '+120% contra chefes e ignora 70% da armadura.', set: { bossDamage: 1.2, armorPen: 0.7 } },
    },
    ult: { name: 'Forma Eclipse', desc: 'Transforma-se por 8s: dano x1,5 e cadência x2.', cooldown: 35, kind: 'form', duration: 8, form: { damage: 1.5, rate: 2 } },
  },
  nyx: {
    name: 'Nyx Orra', title: 'Tecelã de Ecos', classes: ['AOE', 'Debuffer'], rarity: 'legendary',
    color: '#b487ff', cost: 300,
    story: 'Escuta os ecos entre dimensões e os devolve mais altos.',
    passive: 'Atingir um marcado espalha a Marca e o dano aos inimigos próximos.',
    stats: { ...BASE, damage: 18, rate: 0.9, range: 150, damageType: 'magic', element: 'shadow', spread: 70, echo: 0.4 },
    upgrades: [
      { name: 'Eco Longo', desc: '+alcance do eco e +25% de dano.', mul: { spread: 1.4, damage: 1.25 } },
    ],
    branches: {
      a: { name: 'Ressonância', desc: 'O eco causa 100% do dano.', set: { echo: 1 } },
      b: { name: 'Teia do Vazio', desc: 'O eco também reduz 35% da velocidade.', set: { slow: 0.35 } },
    },
    ult: { name: 'Colapso de Ecos', desc: 'Detona todas as Marcas do mapa.', cooldown: 35, kind: 'collapse', power: 300, weak: 40 },
  },
  brann: {
    name: 'Brann Ignar', title: 'Forja Viva', classes: ['AOE'], rarity: 'epic',
    color: '#ff8a3d', cost: 400,
    story: 'Ferreiro do Império das Chamas que nunca aprendeu a apagar o próprio fogo.',
    passive: 'Explosões queimam e impedem regeneração. Não alcança voadores.',
    stats: { ...BASE, damage: 30, rate: 0.6, range: 160, projectileSpeed: 380, damageType: 'magic', element: 'fire', air: false, splash: 55, burn: 8 },
    upgrades: [
      { name: 'Brasa Densa', desc: '+40% de dano.', mul: { damage: 1.4 } },
    ],
    branches: {
      a: { name: 'Inferno', desc: 'Queimadura 3x mais forte.', mul: { burn: 3 } },
      b: { name: 'Meteoro', desc: 'Explosão maior que atordoa.', mul: { splash: 1.5 }, set: { stunOnHit: 0.35 } },
    },
    ult: { name: 'Supernova', desc: 'Explosão enorme ao redor de Brann, inclusive no ar.', cooldown: 40, kind: 'supernova', power: 220, radius: 230 },
  },
  sora: {
    name: 'Sora Yuki', title: 'Regente do Inverno', classes: ['Control', 'Support'], rarity: 'rare',
    color: '#6fd6ff', cost: 300,
    story: 'Rege o frio como uma orquestra; nada se esconde no silêncio dela.',
    passive: 'Lentidão. No seu alcance revela invisíveis e acelera aliados em 15% (não acumula).',
    stats: { ...BASE, damage: 8, rate: 1.1, range: 145, damageType: 'magic', element: 'ice', slow: 0.35, detectAura: true, auraRate: 0.15 },
    upgrades: [
      { name: 'Geada Ampla', desc: '+alcance e lentidão de 45%.', mul: { range: 1.2 }, set: { slow: 0.45 } },
    ],
    branches: {
      a: { name: 'Zero Absoluto', desc: 'A cada 4 golpes, congela.', set: { freezeEvery: 4 } },
      b: { name: 'Maestrina', desc: 'Aura de cadência sobe para 35%.', set: { auraRate: 0.35 } },
    },
    ult: { name: 'Nevasca', desc: 'Congela todos por 3s e interrompe o chefe.', cooldown: 45, kind: 'blizzard', duration: 3 },
  },
};

export const UPGRADE_COST = [0.8, 1.5]; // multiplicador do custo base: nível 2 e nível 3

// weak: multiplicador por elemento (>1 fraqueza, <1 resistência)
export const ENEMIES = {
  rastejante: { name: 'Rastejante', category: 'basic', hp: 60, speed: 55, armor: 0, mres: 0, gold: 6, leak: 1, color: '#7bd17b', size: 13 },
  corredor: { name: 'Corredor', category: 'fast', hp: 45, speed: 115, armor: 0, mres: 0, gold: 6, leak: 1, color: '#e9e36a', size: 11 },
  couracado: { name: 'Couraçado', category: 'armored', hp: 200, speed: 38, armor: 150, mres: 0, gold: 14, leak: 3, color: '#9aa4b5', size: 17 },
  alado: { name: 'Alado', category: 'flying', hp: 70, speed: 62, armor: 0, mres: 0, gold: 9, leak: 2, color: '#8fe3d0', size: 13, flying: true, weak: { light: 1.4 } },
  regenerador: { name: 'Regenerador', category: 'regen', hp: 200, speed: 48, armor: 0, mres: 20, gold: 14, leak: 3, color: '#d96cc0', size: 15, regen: 22, weak: { fire: 1.5 } },
  espectro: { name: 'Espectro', category: 'invisible', hp: 100, speed: 65, armor: 0, mres: 0, gold: 12, leak: 2, color: '#cfd6ff', size: 13, invisible: true, weak: { light: 1.5, shadow: 0.6 } },
  volatil: { name: 'Volátil', category: 'explosive', hp: 120, speed: 60, armor: 0, mres: 0, gold: 10, leak: 3, color: '#ff6b4a', size: 14, explode: { radius: 85, stun: 1.8 }, weak: { fire: 0.6, ice: 1.4 } },
  cisao: { name: 'Cisão', category: 'splitter', hp: 160, speed: 48, armor: 0, mres: 0, gold: 8, leak: 3, color: '#58c6a0', size: 17, split: { into: 'fragmento', count: 3 } },
  fragmento: { name: 'Fragmento', category: 'child', hp: 45, speed: 80, armor: 0, mres: 0, gold: 2, leak: 1, color: '#9df0cd', size: 9 },
  invocador: { name: 'Invocador', category: 'summoner', hp: 320, speed: 34, armor: 20, mres: 40, gold: 22, leak: 5, color: '#c58cff', size: 17, summon: { enemy: 'rastejante', every: 3 } },
  elite: { name: 'Colosso', category: 'elite', hp: 800, speed: 38, armor: 80, mres: 60, gold: 40, leak: 10, color: '#ffb347', size: 21, immune: ['stun', 'freeze'], slowResist: 0.5 },
  devorador: {
    name: 'Devorador do Véu', category: 'boss', hp: 10000, speed: 20, armor: 60, mres: 60, gold: 300, leak: 40, color: '#ff3d81', size: 34,
    boss: true, immune: ['stun', 'freeze'], slowResist: 0.7, noScale: true,
    roar: { every: 8, cast: 2, radius: 135, stun: 2.5 },
    shield: { hits: 45, every: 14, damageTaken: 0.1, at: 0.66 },
    fury: { at: 0.33, speed: 1.5, every: 7, summons: ['espectro', 'espectro', 'alado', 'alado'] },
  },
};

const w = (enemy, count, gap, delay = 0) => ({ enemy, count, gap, delay });

export const WAVES = [
  [w('rastejante', 8, 0.9)],
  [w('rastejante', 10, 0.8), w('corredor', 4, 0.6, 5)],
  [w('corredor', 14, 0.45), w('rastejante', 8, 0.7, 2)],
  [w('couracado', 4, 2), w('rastejante', 10, 0.6, 3)],
  [w('alado', 9, 0.9), w('rastejante', 10, 0.7)],
  [w('volatil', 7, 1.3), w('corredor', 10, 0.5, 4)],
  [w('regenerador', 7, 1.4), w('couracado', 4, 2, 4)],
  [w('espectro', 9, 1), w('rastejante', 12, 0.5)],
  [w('cisao', 8, 1.2), w('alado', 10, 0.8, 4)],
  [w('invocador', 3, 4), w('couracado', 6, 1.6, 2)],
  [w('elite', 2, 6), w('corredor', 18, 0.4, 3)],
  [w('espectro', 10, 0.9), w('alado', 12, 0.7, 3), w('regenerador', 5, 1.5, 6)],
  [w('cisao', 10, 1), w('volatil', 8, 1.2, 4), w('couracado', 7, 1.4, 8)],
  [w('elite', 3, 5), w('invocador', 3, 4, 3), w('espectro', 10, 0.8, 8)],
  [w('devorador', 1, 1), w('rastejante', 12, 0.8, 4), w('alado', 8, 1, 14)],
];

export const WAVE_HINTS = {
  4: 'Couraçados: dano físico quase não passa. Use magia ou Marca Profunda.',
  5: 'Alados voam em linha reta (rota tracejada). Kael e Brann não alcançam.',
  6: 'Voláteis atordoam quem estiver perto quando morrem.',
  7: 'Regeneradores: queimadura bloqueia a cura.',
  8: 'Espectros são invisíveis: Sora revela, Marca revela.',
  9: 'Cisões se dividem em três. Dano em área ajuda.',
  10: 'Invocadores criam lacaios. Foque neles (prioridade "Mais forte").',
  11: 'Colossos são imunes a congelamento e atordoamento.',
  15: 'CHEFE: o Grito atordoa quem está perto; o Escudo cai com muitos golpes rápidos; na Fúria chegam invisíveis.',
};

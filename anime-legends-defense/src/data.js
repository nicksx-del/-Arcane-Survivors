// Balanceamento de heróis e inimigos (fases em stages.js, economia em meta.js). A simulação não tem números mágicos de conteúdo.

export { STAGES } from './stages.js';

export const CONFIG = {
  core: 40,
  sellRefund: 0.7,
  maxCopies: 2,
  markBonus: 0.1,
  hpPerWave: 0.12,
  waveBonus: (wave) => 100 + 18 * wave,
  towerRadius: 22,
  pathHalfWidth: 22,
  starDamage: 0.05, // por estrela de repetido
};

export const LIMITS = { rate: 4, critChance: 0.75, critDamage: 3, armorPen: 0.8, range: 320, cdr: 0.4, statusChance: 1 };

export const PRIORITIES = ['first', 'last', 'strongest', 'weakest', 'boss', 'closest', 'highestHp'];

export const MAP = { width: 960, height: 540 };

const BASE = {
  critChance: 0.05, critDamage: 1.5, armorPen: 0, projectileSpeed: 600, elementDamage: 0,
  bossDamage: 0, cdr: 0, statusChance: 1, air: true, detect: false,
};

export const TOWERS = {
  lilith: {
    name: 'Lilith', title: 'Demônio das Correntes', classes: ['Debuffer'], rarity: 'legendary',
    color: '#ff4f9a', cost: 250,
    stats: { ...BASE, damage: 18, rate: 1.4, range: 170, damageType: 'physical', element: 'shadow', mark: 4 },
    upgrades: [
      { name: 'Olhar Infernal', desc: '+30% cadência e passa a enxergar invisíveis.', mul: { rate: 1.3 }, set: { detect: true } },
    ],
    branches: {
      a: { name: 'Marca Profunda', desc: 'A marca corrói 50% da armadura.', set: { shred: 0.5 } },
      b: { name: 'Correntes Triplas', desc: 'Atinge 3 alvos por vez.', set: { targets: 3 } },
    },
    ult: { name: 'Pacto Carmesim', desc: 'Marca e revela todos os inimigos do mapa.', cooldown: 30, kind: 'judgement', power: 30, duration: 6 },
  },
  kaito: {
    name: 'Kaito', title: 'Lâmina Carmesim', classes: ['DPS', 'Boss Killer'], rarity: 'legendary',
    color: '#ff3b4e', cost: 350,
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
  haru: {
    name: 'Haru', title: 'Voz do Além', classes: ['Invocador', 'AOE'], rarity: 'mythic',
    color: '#8fb8ff', cost: 300,
    stats: { ...BASE, damage: 18, rate: 0.9, range: 150, damageType: 'magic', element: 'shadow', spread: 70, echo: 0.4 },
    upgrades: [
      { name: 'Matilha', desc: 'A raposa salta mais longe e causa +25% de dano.', mul: { spread: 1.4, damage: 1.25 } },
    ],
    branches: {
      a: { name: 'Presas Gêmeas', desc: 'O salto causa 100% do dano.', set: { echo: 1 } },
      b: { name: 'Sopro do Além', desc: 'O salto também reduz 35% da velocidade.', set: { slow: 0.35 } },
    },
    ult: { name: 'Raposa Ancestral', desc: 'Detona todas as Marcas do mapa.', cooldown: 35, kind: 'collapse', power: 300, weak: 40 },
  },
  ryuji: {
    name: 'Ryuji', title: 'Punho em Chamas', classes: ['AOE'], rarity: 'legendary',
    color: '#ff9a2e', cost: 400,
    stats: { ...BASE, damage: 30, rate: 0.6, range: 160, projectileSpeed: 380, damageType: 'magic', element: 'fire', air: false, splash: 55, burn: 8 },
    upgrades: [
      { name: 'Brasa Densa', desc: '+40% de dano.', mul: { damage: 1.4 } },
    ],
    branches: {
      a: { name: 'Inferno', desc: 'Queimadura 3x mais forte.', mul: { burn: 3 } },
      b: { name: 'Meteoro', desc: 'Explosão maior que atordoa.', mul: { splash: 1.5 }, set: { stunOnHit: 0.35 } },
    },
    ult: { name: 'Supernova', desc: 'Explosão enorme ao redor de Ryuji, inclusive no ar.', cooldown: 40, kind: 'supernova', power: 220, radius: 230 },
  },
  sora: {
    name: 'Sora', title: 'Assassino do Gelo', classes: ['Controle'], rarity: 'epic',
    color: '#6fd6ff', cost: 300,
    stats: { ...BASE, damage: 14, rate: 1.1, range: 145, damageType: 'magic', element: 'ice', slow: 0.35, detect: true },
    upgrades: [
      { name: 'Geada Ampla', desc: '+alcance e lentidão de 45%.', mul: { range: 1.2 }, set: { slow: 0.45 } },
    ],
    branches: {
      a: { name: 'Zero Absoluto', desc: 'A cada 4 golpes, congela.', set: { freezeEvery: 4 } },
      b: { name: 'Lâmina Tripla', desc: 'Atinge 3 alvos por vez.', set: { targets: 3 } },
    },
    ult: { name: 'Nevasca', desc: 'Congela todos por 3s e interrompe o chefe.', cooldown: 45, kind: 'blizzard', duration: 3 },
  },
  mizuki: {
    name: 'Mizuki', title: 'Maga da Esperança', classes: ['Suporte'], rarity: 'epic',
    color: '#c06bff', cost: 300,
    stats: { ...BASE, damage: 12, rate: 1, range: 165, damageType: 'magic', element: 'light', detectAura: true, auraRate: 0.15 },
    upgrades: [
      { name: 'Círculo Amplo', desc: '+20% de alcance e aura de 20%.', mul: { range: 1.2 }, set: { auraRate: 0.2 } },
    ],
    branches: {
      a: { name: 'Orbes Gêmeos', desc: 'Atinge 2 alvos e causa o dobro do dano.', mul: { damage: 2 }, set: { targets: 2 } },
      b: { name: 'Canto de Guerra', desc: 'Aura de cadência sobe para 35%.', set: { auraRate: 0.35 } },
    },
    ult: { name: 'Bênção de Cristal', desc: 'Todos os aliados: +30% de dano e cadência por 8s, e fim do atordoamento.', cooldown: 40, kind: 'blessing', duration: 8, buff: { damage: 1.3, rate: 1.3 } },
  },
  rin: {
    name: 'Rin', title: 'Ceifador Sombrio', classes: ['DPS'], rarity: 'epic', color: '#a24dff', cost: 320,
    stats: { ...BASE, damage: 25, rate: 1.5, range: 130, critChance: 0.3, critDamage: 2.2, armorPen: 0.2, projectileSpeed: 0, damageType: 'physical', element: 'shadow' },
    upgrades: [{ name: 'Lua Crescente', desc: '+35% de dano.', mul: { damage: 1.35 } }],
    branches: {
      a: { name: 'Golpe Final', desc: 'Elimina marcados abaixo de 15% de vida (menos chefes).', set: { execute: 0.15 } },
      b: { name: 'Olho da Noite', desc: 'Crítico sobe para 55%.', set: { critChance: 0.55 } },
    },
    ult: { name: 'Coração das Trevas', desc: 'Por 8s: dano x1,6 e cadência x1,8.', cooldown: 35, kind: 'form', duration: 8, form: { damage: 1.6, rate: 1.8 } },
  },
  miyu: {
    name: 'Miyu', title: 'Donzela Sagrada', classes: ['Suporte'], rarity: 'legendary', color: '#7fc4ff', cost: 380,
    stats: { ...BASE, damage: 16, rate: 1, range: 165, damageType: 'magic', element: 'light', auraDamage: 0.2, detectAura: true },
    upgrades: [{ name: 'Oração', desc: 'Aura de dano sobe para 25%.', set: { auraDamage: 0.25 } }],
    branches: {
      a: { name: 'Hino Veloz', desc: 'A aura também acelera em 15%.', set: { auraRate: 0.15 } },
      b: { name: 'Luz Plena', desc: 'Aura de dano sobe para 38%.', set: { auraDamage: 0.38 } },
    },
    ult: { name: 'Auréola', desc: 'Aliados: +50% de dano por 8s, fim do atordoamento e +2 de núcleo.', cooldown: 42, kind: 'blessing', duration: 8, buff: { damage: 1.5, rate: 1.1 }, heal: 2 },
  },
  kurohime: {
    name: 'Kurohime', title: 'Princesa da Maldição', classes: ['Controle'], rarity: 'legendary', color: '#ff2f62', cost: 360,
    stats: { ...BASE, damage: 20, rate: 1, range: 150, damageType: 'magic', element: 'shadow', slow: 0.3, stunOnHit: 0.25 },
    upgrades: [{ name: 'Correntes Gêmeas', desc: 'Atinge 2 alvos por vez.', set: { targets: 2 } }],
    branches: {
      a: { name: 'Grilhões', desc: 'O atordoamento dobra.', set: { stunOnHit: 0.5 } },
      b: { name: 'Estigma', desc: 'Golpes aplicam Marca.', set: { mark: 3 } },
    },
    ult: { name: 'Selo Maldito', desc: 'Prende todos por 2,5s e aplica Marca.', cooldown: 42, kind: 'nova', power: 60, status: { stun: [2.5], mark: [8] } },
  },
  dante: {
    name: 'Dante', title: 'Senhor dos Elementos', classes: ['AOE'], rarity: 'mythic', color: '#ff7a1f', cost: 480,
    stats: { ...BASE, damage: 34, rate: 0.75, range: 165, projectileSpeed: 420, damageType: 'magic', element: 'fire', splash: 60, burn: 10 },
    upgrades: [{ name: 'Chama Viva', desc: '+35% de dano.', mul: { damage: 1.35 } }],
    branches: {
      a: { name: 'Fogo Eterno', desc: 'Queimadura 2,5x mais forte.', mul: { burn: 2.5 } },
      b: { name: 'Quatro Elementos', desc: 'Explosões também reduzem 30% da velocidade e atordoam.', set: { slow: 0.3, stunOnHit: 0.25 } },
    },
    ult: { name: 'Cataclismo', desc: 'Fogo em todo o mapa: dano alto e queimadura por 6s.', cooldown: 42, kind: 'nova', power: 260, status: { burn: [6, 30] } },
  },
  shirogane: {
    name: 'Shirogane', title: 'Estrategista', classes: ['Suporte'], rarity: 'epic', color: '#5aa9ff', cost: 320,
    stats: { ...BASE, damage: 15, rate: 1, range: 170, damageType: 'magic', element: 'light', auraRange: 0.15, detect: true },
    upgrades: [{ name: 'Leitura de Campo', desc: 'Aura de alcance sobe para 22%.', set: { auraRange: 0.22 } }],
    branches: {
      a: { name: 'Ponto Fraco', desc: 'Golpes aplicam Marca.', set: { mark: 4 } },
      b: { name: 'Formação', desc: 'A aura também dá +12% de dano.', set: { auraDamage: 0.12 } },
    },
    ult: { name: 'Plano Perfeito', desc: 'Aliados: +50% de cadência por 7s, e fim do atordoamento.', cooldown: 40, kind: 'blessing', duration: 7, buff: { damage: 1.1, rate: 1.5 } },
  },
  yuna: {
    name: 'Yuna', title: 'Lança do Dragão', classes: ['DPS'], rarity: 'legendary', color: '#ffc94d', cost: 420,
    stats: { ...BASE, damage: 40, rate: 1.1, range: 155, armorPen: 0.35, damageType: 'physical', element: 'light', targets: 2, vsMarked: 0.4 },
    upgrades: [{ name: 'Escamas Douradas', desc: '+40% de dano.', mul: { damage: 1.4 } }],
    branches: {
      a: { name: 'Voo do Dragão', desc: 'Atinge 4 alvos por vez.', set: { targets: 4 } },
      b: { name: 'Presa Única', desc: '+140% de dano em chefes e crítico de 35%.', set: { bossDamage: 1.4, critChance: 0.35 } },
    },
    ult: { name: 'Dragão Dourado', desc: 'O dragão atravessa o mapa e fere todos.', cooldown: 40, kind: 'nova', power: 320 },
  },
  ren: {
    name: 'Ren', title: 'Lâmina do Vento', classes: ['DPS'], rarity: 'rare', color: '#3fe0a0', cost: 220,
    stats: { ...BASE, damage: 14, rate: 1.6, range: 140, damageType: 'physical', element: 'wind', targets: 2 },
    upgrades: [{ name: 'Corrente de Ar', desc: '+30% de cadência.', mul: { rate: 1.3 } }],
    branches: {
      a: { name: 'Ciclone', desc: 'Atinge 4 alvos por vez.', set: { targets: 4 } },
      b: { name: 'Corte Limpo', desc: '+60% de dano e ignora 40% da armadura.', mul: { damage: 1.6 }, set: { armorPen: 0.4 } },
    },
    ult: { name: 'Vendaval', desc: 'Empurra todos os inimigos para trás (menos chefes).', cooldown: 38, kind: 'nova', power: 40, push: 90 },
  },
  marina: {
    name: 'Sora das Marés', title: 'Dançarina das Águas', classes: ['AOE'], rarity: 'epic', color: '#4aa8ff', cost: 350,
    stats: { ...BASE, damage: 21, rate: 0.8, range: 155, projectileSpeed: 420, damageType: 'magic', element: 'water', splash: 50, slow: 0.2 },
    upgrades: [{ name: 'Correnteza', desc: '+35% de dano.', mul: { damage: 1.35 } }],
    branches: {
      a: { name: 'Tsunami', desc: 'Explosão 50% maior.', mul: { splash: 1.5 } },
      b: { name: 'Águas Profundas', desc: 'Lentidão sobe para 40%.', set: { slow: 0.4 } },
    },
    ult: { name: 'Maré Alta', desc: 'Dano em todos e arrasta os inimigos para trás (menos chefes).', cooldown: 42, kind: 'nova', power: 100, push: 110 },
  },
  kaizen: {
    name: 'Kaizen', title: 'Punho da Terra', classes: ['DPS', 'Boss Killer'], rarity: 'legendary', color: '#d99a55', cost: 400,
    stats: { ...BASE, damage: 105, rate: 0.5, range: 135, bossDamage: 1, armorPen: 0.4, projectileSpeed: 0, damageType: 'physical', element: 'earth', air: false, vsMarked: 0.4 },
    upgrades: [{ name: 'Pele de Pedra', desc: '+40% de dano.', mul: { damage: 1.4 } }],
    branches: {
      a: { name: 'Quebra-Titãs', desc: '+180% de dano em chefes.', set: { bossDamage: 1.8 } },
      b: { name: 'Tremor', desc: 'O golpe explode e atordoa.', set: { splash: 50, stunOnHit: 0.4 } },
    },
    ult: { name: 'Ruptura', desc: 'Impacto ao redor de Kaizen: dano enorme e atordoa por 2s.', cooldown: 38, kind: 'nova', power: 400, radius: 200, status: { stun: [2] } },
  },
  celeste: {
    name: 'Haru Celestial', title: 'Voz do Paraíso', classes: ['Invocador'], rarity: 'mythic', color: '#ffd98a', cost: 460,
    stats: { ...BASE, damage: 24, rate: 1.1, range: 170, damageType: 'magic', element: 'light', targets: 3, detect: true },
    upgrades: [{ name: 'Quarta Asa', desc: 'Invoca mais uma asa: 4 alvos por vez.', set: { targets: 4 } }],
    branches: {
      a: { name: 'Asas de Luz', desc: '+60% de dano.', mul: { damage: 1.6 } },
      b: { name: 'Julgamento', desc: 'As asas aplicam Marca.', set: { mark: 3 } },
    },
    ult: { name: 'Coro Celestial', desc: 'Fere, marca e revela todos os inimigos.', cooldown: 38, kind: 'nova', power: 200, status: { mark: [7] } },
  },
  takeshi: {
    name: 'Takeshi', title: 'Fúria Rubra', classes: ['Debuffer'], rarity: 'rare', color: '#ff4a35', cost: 220,
    stats: { ...BASE, damage: 13, rate: 1.2, range: 150, damageType: 'magic', element: 'fire', burn: 6, shred: 0.25 },
    upgrades: [{ name: 'Brasas', desc: 'Queimadura 60% mais forte.', mul: { burn: 1.6 } }],
    branches: {
      a: { name: 'Derreter', desc: 'Corrói 55% da armadura.', set: { shred: 0.55 } },
      b: { name: 'Rastro de Fogo', desc: 'Atinge 3 alvos por vez.', set: { targets: 3 } },
    },
    ult: { name: 'Ira Rubra', desc: 'Queima todos e corrói 60% da armadura por 8s.', cooldown: 36, kind: 'nova', power: 40, status: { burn: [5, 20], shred: [8, 0.6] } },
  },
  meiko: {
    name: 'Meiko', title: 'Flor de Gelo', classes: ['Controle'], rarity: 'epic', color: '#8fdcff', cost: 320,
    stats: { ...BASE, damage: 16, rate: 1, range: 145, damageType: 'magic', element: 'ice', slow: 0.2, freezeEvery: 5 },
    upgrades: [{ name: 'Inverno', desc: '+15% de alcance e congela a cada 4 golpes.', mul: { range: 1.15 }, set: { freezeEvery: 4 } }],
    branches: {
      a: { name: 'Gelo Eterno', desc: 'Congela a cada 3 golpes.', set: { freezeEvery: 3 } },
      b: { name: 'Estilhaços', desc: 'O golpe explode e o congelamento pega em área.', set: { splash: 45 } },
    },
    ult: { name: 'Jardim de Gelo', desc: 'Congela todos por 2,5s e interrompe o chefe.', cooldown: 40, kind: 'blizzard', duration: 2.5 },
  },
  daichi: {
    name: 'Daichi', title: 'Guardião da Aurora', classes: ['Suporte'], rarity: 'legendary', color: '#ffd35c', cost: 360,
    stats: { ...BASE, damage: 20, rate: 1.2, range: 160, damageType: 'magic', element: 'light', auraCharge: 0.25 },
    upgrades: [{ name: 'Estrela-Guia', desc: 'Supremas próximas carregam 40% mais rápido.', set: { auraCharge: 0.4 } }],
    branches: {
      a: { name: 'Ritmo', desc: 'A aura também acelera em 12%.', set: { auraRate: 0.12 } },
      b: { name: 'Raio de Sol', desc: 'Dano x2,2 e +50% em chefes.', mul: { damage: 2.2 }, set: { bossDamage: 0.5 } },
    },
    ult: { name: 'Aurora', desc: 'Aliados: +25% de dano e cadência por 10s, e fim do atordoamento.', cooldown: 42, kind: 'blessing', duration: 10, buff: { damage: 1.25, rate: 1.25 } },
  },
  despertar: {
    name: 'O Despertar', title: 'Aquele que rompeu as correntes', classes: ['DPS'], rarity: 'secret', color: '#8b3dff', cost: 520,
    stats: { ...BASE, damage: 66, rate: 1.05, range: 150, critChance: 0.2, critDamage: 2, armorPen: 0.4, projectileSpeed: 0, damageType: 'physical', element: 'shadow', vsMarked: 0.6, detect: true },
    upgrades: [{ name: 'Elo Partido', desc: '+40% de dano.', mul: { damage: 1.4 } }],
    branches: {
      a: { name: 'Fome', desc: 'Elimina marcados abaixo de 25% de vida (menos chefes).', set: { execute: 0.25 } },
      b: { name: 'Regicida', desc: '+130% de dano em chefes.', set: { bossDamage: 1.3 } },
    },
    ult: { name: 'Sem Correntes', desc: 'Por 10s: dano x1,8 e cadência x1,8.', cooldown: 42, kind: 'form', duration: 10, form: { damage: 1.8, rate: 1.8 } },
  },
  vazio: {
    name: 'O Vazio', title: 'O fim de toda luz', classes: ['Debuffer'], rarity: 'secret', color: '#7a4dff', cost: 500,
    stats: { ...BASE, damage: 24, rate: 0.9, range: 165, projectileSpeed: 420, damageType: 'magic', element: 'shadow', splash: 55, slow: 0.2, mark: 4, shred: 0.3 },
    upgrades: [{ name: 'Gravidade', desc: '+30% de dano e +10% de alcance.', mul: { damage: 1.3, range: 1.1 } }],
    branches: {
      a: { name: 'Erosão', desc: 'Corrói 60% da armadura.', set: { shred: 0.6 } },
      b: { name: 'Colapso Lento', desc: 'Lentidão sobe para 40%.', set: { slow: 0.4 } },
    },
    ult: { name: 'Horizonte de Eventos', desc: 'Puxa todos para trás, marca e silencia por 8s (chefes só são marcados).', cooldown: 45, kind: 'nova', power: 120, push: 160, status: { mark: [8], silence: [8] } },
  },
  deusa: {
    name: 'A Deusa', title: 'Primeira luz', classes: ['Suporte'], rarity: 'secret', color: '#ffe9b0', cost: 500,
    stats: { ...BASE, damage: 20, rate: 1, range: 185, damageType: 'magic', element: 'light', auraRate: 0.15, auraDamage: 0.15, detectAura: true },
    upgrades: [{ name: 'Asas Abertas', desc: 'As duas auras sobem para 20%.', set: { auraRate: 0.2, auraDamage: 0.2 } }],
    branches: {
      a: { name: 'Véu Sagrado', desc: 'Aliados próximos não podem ser atordoados.', set: { ward: 1 } },
      b: { name: 'Raios Gêmeos', desc: 'Atinge 3 alvos com o dobro de dano.', mul: { damage: 2 }, set: { targets: 3 } },
    },
    ult: { name: 'Graça Divina', desc: 'Aliados: +40% de dano e +30% de cadência por 8s, e +5 de núcleo.', cooldown: 45, kind: 'blessing', duration: 8, buff: { damage: 1.4, rate: 1.3 }, heal: 5 },
  },
  dimensao: {
    name: 'Torre da Dimensão', title: 'Dano em área com controle', classes: ['AOE'], rarity: 'epic', color: '#b06bff', cost: 340,
    stats: { ...BASE, damage: 17, rate: 0.7, range: 150, projectileSpeed: 380, damageType: 'magic', element: 'shadow', splash: 60, slow: 0.3 },
    upgrades: [{ name: 'Portal Estável', desc: '+40% de dano.', mul: { damage: 1.4 } }],
    branches: {
      a: { name: 'Dobra Espacial', desc: 'Explosão 40% maior.', mul: { splash: 1.4 } },
      b: { name: 'Distorção', desc: 'Lentidão sobe para 45%.', set: { slow: 0.45 } },
    },
    ult: { name: 'Fenda Dimensional', desc: 'Devolve os inimigos para trás na rota (menos chefes).', cooldown: 45, kind: 'nova', push: 150 },
  },
  sombras: {
    name: 'Torre das Sombras', title: 'Causa dano e silencia', classes: ['Controle'], rarity: 'epic', color: '#7d3bff', cost: 300,
    stats: { ...BASE, damage: 24, rate: 1, range: 150, damageType: 'magic', element: 'shadow', silence: 3 },
    upgrades: [{ name: 'Eco Sombrio', desc: 'Atinge 2 alvos por vez.', set: { targets: 2 } }],
    branches: {
      a: { name: 'Mudez', desc: 'Também reduz 30% da velocidade.', set: { slow: 0.3 } },
      b: { name: 'Lança Negra', desc: '+90% de dano.', mul: { damage: 1.9 } },
    },
    ult: { name: 'Silêncio Absoluto', desc: 'Fere e silencia todos por 8s: sem cura nem invocação.', cooldown: 36, kind: 'nova', power: 120, status: { silence: [8] } },
  },
  sagrada: {
    name: 'Torre Sagrada', title: 'Cura e protege', classes: ['Suporte'], rarity: 'epic', color: '#ffe08a', cost: 320,
    stats: { ...BASE, damage: 12, rate: 0.9, range: 155, damageType: 'magic', element: 'light', ward: 1, coreHeal: 1 },
    upgrades: [{ name: 'Bênção Contínua', desc: 'Cura 2 de núcleo por onda e +15% de alcance.', mul: { range: 1.15 }, set: { coreHeal: 2 } }],
    branches: {
      a: { name: 'Guardiã', desc: 'Aliados próximos causam +15% de dano.', set: { auraDamage: 0.15 } },
      b: { name: 'Lança de Luz', desc: 'Dano x3.', mul: { damage: 3 } },
    },
    ult: { name: 'Santuário', desc: '+4 de núcleo, fim do atordoamento e +15% de dano aos aliados por 8s.', cooldown: 50, kind: 'blessing', duration: 8, buff: { damage: 1.15, rate: 1 }, heal: 4 },
  },
  gelo: {
    name: 'Torre de Gelo', title: 'Congela em área', classes: ['Controle'], rarity: 'epic', color: '#63d4ff', cost: 340,
    stats: { ...BASE, damage: 11, rate: 0.7, range: 145, projectileSpeed: 420, damageType: 'magic', element: 'ice', splash: 55, slow: 0.2, freezeEvery: 4 },
    upgrades: [{ name: 'Núcleo Glacial', desc: '+30% de cadência.', mul: { rate: 1.3 } }],
    branches: {
      a: { name: 'Era do Gelo', desc: 'Congela a cada 3 golpes.', set: { freezeEvery: 3 } },
      b: { name: 'Estalactites', desc: 'Dano x2,2.', mul: { damage: 2.2 } },
    },
    ult: { name: 'Glaciação', desc: 'Congela todos por 2,5s e interrompe o chefe.', cooldown: 45, kind: 'blizzard', duration: 2.5 },
  },
  chamas: {
    name: 'Torre de Chamas', title: 'Queimadura contínua', classes: ['AOE'], rarity: 'epic', color: '#ff5a2b', cost: 320,
    stats: { ...BASE, damage: 11, rate: 1, range: 135, projectileSpeed: 420, damageType: 'magic', element: 'fire', splash: 45, burn: 14 },
    upgrades: [{ name: 'Fole', desc: 'Queimadura 50% mais forte.', mul: { burn: 1.5 } }],
    branches: {
      a: { name: 'Fornalha', desc: 'Queimadura dobra.', mul: { burn: 2 } },
      b: { name: 'Lava', desc: 'Corrói 35% da armadura e reduz 20% da velocidade.', set: { shred: 0.35, slow: 0.2 } },
    },
    ult: { name: 'Erupção', desc: 'Queima todos os inimigos por 6s.', cooldown: 38, kind: 'nova', power: 60, status: { burn: [6, 35] } },
  },
  caos: {
    name: 'Torre do Caos', title: 'Invoca clones', classes: ['Invocador'], rarity: 'epic', color: '#9a5bff', cost: 360,
    stats: { ...BASE, damage: 17, rate: 1, range: 150, damageType: 'magic', element: 'shadow', targets: 3 },
    upgrades: [{ name: 'Quarto Clone', desc: 'Ataca 4 alvos por vez.', set: { targets: 4 } }],
    branches: {
      a: { name: 'Legião', desc: 'Ataca 6 alvos por vez.', set: { targets: 6 } },
      b: { name: 'Clones Furiosos', desc: '+60% de cadência.', mul: { rate: 1.6 } },
    },
    ult: { name: 'Multidão', desc: 'Por 8s: o dobro de clones e cadência x1,5.', cooldown: 40, kind: 'form', duration: 8, form: { targets: 2, rate: 1.5 } },
  },
};

export const UPGRADE_COST = [0.8, 1.5]; // multiplicador do custo base: nível 2 e nível 3

const BOSS = {
  name: 'Devorador do Véu', category: 'boss', hp: 10000, speed: 20, armor: 60, mres: 60, gold: 300, leak: 40, color: '#ff3d81', size: 34,
  boss: true, tip: 'CHEFE: o Grito atordoa quem está perto; o Escudo cai com muitos golpes rápidos; na Fúria chegam reforços.', immune: ['stun', 'freeze', 'silence'], slowResist: 0.7, noScale: true,
  roar: { every: 8, cast: 2, radius: 135, stun: 2.5 },
  shield: { hits: 45, every: 14, damageTaken: 0.1, at: 0.66 },
  fury: { at: 0.33, speed: 1.5, every: 7, summons: ['espectro', 'espectro', 'alado', 'alado'] },
};

// weak: multiplicador por elemento (>1 fraqueza, <1 resistência)
export const ENEMIES = {
  rastejante: { name: 'Rastejante', category: 'basic', hp: 60, speed: 55, armor: 0, mres: 0, gold: 6, leak: 1, color: '#7bd17b', size: 13 },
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
  devorador: BOSS,
  glacial: { ...BOSS, name: 'Rainha Glacial', color: '#6fc8ff', armor: 90, weak: { fire: 1.3, ice: 0.5 }, fury: { ...BOSS.fury, summons: ['couracado', 'alado', 'alado'] } },
  fornalha: { ...BOSS, name: 'Coração da Fornalha', color: '#ff6a2b', speed: 24, weak: { water: 1.3, ice: 1.2, fire: 0.5 }, fury: { ...BOSS.fury, summons: ['volatil', 'corredor', 'corredor'] } },
  ceifador: { ...BOSS, name: 'Ceifador do Bosque', color: '#8f5bff', weak: { light: 1.3, shadow: 0.85 }, fury: { ...BOSS.fury, summons: ['espectro', 'espectro', 'espectro'] } },
  serafim: { ...BOSS, name: 'Serafim Caído', color: '#ffd76b', weak: { shadow: 1.2, light: 0.6 }, fury: { ...BOSS.fury, summons: ['alado', 'alado', 'alado'] } },
  caotico: { ...BOSS, name: 'Arauto do Caos', color: '#ff3dcb', armor: 90, mres: 90, fury: { ...BOSS.fury, summons: ['espectro', 'volatil', 'alado', 'corredor'] } },
};

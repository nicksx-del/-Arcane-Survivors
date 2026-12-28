// Heróis e torres. Cada um tem uma especialidade (job) só dele e três caminhos de 4 níveis:
// 1 Dano, 2 Especialidade, 3 Apoio. As descrições das melhorias são geradas dos números (sheet.js).
const BASE = {
  critChance: 0.05, critDamage: 1.5, armorPen: 0, projectileSpeed: 600, elementDamage: 0,
  bossDamage: 0, cdr: 0, statusChance: 1, air: true, detect: false,
};
const physical = (element, stats) => ({ ...BASE, damageType: 'physical', element, ...stats });
const magic = (element, stats) => ({ ...BASE, damageType: 'magic', element, ...stats });
// melhoria: nome, multiplica, define
const u = (name, mul, set) => ({ name, mul, set });

export const TOWERS = {
  // Dano: um alvo, cada um bom contra um tipo de inimigo
  kaito: {
    name: 'Kaito', title: 'Lâmina Carmesim', role: 'DPS', rarity: 'legendary', color: '#ff3b4e', cost: 350,
    job: ['Caça chefes', 'Dano extra em chefes e em alvos marcados', 'boss'],
    stats: physical('shadow', { damage: 45, rate: 0.9, range: 135, critChance: 0.15, critDamage: 2, armorPen: 0.25, bossDamage: 0.4, projectileSpeed: 0, air: false, vsMarked: 0.6 }),
    paths: [
      [u('Fio Gêmeo', { damage: 1.3 }), u('Mão Veloz', { rate: 1.25 }), u('Lâmina Eclipse', { damage: 1.6 }, { critChance: 0.3 }), u('Mil Cortes', { damage: 1.5, rate: 1.5 }, { targets: 2 })],
      [u('Ponto Fraco', null, { armorPen: 0.5 }), u('Caçador', null, { bossDamage: 0.8 }), u('Caçador de Titãs', { damage: 1.3 }, { bossDamage: 1.5, armorPen: 0.7 }), u('Fim dos Deuses', { damage: 1.5 }, { bossDamage: 2.6 })],
      [u('Passo Longo', { range: 1.15 }), u('Salto Lunar', null, { air: true }), u('Olho Rubro', { range: 1.1 }, { detect: true, cdr: 0.2 }), u('Líder da Caçada', { range: 1.1 }, { auraDamage: 0.2, cdr: 0.35 })],
    ],
    ult: { name: 'Forma Eclipse', desc: 'Transforma-se por 8s: dano x1,5 e cadência x2.', cooldown: 35, kind: 'form', duration: 8, form: { damage: 1.5, rate: 2 } },
  },
  rin: {
    name: 'Rin', title: 'Ceifador Sombrio', role: 'DPS', rarity: 'epic', color: '#a24dff', cost: 320,
    job: ['Finaliza', 'Elimina na hora quem está com pouca vida', 'reap'],
    stats: physical('shadow', { damage: 25, rate: 1.5, range: 130, critChance: 0.3, critDamage: 2.2, armorPen: 0.2, projectileSpeed: 0, reap: 0.12 }),
    paths: [
      [u('Lua Crescente', { damage: 1.3 }), u('Sombra Ágil', { rate: 1.25 }), u('Olho da Noite', { damage: 1.4 }, { critChance: 0.55 }), u('Lua de Sangue', { damage: 1.7 }, { critChance: 0.7, critDamage: 3 })],
      [u('Foice Afiada', null, { reap: 0.17 }), u('Sentença', null, { reap: 0.22 }), u('Colheita', null, { reap: 0.3, targets: 2 }), u('Ceifa Total', { rate: 1.3 }, { reap: 0.42, targets: 4 })],
      [u('Passo Sombrio', { range: 1.2 }), u('Visão Noturna', null, { detect: true }), u('Presságio', { range: 1.15 }, { mark: 3 }), u('Medo da Morte', null, { slow: 0.4, auraRate: 0.15 })],
    ],
    ult: { name: 'Coração das Trevas', desc: 'Por 8s: dano x1,6 e cadência x1,8.', cooldown: 35, kind: 'form', duration: 8, form: { damage: 1.6, rate: 1.8 } },
  },
  yuna: {
    name: 'Yuna', title: 'Lança do Dragão', role: 'DPS', rarity: 'legendary', color: '#ffc94d', cost: 420,
    job: ['Perfura', 'A lança atravessa todos em linha reta', 'pierce'],
    stats: physical('light', { damage: 38, rate: 0.9, range: 170, armorPen: 0.35, projectileSpeed: 0, pierce: 15 }),
    paths: [
      [u('Escamas Douradas', { damage: 1.3 }), u('Investida', { rate: 1.25 }), u('Presa do Dragão', { damage: 1.5 }, { bossDamage: 0.6 }), u('Dragão Desperto', { damage: 1.7, rate: 1.2 }, { bossDamage: 1 })],
      [u('Ponta Larga', { pierce: 1.5 }), u('Fura-couraça', null, { armorPen: 0.7 }), u('Lança Solar', { pierce: 1.5, damage: 1.3, range: 1.2 }), u('Voo do Dragão', { pierce: 1.6, damage: 1.5, range: 1.3 })],
      [u('Olhar Alto', { range: 1.15 }), u('Luz do Dragão', null, { detect: true }), u('Rugido', null, { shred: 0.3 }), u('Bandeira Dourada', null, { auraDamage: 0.2, auraRange: 0.1 })],
    ],
    ult: { name: 'Dragão Dourado', desc: 'O dragão atravessa o mapa e fere todos.', cooldown: 40, kind: 'nova', power: 320 },
  },
  kaizen: {
    name: 'Kaizen', title: 'Punho da Terra', role: 'DPS', rarity: 'legendary', color: '#d99a55', cost: 360,
    job: ['Esmaga', 'Tira uma parte da vida máxima: ótimo contra os gigantes', 'crush'],
    stats: physical('earth', { damage: 110, rate: 0.6, range: 145, bossDamage: 0.6, armorPen: 0.5, projectileSpeed: 0, air: false, crush: 0.08 }),
    paths: [
      [u('Pele de Pedra', { damage: 1.35 }), u('Punhos Gêmeos', { rate: 1.3 }), u('Quebra-titãs', { damage: 1.5 }, { bossDamage: 1.4 }), u('Montanha Viva', { damage: 1.9, rate: 1.2 }, { bossDamage: 1.9 })],
      [u('Peso', null, { crush: 0.11 }), u('Rachadura', null, { shred: 0.3 }), u('Esmagar', { rate: 1.2 }, { crush: 0.18 }), u('Colapso', { rate: 1.3 }, { crush: 0.28 })],
      [u('Braço Longo', { range: 1.15 }), u('Tremor', null, { stunOnHit: 0.4 }), u('Terremoto', null, { splash: 60 }), u('Falha Sísmica', { splash: 1.6 }, { stunOnHit: 0.9 })],
    ],
    ult: { name: 'Ruptura', desc: 'Impacto ao redor de Kaizen: dano enorme e atordoa por 2s.', cooldown: 38, kind: 'nova', power: 400, radius: 200, status: { stun: [2] } },
  },
  celeste: {
    name: 'Haru Celestial', title: 'Voz do Paraíso', role: 'DPS', rarity: 'mythic', color: '#ffd98a', cost: 460,
    job: ['Antiaéreo', 'Caça voadores e enxerga invisíveis', 'air'],
    stats: magic('light', { damage: 24, rate: 1.1, range: 180, targets: 3, detect: true, vsAir: 0.8 }),
    paths: [
      [u('Penas Afiadas', { damage: 1.3 }), u('Bater de Asas', { rate: 1.25 }), u('Coral', { damage: 1.3 }, { targets: 5 }), u('Serafim', { damage: 1.7, rate: 1.2 }, { targets: 8 })],
      [u('Mira Celeste', null, { vsAir: 1.3 }), u('Rede de Luz', null, { slow: 0.25 }), u('Queda dos Céus', { damage: 1.25 }, { vsAir: 2.2 }), u('Dona do Céu', { damage: 1.5 }, { vsAir: 4, stunOnHit: 0.3 })],
      [u('Visão Ampla', { range: 1.15 }), u('Farol', null, { detectAura: true }), u('Julgamento', null, { mark: 4 }), u('Luz do Paraíso', { range: 1.2 }, { auraRate: 0.2 })],
    ],
    ult: { name: 'Coro Celestial', desc: 'Fere, marca e revela todos os inimigos.', cooldown: 38, kind: 'nova', power: 200, status: { mark: [7] } },
  },
  despertar: {
    name: 'O Despertar', title: 'Aquele que rompeu as correntes', role: 'DPS', rarity: 'secret', color: '#8b3dff', cost: 520,
    job: ['Embala', 'Cada golpe seguido no mesmo alvo dói mais', 'ramp'],
    stats: physical('shadow', { damage: 52, rate: 1.1, range: 150, critChance: 0.2, critDamage: 2, armorPen: 0.4, projectileSpeed: 0, detect: true, ramp: 0.08 }),
    paths: [
      [u('Elo Partido', { damage: 1.3 }), u('Impaciência', { rate: 1.25 }), u('Ira', { damage: 1.5 }, { critChance: 0.4 }), u('Ruína', { damage: 1.9, rate: 1.2 }, { critChance: 0.6 })],
      [u('Obsessão', null, { ramp: 0.12 }), u('Frenesi', { rate: 1.15 }, { ramp: 0.16 }), u('Regicida', null, { ramp: 0.28, bossDamage: 0.5 }), u('Sem Limites', { rate: 1.2 }, { ramp: 0.45, bossDamage: 1 })],
      [u('Alcance Sombrio', { range: 1.15 }), u('Corrente Solta', null, { slow: 0.25 }), u('Vontade', null, { ward: 1, cdr: 0.25 }), u('Libertador', { range: 1.15 }, { auraDamage: 0.25, cdr: 0.4 })],
    ],
    ult: { name: 'Sem Correntes', desc: 'Por 10s: dano e cadência x1,8, e os ataques de aliados próximos viram sombrios: ignoram toda armadura e resistência.', cooldown: 42, kind: 'form', duration: 10, rule: 'eclipse', form: { damage: 1.8, rate: 1.8 } },
  },

  // Área
  ryuji: {
    name: 'Ryuji', title: 'Punho em Chamas', role: 'AOE', rarity: 'legendary', color: '#ff9a2e', cost: 400,
    job: ['Explode', 'Explosões rápidas que pegam o grupo todo', 'splash'],
    stats: magic('fire', { damage: 30, rate: 0.6, range: 160, projectileSpeed: 380, air: false, splash: 55, burn: 8 }),
    paths: [
      [u('Punho Quente', { damage: 1.35 }), u('Sequência', { rate: 1.3 }), u('Soco Solar', { damage: 1.7 }), u('Sol Nascente', { damage: 2, rate: 1.25 })],
      [u('Pólvora', { splash: 1.25 }), u('Brasas', null, { burn: 18 }), u('Erupção', { splash: 1.35, damage: 1.3 }, { burn: 28 }), u('Big Bang', { splash: 1.5, damage: 1.6 }, { stunOnHit: 0.4, burn: 45 })],
      [u('Braço Forte', { range: 1.15 }), u('Fogo Antiaéreo', null, { air: true }), u('Clarão', { range: 1.1 }, { detect: true }), u('Calor da Batalha', null, { auraRate: 0.2, cdr: 0.3 })],
    ],
    ult: { name: 'Supernova', desc: 'Explosão enorme ao redor de Ryuji, inclusive no ar.', cooldown: 40, kind: 'supernova', power: 220, radius: 230 },
  },
  dante: {
    name: 'Dante', title: 'Senhor dos Elementos', role: 'AOE', rarity: 'mythic', color: '#ff7a1f', cost: 480,
    job: ['Bombardeia', 'Meteoros pesados que atordoam, quase no mapa todo', 'meteor'],
    stats: magic('fire', { damage: 60, rate: 0.36, range: 330, projectileSpeed: 420, splash: 70, stunOnHit: 0.25 }),
    paths: [
      [u('Rocha Densa', { damage: 1.35 }), u('Chuva Contínua', { rate: 1.3 }), u('Meteoro Duplo', { damage: 1.2 }, { targets: 2 }), u('Fim dos Tempos', { damage: 1.5, rate: 1.3 }, { targets: 4 })],
      [u('Cratera', { splash: 1.25 }), u('Impacto', null, { stunOnHit: 0.4 }), u('Cometa', { splash: 1.35, damage: 1.5 }), u('Extinção', { splash: 1.5, damage: 1.9 }, { stunOnHit: 0.8, crush: 0.05 })],
      [u('Vista do Trono', { range: 1.15 }), u('Olho do Caos', null, { detect: true }), u('Terra Queimada', null, { shred: 0.35 }), u('Imperador', null, { auraDamage: 0.25 })],
    ],
    ult: { name: 'Cataclismo', desc: 'Fogo em todo o mapa: dano alto e queimadura por 6s.', cooldown: 42, kind: 'nova', power: 260, status: { burn: [6, 30] } },
  },
  chamas: {
    name: 'Torre de Chamas', title: 'Queimadura contínua', role: 'AOE', rarity: 'epic', color: '#ff5a2b', cost: 320,
    job: ['Lava', 'Deixa poças de lava na estrada que ferem quem passa', 'pool'],
    stats: magic('fire', { damage: 20, rate: 0.55, range: 145, projectileSpeed: 420, air: false, pool: 4, poolRadius: 30 }),
    paths: [
      [u('Magma', { damage: 1.35 }), u('Fluxo', { rate: 1.3 }), u('Lava Branca', { damage: 1.8 }), u('Vulcão', { damage: 2, rate: 1.4 })],
      [u('Poça Funda', null, { pool: 6 }), u('Transbordar', { poolRadius: 1.3 }), u('Rio de Lava', { poolRadius: 1.3 }, { pool: 9 }), u('Mar de Fogo', { poolRadius: 1.35, damage: 1.5 }, { pool: 14 })],
      [u('Chaminé', { range: 1.2 }), u('Piche', null, { poolSlow: 0.25 }), u('Forja Quente', null, { auraDamage: 0.12 }), u('Forja Real', null, { auraDamage: 0.25, poolSlow: 0.45 })],
    ],
    ult: { name: 'Erupção', desc: 'Queima todos os inimigos por 6s.', cooldown: 38, kind: 'nova', power: 60, status: { burn: [6, 35] } },
  },

  // Enfraquecem
  lilith: {
    name: 'Lilith', title: 'Demônio das Correntes', role: 'Debuffer', rarity: 'legendary', color: '#ff4f9a', cost: 250,
    job: ['Marca', 'O alvo marcado sofre mais dano de todo o time', 'mark'],
    stats: physical('shadow', { damage: 18, rate: 1.4, range: 170, mark: 4, vsMarked: 0.25 }),
    paths: [
      [u('Elos Afiados', { damage: 1.35 }), u('Giro Infernal', { rate: 1.25 }), u('Correntes Triplas', null, { targets: 3 }), u('Dança das Correntes', { damage: 2, rate: 1.3 }, { targets: 5 })],
      [u('Marca Profunda', null, { markBonus: 0.2 }), u('Marca Corrosiva', null, { shred: 0.3 }), u('Condenação', null, { markBonus: 0.35, mark: 7 }), u('Sentença Final', null, { markBonus: 0.6, shred: 0.6 })],
      [u('Olhar Infernal', null, { detect: true }), u('Correntes Longas', { range: 1.2 }), u('Pacto', null, { auraCharge: 0.2 }), u('Juramento', { range: 1.15 }, { auraCharge: 0.4, auraRate: 0.15 })],
    ],
    ult: { name: 'Pacto Carmesim', desc: 'Marca e revela todos os inimigos do mapa.', cooldown: 30, kind: 'judgement', power: 30, duration: 6 },
  },
  takeshi: {
    name: 'Takeshi', title: 'Fúria Rubra', role: 'Debuffer', rarity: 'rare', color: '#ff4a35', cost: 220,
    job: ['Derrete armadura', 'Corrói a armadura para o dano físico passar', 'shred'],
    stats: magic('fire', { damage: 15, rate: 1.2, range: 150, shred: 0.35, burn: 6 }),
    paths: [
      [u('Fio em Brasa', { damage: 1.35 }), u('Golpe Rápido', { rate: 1.25 }), u('Lâmina Ardente', { damage: 1.5 }, { burn: 16 }), u('Inferno Rubro', { damage: 2, rate: 1.2 }, { burn: 40 })],
      [u('Metal Mole', null, { shred: 0.5 }), u('Respingo', null, { splash: 40 }), u('Derreter', { splash: 1.4 }, { shred: 0.7 }), u('Fusão', { splash: 1.5, damage: 1.5 }, { shred: 0.95 })],
      [u('Braço Longo', { range: 1.15 }), u('Chama Viva', null, { detect: true }), u('Provocar', null, { slow: 0.25 }), u('Espírito de Luta', null, { auraDamage: 0.2 })],
    ],
    ult: { name: 'Ira Rubra', desc: 'Queima todos e corrói 60% da armadura por 8s.', cooldown: 36, kind: 'nova', power: 40, status: { burn: [5, 20], shred: [8, 0.6] } },
  },
  marina: {
    name: 'Sora das Marés', title: 'Dançarina das Águas', role: 'Debuffer', rarity: 'epic', color: '#4aa8ff', cost: 330,
    job: ['Encharca', 'Molhados sofrem mais dano mágico', 'soak'],
    stats: magic('water', { damage: 18, rate: 0.85, range: 155, projectileSpeed: 420, splash: 50, soak: 0.2 }),
    paths: [
      [u('Correnteza', { damage: 1.35 }), u('Maré Viva', { rate: 1.25 }), u('Pressão', { damage: 1.7 }), u('Abismo', { damage: 2, rate: 1.3 })],
      [u('Encharcar', null, { soak: 0.3 }), u('Onda Larga', { splash: 1.3 }), u('Dilúvio', { splash: 1.2 }, { soak: 0.45 }), u('Tsunami', { splash: 1.4 }, { soak: 0.75, knock: 30 })],
      [u('Névoa', { range: 1.15 }), u('Lentidão', null, { slow: 0.2 }), u('Águas Claras', null, { detectAura: true }), u('Fonte da Vida', null, { slow: 0.4, coreHeal: 2 })],
    ],
    ult: { name: 'Maré Alta', desc: 'Dano em todos e arrasta os inimigos para trás (menos chefes).', cooldown: 42, kind: 'nova', power: 100, push: 110 },
  },

  // Controle: cada um segura os inimigos de um jeito
  sora: {
    name: 'Sora', title: 'Assassino do Gelo', role: 'Controle', rarity: 'epic', color: '#6fd6ff', cost: 300,
    job: ['Desacelera', 'Reduz a velocidade e enxerga invisíveis', 'slow'],
    stats: magic('ice', { damage: 14, rate: 1.1, range: 145, slow: 0.35, detect: true }),
    paths: [
      [u('Gelo Cortante', { damage: 1.4 }), u('Rajada', { rate: 1.25 }), u('Lanças de Gelo', { damage: 1.5 }, { targets: 2 }), u('Tempestade', { damage: 1.8, rate: 1.3 }, { targets: 4 })],
      [u('Frio Intenso', null, { slow: 0.45 }), u('Geada', null, { splash: 45 }), u('Inverno', { splash: 1.4 }, { slow: 0.6 }), u('Era do Gelo', { splash: 1.6 }, { slow: 0.75 })],
      [u('Vento Norte', { range: 1.2 }), u('Cristal Vigia', null, { detectAura: true }), u('Pele Gelada', null, { shred: 0.3 }), u('Guardião', { range: 1.15 }, { ward: 1, auraRate: 0.15 })],
    ],
    ult: { name: 'Nevasca', desc: 'Congela todos por 3s e interrompe o chefe.', cooldown: 45, kind: 'blizzard', duration: 3 },
  },
  meiko: {
    name: 'Meiko', title: 'Flor de Gelo', role: 'Controle', rarity: 'epic', color: '#8fdcff', cost: 280,
    job: ['Congela', 'A cada poucos golpes, o alvo vira gelo', 'freeze'],
    stats: magic('ice', { damage: 21, rate: 1.05, range: 150, freezeEvery: 4, freezeTime: 1.2, vsFrozen: 0.3 }),
    paths: [
      [u('Pétala Fria', { damage: 1.4 }), u('Dança', { rate: 1.25 }), u('Espinho', { damage: 1.7 }, { vsFrozen: 0.6 }), u('Estilhaçar', { damage: 1.7, rate: 1.2 }, { vsFrozen: 2 })],
      [u('Gelo Rápido', null, { freezeEvery: 3 }), u('Gelo Firme', null, { freezeTime: 1.8 }), u('Jardim', null, { splash: 55, freezeTime: 2 }), u('Zero Absoluto', { splash: 1.4 }, { freezeEvery: 2, freezeTime: 2.6 })],
      [u('Brisa', { range: 1.15 }), u('Orvalho', null, { slow: 0.2 }), u('Flor Guia', null, { detectAura: true }), u('Inverno Gentil', null, { auraRate: 0.2, slow: 0.35 })],
    ],
    ult: { name: 'Jardim de Gelo', desc: 'Congela todos por 2,5s e interrompe o chefe.', cooldown: 40, kind: 'blizzard', duration: 2.5 },
  },
  kurohime: {
    name: 'Kurohime', title: 'Princesa da Maldição', role: 'Controle', rarity: 'legendary', color: '#ff2f62', cost: 320,
    job: ['Prende', 'Selos que atordoam o alvo a cada golpe', 'stun'],
    stats: magic('shadow', { damage: 28, rate: 0.9, range: 150, stunOnHit: 0.5, burn: 8 }),
    paths: [
      [u('Tinta Maldita', { damage: 1.4 }), u('Mãos Ágeis', { rate: 1.25 }), u('Maldição', { damage: 1.5 }, { burn: 20 }), u('Dor Eterna', { damage: 1.9, rate: 1.2 }, { burn: 50 })],
      [u('Selo Forte', null, { stunOnHit: 0.75 }), u('Selo Duplo', null, { targets: 2 }), u('Prisão', null, { stunOnHit: 1, targets: 3 }), u('Cárcere', { rate: 1.2 }, { stunOnHit: 1.4, targets: 5 })],
      [u('Papel Leve', { range: 1.2 }), u('Terceiro Olho', null, { detect: true }), u('Mau Agouro', null, { mark: 4 }), u('Corte Sombria', null, { ward: 1, auraDamage: 0.2 })],
    ],
    ult: { name: 'Selo Maldito', desc: 'Prende todos por 2,5s e aplica Marca.', cooldown: 42, kind: 'nova', power: 60, status: { stun: [2.5], mark: [8] } },
  },
  ren: {
    name: 'Ren', title: 'Lâmina do Vento', role: 'Controle', rarity: 'rare', color: '#3fe0a0', cost: 220,
    job: ['Empurra', 'O vento joga os inimigos para trás', 'knock'],
    stats: physical('wind', { damage: 14, rate: 1.4, range: 140, targets: 2, knock: 16 }),
    paths: [
      [u('Corte Limpo', { damage: 1.4 }), u('Corrente de Ar', { rate: 1.25 }), u('Ciclone', { damage: 1.3 }, { targets: 4 }), u('Furacão', { damage: 1.8, rate: 1.3 }, { targets: 7 })],
      [u('Sopro', null, { knock: 24 }), u('Vento Forte', null, { knock: 32 }), u('Vendaval', { rate: 1.1 }, { knock: 48 }), u('Olho do Tufão', { rate: 1.2 }, { knock: 75 })],
      [u('Brisa Longa', { range: 1.2 }), u('Dissipar', null, { detect: true }), u('Vento a Favor', null, { auraRate: 0.12 }), u('Asas do Time', null, { auraRate: 0.25, auraRange: 0.1 })],
    ],
    ult: { name: 'Vendaval', desc: 'Empurra todos os inimigos para trás (menos chefes).', cooldown: 38, kind: 'nova', power: 40, push: 90 },
  },
  vazio: {
    name: 'O Vazio', title: 'O fim de toda luz', role: 'Controle', rarity: 'secret', color: '#7a4dff', cost: 500,
    job: ['Puxa', 'Buracos negros juntam os inimigos num ponto só', 'pull'],
    stats: magic('shadow', { damage: 24, rate: 0.8, range: 165, projectileSpeed: 420, splash: 60, pull: 70, slow: 0.2 }),
    paths: [
      [u('Massa', { damage: 1.4 }), u('Colisão', { rate: 1.25 }), u('Singularidade', { damage: 1.8 }), u('Fim de Tudo', { damage: 2 }, { crush: 0.08 })],
      [u('Gravidade', { pull: 1.35 }), u('Horizonte', { splash: 1.25 }), u('Buraco Negro', { pull: 1.35, splash: 1.2 }, { slow: 0.45 }), u('Quasar', { pull: 1.5, splash: 1.3, rate: 1.25 }, { stunOnHit: 0.6 })],
      [u('Vastidão', { range: 1.15 }), u('Vigília', null, { detect: true }), u('Entropia', null, { mark: 4, shred: 0.4 }), u('Origem', { range: 1.15 }, { auraDamage: 0.2, auraCharge: 0.25 })],
    ],
    ult: { name: 'Horizonte de Eventos', desc: 'Puxa e silencia todos, menos chefes, e marca. Por 8s, quem morre explode e fere os vizinhos, em cadeia.', cooldown: 45, kind: 'nova', duration: 8, rule: 'chain', power: 120, push: 160, status: { mark: [8], silence: [8] } },
  },
  dimensao: {
    name: 'Torre da Dimensão', title: 'Dano em área com controle', role: 'Controle', rarity: 'epic', color: '#b06bff', cost: 300,
    job: ['Teleporta', 'Chance de mandar o inimigo de volta na rota', 'warp'],
    stats: magic('shadow', { damage: 26, rate: 0.9, range: 150, projectileSpeed: 380, slow: 0.15, warp: 0.22, warpDistance: 120 }),
    paths: [
      [u('Fenda Cortante', { damage: 1.4 }), u('Pulso', { rate: 1.25 }), u('Eco Dimensional', { damage: 1.5 }, { targets: 2 }), u('Colapso', { damage: 2, rate: 1.2 }, { targets: 3 })],
      [u('Instável', null, { warp: 0.3 }), u('Salto Longo', { warpDistance: 1.4 }), u('Portal Aberto', { warpDistance: 1.3 }, { warp: 0.45 }), u('Volta ao Início', { warpDistance: 1.8 }, { warp: 0.65 })],
      [u('Eixo Maior', { range: 1.15 }), u('Ver Além', null, { detect: true }), u('Tempo Denso', null, { slow: 0.3 }), u('Dobra do Tempo', null, { auraRate: 0.2, auraCharge: 0.2 })],
    ],
    ult: { name: 'Fenda Dimensional', desc: 'Devolve os inimigos para trás na rota (menos chefes).', cooldown: 45, kind: 'nova', push: 150 },
  },
  sombras: {
    name: 'Torre das Sombras', title: 'Causa dano e silencia', role: 'Controle', rarity: 'epic', color: '#7d3bff', cost: 300,
    job: ['Silencia', 'Corta a cura e as invocações do inimigo', 'silence'],
    stats: magic('shadow', { damage: 24, rate: 1, range: 150, silence: 3, targets: 2 }),
    paths: [
      [u('Garra', { damage: 1.4 }), u('Enxame', { rate: 1.25 }), u('Fome', { damage: 1.6 }), u('Noite Eterna', { damage: 2, rate: 1.3 })],
      [u('Mudez', null, { silence: 5 }), u('Véu', null, { splash: 45 }), u('Pavor', { splash: 1.3 }, { silence: 8, slow: 0.3 }), u('Silêncio Total', { splash: 1.4 }, { stunOnHit: 0.5, slow: 0.45 })],
      [u('Sombra Longa', { range: 1.2 }), u('Espreita', null, { detect: true }), u('Segredo', null, { mark: 4 }), u('Manto', null, { ward: 1, auraDamage: 0.15 })],
    ],
    ult: { name: 'Silêncio Absoluto', desc: 'Fere e silencia todos por 8s: sem cura nem invocação.', cooldown: 36, kind: 'nova', power: 120, status: { silence: [8] } },
  },
  gelo: {
    name: 'Torre de Gelo', title: 'Congela em área', role: 'Controle', rarity: 'epic', color: '#63d4ff', cost: 340,
    job: ['Nevasca', 'Pulsos de frio atingem todos em volta', 'pulse'],
    stats: magic('ice', { damage: 12, rate: 0.6, range: 105, projectileSpeed: 0, pulse: 1, slow: 0.3 }),
    paths: [
      [u('Estilhaços', { damage: 1.5 }), u('Pulso Rápido', { rate: 1.3 }), u('Gelo Negro', { damage: 1.8 }), u('Avalanche', { damage: 2, rate: 1.4 })],
      [u('Frio Seco', null, { slow: 0.42 }), u('Frente Fria', { range: 1.2 }), u('Congelante', null, { freezeEvery: 4, freezeTime: 1.2 }), u('Glaciar', { range: 1.25 }, { freezeEvery: 3, freezeTime: 1.8 })],
      [u('Brilho', null, { detect: true }), u('Trincar', null, { shred: 0.25 }), u('Ar Puro', null, { auraRate: 0.12 }), u('Pico Sagrado', { range: 1.2 }, { auraRate: 0.25, shred: 0.5 })],
    ],
    ult: { name: 'Glaciação', desc: 'Congela todos por 2,5s e interrompe o chefe.', cooldown: 45, kind: 'blizzard', duration: 2.5 },
  },

  // Suporte: cada um ajuda o time de um jeito
  mizuki: {
    name: 'Mizuki', title: 'Maga da Esperança', role: 'Suporte', rarity: 'epic', color: '#c06bff', cost: 300,
    job: ['Acelera o time', 'Aliados próximos atacam mais rápido', 'speed'],
    stats: magic('light', { damage: 12, rate: 1, range: 165, detectAura: true, auraRate: 0.15 }),
    paths: [
      [u('Cristal Afiado', { damage: 1.5 }), u('Refrão', { rate: 1.3 }), u('Prisma', { damage: 1.5 }, { targets: 3 }), u('Ópera', { damage: 2, rate: 1.3 }, { targets: 5 })],
      [u('Ritmo', null, { auraRate: 0.2 }), u('Harmonia', null, { auraRate: 0.25 }), u('Crescendo', null, { auraRate: 0.35 }), u('Sinfonia', { range: 1.2 }, { auraRate: 0.55 })],
      [u('Eco', { range: 1.2 }), u('Nota Calma', null, { slow: 0.2 }), u('Dueto', null, { auraRange: 0.15 }), u('Coro', null, { auraRange: 0.25, auraCharge: 0.25 })],
    ],
    ult: { name: 'Bênção de Cristal', desc: 'Todos os aliados: +30% de dano e cadência por 8s, e fim do atordoamento.', cooldown: 40, kind: 'blessing', duration: 8, buff: { damage: 1.3, rate: 1.3 } },
  },
  miyu: {
    name: 'Miyu', title: 'Donzela Sagrada', role: 'Suporte', rarity: 'legendary', color: '#7fc4ff', cost: 380,
    job: ['Fortalece o time', 'Aliados próximos causam mais dano', 'aura'],
    stats: magic('light', { damage: 16, rate: 1, range: 165, auraDamage: 0.2, detectAura: true }),
    paths: [
      [u('Estrela', { damage: 1.5 }), u('Cintilar', { rate: 1.3 }), u('Constelação', { damage: 1.5 }, { targets: 3 }), u('Via Láctea', { damage: 2, rate: 1.3 }, { targets: 6 })],
      [u('Coragem', null, { auraDamage: 0.27 }), u('Fervor', null, { auraDamage: 0.34 }), u('Asas Abertas', null, { auraDamage: 0.48 }), u('Arcanjo', { range: 1.2 }, { auraDamage: 0.75 })],
      [u('Luz Alta', { range: 1.2 }), u('Consolo', null, { coreHeal: 1 }), u('Guarda', null, { ward: 1 }), u('Milagre', null, { coreHeal: 3, auraRate: 0.15 })],
    ],
    ult: { name: 'Auréola', desc: 'Aliados: +50% de dano por 8s, fim do atordoamento e +2 de núcleo.', cooldown: 42, kind: 'blessing', duration: 8, buff: { damage: 1.5, rate: 1.1 }, heal: 2 },
  },
  shirogane: {
    name: 'Shirogane', title: 'Estrategista', role: 'Suporte', rarity: 'epic', color: '#5aa9ff', cost: 320,
    job: ['Gera ouro', 'Rende ouro ao fim de cada onda', 'gold'],
    stats: magic('light', { damage: 15, rate: 1, range: 170, auraRange: 0.15, detect: true, income: 45 }),
    paths: [
      [u('Cálculo', { damage: 1.5 }), u('Protocolo', { rate: 1.3 }), u('Drones', { damage: 1.5 }, { targets: 3 }), u('Xeque-mate', { damage: 2, rate: 1.3 }, { bossDamage: 1 })],
      [u('Investir', null, { income: 75 }), u('Juros', null, { income: 115 }), u('Monopólio', null, { income: 210 }), u('Império', null, { income: 420 })],
      [u('Mapa Tático', null, { auraRange: 0.2 }), u('Informante', null, { detectAura: true }), u('Linha de Frente', null, { auraRange: 0.3 }), u('Mestre do Jogo', null, { auraRange: 0.4, auraRate: 0.2 })],
    ],
    ult: { name: 'Plano Perfeito', desc: 'Aliados: +50% de cadência por 7s, e fim do atordoamento.', cooldown: 40, kind: 'blessing', duration: 7, buff: { damage: 1.1, rate: 1.5 } },
  },
  daichi: {
    name: 'Daichi', title: 'Guardião da Aurora', role: 'Suporte', rarity: 'legendary', color: '#ffd35c', cost: 360,
    job: ['Carrega supremas', 'Supremas próximas voltam mais cedo', 'charge'],
    stats: magic('light', { damage: 20, rate: 1.2, range: 160, auraCharge: 0.25, burn: 8 }),
    paths: [
      [u('Raio', { damage: 1.4 }), u('Meio-dia', { rate: 1.3 }), u('Labareda', { damage: 1.5 }, { burn: 18 }), u('Estrela Viva', { damage: 2, rate: 1.2 }, { splash: 50 })],
      [u('Energia', null, { auraCharge: 0.35 }), u('Bateria', null, { auraCharge: 0.45, cdr: 0.15 }), u('Reator', null, { auraCharge: 0.7 }), u('Sol Eterno', { range: 1.2 }, { auraCharge: 1.1, cdr: 0.4 })],
      [u('Horizonte', { range: 1.2 }), u('Aurora', null, { detectAura: true }), u('Calor', null, { auraDamage: 0.12 }), u('Zênite', null, { auraDamage: 0.22, auraRate: 0.12 })],
    ],
    ult: { name: 'Aurora', desc: 'Aliados: +25% de dano e cadência por 10s, e fim do atordoamento.', cooldown: 42, kind: 'blessing', duration: 10, buff: { damage: 1.25, rate: 1.25 } },
  },
  deusa: {
    name: 'A Deusa', title: 'Primeira luz', role: 'Suporte', rarity: 'secret', color: '#ffe9b0', cost: 500,
    job: ['Cura o núcleo', 'Recupera o núcleo a cada onda e abençoa o time', 'heal'],
    stats: magic('light', { damage: 20, rate: 1, range: 185, auraRate: 0.12, auraDamage: 0.12, coreHeal: 2 }),
    paths: [
      [u('Raio Divino', { damage: 1.5 }), u('Graça Veloz', { rate: 1.3 }), u('Ira Divina', { damage: 1.5 }, { targets: 4 }), u('Apocalipse', { damage: 2, rate: 1.3 }, { targets: 8 })],
      [u('Cura', null, { coreHeal: 3 }), u('Graça', null, { coreHeal: 4 }), u('Renascer', null, { coreHeal: 6, ward: 1 }), u('Vida Eterna', null, { coreHeal: 10 })],
      [u('Presença', { range: 1.15 }), u('Onisciência', null, { detectAura: true }), u('Bênção', null, { auraRate: 0.2, auraDamage: 0.2 }), u('Panteão', { range: 1.2 }, { auraRate: 0.32, auraDamage: 0.32 })],
    ],
    ult: { name: 'Graça Divina', desc: 'Aliados: +40% de dano e +30% de cadência por 8s, e +5 de núcleo. Nesse tempo, quem chega ao núcleo volta ao começo (menos chefes).', cooldown: 45, kind: 'blessing', rule: 'refuge', duration: 8, buff: { damage: 1.4, rate: 1.3 }, heal: 5 },
  },
  sagrada: {
    name: 'Torre Sagrada', title: 'Cura e protege', role: 'Suporte', rarity: 'epic', color: '#ffe08a', cost: 320,
    job: ['Protege', 'Aliados próximos não são atordoados', 'ward'],
    stats: magic('light', { damage: 12, rate: 0.9, range: 155, ward: 1, coreHeal: 1 }),
    paths: [
      [u('Fé', { damage: 1.5 }), u('Vigor', { rate: 1.3 }), u('Punição', { damage: 1.7 }, { bossDamage: 0.6 }), u('Juízo Final', { damage: 2.2, rate: 1.2 }, { bossDamage: 1.5 })],
      [u('Domo', { range: 1.2 }), u('Escudo Vivo', null, { auraDamage: 0.12 }), u('Bastião', { range: 1.2 }, { auraDamage: 0.2 }), u('Fortaleza', { range: 1.25 }, { auraDamage: 0.35 })],
      [u('Vela', null, { detectAura: true }), u('Prece', null, { coreHeal: 2 }), u('Dízimo', null, { income: 60 }), u('Catedral', null, { income: 150, coreHeal: 4 })],
    ],
    ult: { name: 'Santuário', desc: '+4 de núcleo, fim do atordoamento e +15% de dano aos aliados por 8s.', cooldown: 50, kind: 'blessing', duration: 8, buff: { damage: 1.15, rate: 1 }, heal: 4 },
  },

  // Invocam
  haru: {
    name: 'Haru', title: 'Voz do Além', role: 'Invocador', rarity: 'mythic', color: '#8fb8ff', cost: 300,
    job: ['Espalha a Marca', 'A raposa salta do marcado para os vizinhos', 'jump'],
    stats: magic('shadow', { damage: 18, rate: 0.9, range: 150, spread: 70, echo: 0.4 }),
    paths: [
      [u('Presas', { damage: 1.4 }), u('Uivo', { rate: 1.25 }), u('Presas Gêmeas', { damage: 1.6 }, { targets: 2 }), u('Nove Caudas', { damage: 1.8, rate: 1.3 }, { targets: 4 })],
      [u('Matilha', { spread: 1.3 }), u('Caçada', null, { echo: 0.7 }), u('Alcateia', { spread: 1.3 }, { echo: 1.1 }), u('Lua Cheia', { spread: 1.4 }, { echo: 1.8 })],
      [u('Faro', { range: 1.15 }), u('Olhos da Raposa', null, { detect: true }), u('Sopro do Além', null, { slow: 0.3 }), u('Espírito Guia', null, { slow: 0.45, auraCharge: 0.3 })],
    ],
    ult: { name: 'Raposa Ancestral', desc: 'Detona todas as Marcas do mapa.', cooldown: 35, kind: 'collapse', power: 300, weak: 40 },
  },
  caos: {
    name: 'Torre do Caos', title: 'Invoca clones', role: 'Invocador', rarity: 'epic', color: '#9a5bff', cost: 320,
    job: ['Solta clones', 'Clones correm pela estrada contra os inimigos', 'clones'],
    stats: magic('shadow', { damage: 38, rate: 0.7, range: 160, projectileSpeed: 0, air: false, clones: 3, stunOnHit: 0.2 }),
    paths: [
      [u('Reflexo Cruel', { damage: 1.4 }), u('Fábrica', { rate: 1.3 }), u('Legião', { damage: 1.4, rate: 1.4 }), u('Exército', { damage: 1.8, rate: 1.5 })],
      [u('Corpo Firme', null, { clones: 4 }), u('Persistência', null, { clones: 6 }), u('Gigante', { damage: 1.5 }, { clones: 9, stunOnHit: 0.3 }), u('Doppelgänger', { damage: 2 }, { clones: 14, stunOnHit: 0.5 })],
      [u('Porta Distante', { range: 1.25 }), u('Olhar Múltiplo', null, { detect: true }), u('Contágio', null, { slow: 0.3 }), u('Discórdia', null, { mark: 4, auraRate: 0.2 })],
    ],
    ult: { name: 'Multidão', desc: 'Por 8s: clones saem 2,5 vezes mais rápido e mais fortes.', cooldown: 40, kind: 'form', duration: 8, form: { damage: 1.3, rate: 2.5 } },
  },
};

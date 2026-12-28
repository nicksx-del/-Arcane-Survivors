// Aparência de cada fase, lida por drawBackdrop. props: [tipo, proporção], somando 1.
export const THEMES = {
  verde: {
    ground: '#5c9447', patches: ['rgba(140,190,80,.30)', 'rgba(62,122,64,.30)', 'rgba(182,208,94,.16)'], tufts: ['rgba(178,220,104,.55)', 'rgba(42,92,56,.5)'],
    road: ['#8d7a62', '#e9d3a8', '#cfb185'], stones: ['#dcc296', '#e6cfa4', '#c9ab80', '#d5b98e'],
    foliage: ['#2f6b45', '#448a4a', '#69ab52', '#94c95c'], accent: ['#a9457f', '#d9689e', '#f092bb', '#fbc3d9'], rock: ['#5d5a75', '#737089', '#a7a3b6'],
    props: [['rock', 0.16], ['bush', 0.84]], torii: [[62, 150]], lanterns: [[180, 385], [640, 300]], motes: ['#f4eee0', '#f3b7d2', '#f7dc7c'],
  },
  gelo: {
    ground: '#a9c6dd', patches: ['rgba(235,246,255,.45)', 'rgba(112,156,196,.28)', 'rgba(255,255,255,.35)'], tufts: ['rgba(255,255,255,.7)', 'rgba(96,136,178,.4)'],
    road: ['#54708f', '#dcecf7', '#9db9d1'], stones: ['#b7cfe2', '#c9deed', '#a5c0d6', '#bed4e6'],
    foliage: ['#2c5a72', '#3b7288', '#4f8ea0', '#f2faff'], rock: ['#55698a', '#7389a8', '#e6f2fb'], crystal: ['#3f8fd0', '#d9f6ff', '#8fd8ff'],
    pool: ['#7fb2d6', '#a5d8f2', '#d4f2ff'], props: [['pine', 0.56], ['rock', 0.16], ['crystal', 0.2], ['pool', 0.08]], torii: [], lanterns: [[192, 190], [692, 360]], motes: ['#ffffff', '#e6f6ff', '#cfeaff'],
  },
  forja: {
    ground: '#4a3438', patches: ['rgba(96,56,50,.45)', 'rgba(28,18,26,.40)', 'rgba(140,62,40,.20)'], tufts: ['rgba(214,96,48,.35)', 'rgba(22,14,20,.5)'],
    road: ['#241820', '#a58478', '#74584f'], stones: ['#85665c', '#927368', '#6b5049', '#7c5e55'],
    foliage: ['#1f151c', '#38242a', '#553238', '#7c4640'], rock: ['#261a22', '#43303a', '#6c5058'], crystal: ['#b02a1a', '#ffd27a', '#ff7a32'],
    pool: ['#7a1f12', '#ff6a1f', '#ffd257'], props: [['rock', 0.5], ['pool', 0.2], ['crystal', 0.16], ['dead', 0.14]], torii: [], lanterns: [[480, 128], [430, 415]], motes: ['#ffb052', '#ff7a32', '#ffd98a'],
  },
  sombras: {
    ground: '#33395c', patches: ['rgba(74,64,122,.42)', 'rgba(20,26,54,.42)', 'rgba(94,120,150,.16)'], tufts: ['rgba(120,130,196,.45)', 'rgba(18,20,46,.55)'],
    road: ['#1b1a38', '#9189b4', '#625b88'], stones: ['#716a98', '#7d76a4', '#5a5380', '#6a638f'],
    foliage: ['#1c1a3c', '#2f2a5c', '#4a3f86', '#7560b8'], accent: ['#3b1f66', '#5d34a0', '#8a55d6', '#c39bff'], rock: ['#232246', '#3d3a68', '#66619a'], crystal: ['#5a2fb0', '#e6d2ff', '#a874ff'],
    pool: ['#2b1c5a', '#5b35ab', '#a274f0'], props: [['bush', 0.5], ['dead', 0.26], ['rock', 0.12], ['crystal', 0.12]], torii: [[92, 150]], lanterns: [[305, 225], [540, 135], [765, 300]], motes: ['#b99cff', '#7fe0ff', '#efe3ff'],
  },
  templo: {
    ground: '#cdbf9c', patches: ['rgba(244,232,196,.45)', 'rgba(168,150,120,.26)', 'rgba(255,248,224,.32)'], tufts: ['rgba(132,162,92,.55)', 'rgba(150,130,98,.45)'],
    road: ['#92764a', '#fff6de', '#eadbb4'], stones: ['#f3e7c8', '#fbf2da', '#e2d1a6', '#efe1bd'],
    foliage: ['#55804c', '#78a05a', '#a3c06c', '#d6e08e'], accent: ['#c9973a', '#e8bb52', '#f8d983', '#fff2bd'], rock: ['#b39f7a', '#d8c8a4', '#fffaf0'],
    pool: ['#8fb7c9', '#b8e0ec', '#e6fbff'], props: [['pillar', 0.3], ['bush', 0.56], ['pool', 0.07], ['rock', 0.07]], torii: [[700, 82]], lanterns: [[232, 220], [700, 370]], motes: ['#ffffff', '#ffe08a', '#ffd0dc'],
  },
  caos: {
    ground: '#2a1a40', patches: ['rgba(110,40,130,.35)', 'rgba(14,8,34,.5)', 'rgba(50,90,150,.22)'], tufts: ['rgba(214,92,220,.38)', 'rgba(8,4,24,.6)'],
    road: ['#120a24', '#b08ad0', '#5f3f86'], stones: ['#75519c', '#835fab', '#573878', '#694690'],
    foliage: ['#1a0f30', '#351d58', '#5b2f86', '#a050c4'], rock: ['#180f2e', '#33204f', '#5e4484'], crystal: ['#8a1f8f', '#ffd6ff', '#f06be0'],
    pool: ['#12042c', '#5a1f9c', '#e07bff'], props: [['crystal', 0.38], ['rock', 0.28], ['pool', 0.2], ['dead', 0.14]], torii: [], lanterns: [[300, 60], [560, 150]], motes: ['#ff9df0', '#8fd0ff', '#ffffff'],
  },
};

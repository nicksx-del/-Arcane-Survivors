// Fases: rota, aparência, dificuldade, ondas e a torre liberada na primeira vitória.
const w = (enemy, count, gap, delay = 0) => ({ enemy, count, gap, delay });

export const STAGES = [
  {
    id: 'verde', name: 'Reino Verde', reward: 'dimensao', hp: 1.5, bossHp: 0.6, gold: 700,
    rule: { id: 'santuario', name: 'Santuários', tip: 'Heróis sobre os círculos dourados ganham +15% de dano e +10% de alcance.', spots: [[300, 190], [500, 200], [790, 360]], radius: 46, damage: 1.15, range: 1.1 },
    path: [[-30, 270], [130, 270], [130, 80], [420, 80], [420, 300], [250, 300], [250, 460], [580, 460], [580, 110], [870, 110], [870, 450], [700, 450], [700, 260], [780, 260]],
    air: [[-30, 270], [420, 80], [580, 460], [780, 260]],
    waves: [
      [w('rastejante', 8, 0.9)],
      [w('rastejante', 10, 0.8), w('corredor', 4, 0.6, 5)],
      [w('corredor', 14, 0.45), w('rastejante', 8, 0.7, 2)],
      [w('couracado', 4, 2), w('rastejante', 10, 0.6, 3)],
      [w('alado', 9, 0.9), w('rastejante', 10, 0.7)],
      [w('volatil', 7, 1.3), w('corredor', 10, 0.5, 4)],
      [w('regenerador', 7, 1.4), w('couracado', 4, 2, 4)],
      [w('matriarca', 1, 1), w('espectro', 9, 1, 3), w('rastejante', 12, 0.5)],
      [w('cisao', 8, 1.2), w('alado', 10, 0.8, 4)],
      [w('invocador', 3, 4), w('couracado', 6, 1.6, 2)],
      [w('elite', 2, 6), w('corredor', 18, 0.4, 3)],
      [w('espectro', 10, 0.9), w('alado', 12, 0.7, 3), w('regenerador', 5, 1.5, 6)],
      [w('cisao', 10, 1), w('volatil', 8, 1.2, 4), w('couracado', 7, 1.4, 8)],
      [w('elite', 3, 5), w('invocador', 3, 4, 3), w('espectro', 10, 0.8, 8)],
      [w('devorador', 1, 1), w('rastejante', 12, 0.8, 4), w('alado', 8, 1, 14)],
    ],
  },
  {
    id: 'gelo', name: 'Picos Gélidos', reward: 'gelo', hp: 2, bossHp: 1, gold: 800,
    rule: { id: 'nevasca', name: 'Nevasca', tip: 'A cada 20s, 7s de nevasca: heróis atacam 35% mais devagar. Heróis de fogo aquecem quem está no alcance deles.', every: 20, length: 7, rate: 0.65 },
    path: [[-30, 455], [110, 455], [110, 80], [275, 80], [275, 440], [440, 440], [440, 80], [610, 80], [610, 440], [775, 440], [775, 80], [895, 80], [895, 270], [190, 270]],
    air: [[-30, 455], [440, 80], [895, 270], [190, 270]],
    waves: [
      [w('rastejante', 10, 0.8)],
      [w('couracado', 3, 2), w('rastejante', 8, 0.6, 2)],
      [w('alado', 10, 0.8), w('rastejante', 8, 0.7, 3)],
      [w('couracado', 6, 1.6), w('corredor', 10, 0.5, 3)],
      [w('regenerador', 6, 1.4), w('alado', 8, 0.8, 4)],
      [w('escudeiro', 1, 1), w('couracado', 8, 1.2, 3), w('espectro', 6, 1, 4)],
      [w('volatil', 9, 1.1), w('alado', 10, 0.7, 4)],
      [w('invocador', 3, 4), w('regenerador', 6, 1.4, 3)],
      [w('elite', 2, 6), w('couracado', 8, 1.2, 3)],
      [w('alado', 18, 0.5), w('espectro', 10, 0.9, 4)],
      [w('elite', 3, 5), w('regenerador', 8, 1.2, 4)],
      [w('glacial', 1, 1), w('couracado', 8, 1.6, 5), w('alado', 10, 1, 12)],
    ],
  },
  {
    id: 'forja', name: 'Forja Vulcânica', reward: 'chamas', hp: 2, bossHp: 1, gold: 900,
    rule: { id: 'erupcao', name: 'Erupções', tip: 'As crateras explodem a cada 18s e atordoam quem estiver na área. O aviso vem 3s antes.', vents: [[300, 128], [700, 415]], radius: 75, every: 18, warn: 3, stun: 3.5 },
    path: [[-30, 70], [890, 70], [890, 470], [70, 470], [70, 185], [765, 185], [765, 360], [210, 360], [210, 275], [600, 275]],
    air: [[-30, 70], [890, 470], [70, 470], [600, 275]],
    waves: [
      [w('corredor', 12, 0.6)],
      [w('volatil', 5, 1.4), w('corredor', 10, 0.5, 3)],
      [w('rastejante', 20, 0.4), w('couracado', 3, 2, 4)],
      [w('volatil', 9, 1), w('corredor', 14, 0.4, 3)],
      [w('regenerador', 8, 1.2), w('volatil', 6, 1.2, 4)],
      [w('cavaleiro', 1, 1), w('cisao', 8, 1.1, 3), w('corredor', 16, 0.4, 4)],
      [w('elite', 2, 6), w('volatil', 8, 1, 3)],
      [w('couracado', 12, 0.9), w('espectro', 8, 0.9, 4)],
      [w('cisao', 12, 0.9), w('alado', 14, 0.6, 4)],
      [w('elite', 3, 5), w('regenerador', 10, 1, 4)],
      [w('volatil', 16, 0.7), w('invocador', 4, 3, 4)],
      [w('fornalha', 1, 1), w('volatil', 12, 1.4, 4), w('corredor', 20, 0.6, 10)],
    ],
  },
  {
    id: 'sombras', name: 'Bosque das Sombras', reward: 'sombras', hp: 2, bossHp: 1, gold: 1000,
    rule: { id: 'nevoa', name: 'Névoa', tip: 'Alcance 25% menor. Perto das lanternas, ou com heróis de luz, a névoa não atrapalha.', lights: [[305, 225], [540, 135], [765, 300]], radius: 110, range: 0.75 },
    path: [[-30, 270], [190, 270], [190, 75], [420, 75], [420, 465], [190, 465], [190, 365], [655, 365], [655, 75], [870, 75], [870, 465], [540, 465], [540, 200], [780, 200]],
    air: [[-30, 270], [420, 465], [870, 75], [780, 200]],
    waves: [
      [w('rastejante', 14, 0.6)],
      [w('espectro', 6, 1.2), w('rastejante', 8, 0.6, 3)],
      [w('invocador', 2, 5), w('corredor', 10, 0.5, 2)],
      [w('espectro', 10, 0.8), w('alado', 8, 0.8, 4)],
      [w('regenerador', 9, 1.1), w('invocador', 2, 5, 3)],
      [w('observador', 1, 1), w('cisao', 9, 1, 3), w('espectro', 10, 0.8, 4)],
      [w('invocador', 4, 3), w('couracado', 8, 1.2, 3)],
      [w('espectro', 18, 0.5), w('elite', 1, 1, 5)],
      [w('regenerador', 14, 0.8), w('alado', 12, 0.7, 4)],
      [w('elite', 3, 5), w('espectro', 12, 0.7, 4)],
      [w('invocador', 6, 2.5), w('cisao', 10, 1, 5)],
      [w('ceifador', 1, 1), w('espectro', 16, 1, 5), w('invocador', 2, 6, 10)],
    ],
  },
  {
    id: 'templo', name: 'Templo Celestial', reward: 'sagrada', hp: 2, bossHp: 1, gold: 1100,
    rule: { id: 'ventania', name: 'Ventania', tip: 'Inimigos voadores são 20% mais rápidos.', flying: 1.2 },
    path: [[-30, 155], [825, 155], [825, 455], [575, 455], [575, 60], [355, 60], [355, 455], [105, 455], [105, 285], [710, 285]],
    air: [[-30, 155], [825, 455], [355, 60], [710, 285]],
    waves: [
      [w('alado', 10, 0.9)],
      [w('alado', 8, 0.7), w('rastejante', 12, 0.5, 3)],
      [w('couracado', 7, 1.3), w('alado', 8, 0.8, 3)],
      [w('regenerador', 9, 1.1), w('corredor', 14, 0.4, 3)],
      [w('alado', 20, 0.45), w('volatil', 6, 1.2, 4)],
      [w('dragonete', 1, 1), w('elite', 2, 5, 3), w('alado', 10, 0.8, 4)],
      [w('cisao', 12, 0.9), w('espectro', 10, 0.8, 4)],
      [w('couracado', 14, 0.8), w('regenerador', 8, 1.1, 4)],
      [w('elite', 3, 4), w('alado', 18, 0.5, 4)],
      [w('invocador', 5, 2.8), w('volatil', 12, 0.8, 4)],
      [w('alado', 26, 0.4), w('elite', 3, 4, 5)],
      [w('serafim', 1, 1), w('alado', 20, 0.9, 5), w('couracado', 10, 1.2, 10)],
    ],
  },
  {
    id: 'caos', name: 'Fenda do Caos', reward: 'caos', hp: 1.5, bossHp: 0.8, gold: 1200,
    rule: { id: 'fenda', name: 'Fenda instável', tip: 'A cada onda um elemento fica instável e causa +60% de dano.', elements: ['fire', 'shadow', 'ice', 'light'], bonus: 0.6 },
    path: [[-30, 75], [170, 75], [760, 455], [890, 455], [890, 80], [760, 80], [170, 455], [70, 455], [70, 265], [300, 265]],
    air: [[-30, 75], [890, 455], [890, 80], [300, 265]],
    waves: [
      [w('rastejante', 12, 0.5), w('corredor', 10, 0.5, 3)],
      [w('couracado', 6, 1.3), w('espectro', 6, 1, 3)],
      [w('volatil', 8, 1), w('alado', 10, 0.7, 3)],
      [w('regenerador', 10, 1), w('corredor', 16, 0.4, 3)],
      [w('elite', 2, 5), w('espectro', 10, 0.8, 3)],
      [w('sentinela', 1, 1), w('cisao', 12, 0.8, 3), w('alado', 14, 0.6, 3)],
      [w('invocador', 5, 2.5), w('couracado', 10, 1, 4)],
      [w('elite', 4, 4), w('volatil', 10, 0.9, 4)],
      [w('espectro', 20, 0.5), w('regenerador', 12, 0.9, 4)],
      [w('elite', 4, 3.5), w('cisao', 12, 0.8, 4)],
      [w('invocador', 6, 2.2), w('alado', 22, 0.4, 4), w('elite', 2, 5, 8)],
      [w('caotico', 1, 1), w('elite', 2, 10, 6), w('espectro', 14, 1, 8), w('volatil', 10, 1.2, 14)],
    ],
  },
];
// curvas arredondadas nos cantos, como estrada
function round(points, radius = 40) {
  return points.flatMap((p, i) => {
    if (!i || i === points.length - 1) return [p];
    const toward = ([x, y]) => {
      const len = Math.hypot(x - p[0], y - p[1]);
      const k = Math.min(radius, len / 2) / len;
      return [p[0] + (x - p[0]) * k, p[1] + (y - p[1]) * k];
    };
    const [a, b] = [toward(points[i - 1]), toward(points[i + 1])];
    return Array.from({ length: 7 }, (_, n) => {
      const t = n / 6;
      return [0, 1].map((d) => (1 - t) ** 2 * a[d] + 2 * (1 - t) * t * p[d] + t ** 2 * b[d]);
    });
  });
}
for (const s of STAGES) {
  s.path = round(s.path);
}

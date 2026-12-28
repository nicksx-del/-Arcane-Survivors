// Jogador automático para validar balanceamento: compra numa ordem fixa, no ponto que cobre mais rota.
import { createGame, command, step, canPlace } from '../src/sim.js';
import { ROUTES, pointAt } from '../src/combat.js';
import { TOWERS, ENEMIES, MAP } from '../src/data.js';

const along = (route, n) => Array.from({ length: n }, (_, i) => pointAt(route, (route.length * i) / n));

function bestSpot(g, char) {
  const stats = TOWERS[char].stats;
  const ground = along(ROUTES[g.stage].ground, 180);
  const air = along(ROUTES[g.stage].air, 100);
  const covers = (list, x, y) => list.filter(([px, py]) => Math.hypot(px - x, py - y) <= stats.range).length;
  let best = null;
  for (let x = 30; x <= MAP.width - 30; x += 20) {
    for (let y = 30; y <= MAP.height - 30; y += 20) {
      if (!canPlace(g, x, y)) continue;
      // quem alcança o ar também valoriza a rota aérea, como um jogador faria
      const score = covers(ground, x, y) + (stats.air ? covers(air, x, y) * 0.8 : 0);
      if (!best || score > best.score) best = { x, y, score };
    }
  }
  return best;
}

// order: ['lilith', 'kaito', 'lilith+', 'kaito+b', ...] — "+" melhora, "+a"/"+b" escolhe o ramo.
export function play(order, { seed = 1, stage, stars, useUlts = true, onWave, onStep } = {}) {
  const g = createGame({ seed, stage, stars });
  const todo = [...order];
  const buy = () => {
    while (todo.length) {
      const [char, branch] = todo[0].split('+');
      if (branch === undefined) {
        const spot = bestSpot(g, char);
        if (g.gold < TOWERS[char].cost) return;
        command(g, { type: 'place', char, ...spot });
      } else {
        const t = g.towers.find((q) => q.char === char && q.level === (branch ? 2 : 1));
        if (t && !command(g, { type: 'upgrade', id: t.id, branch }).ok) return;
      }
      todo.shift();
    }
  };
  for (let guard = 0; guard < 60 * 60 * 40; guard++) {
    if (g.phase === 'won' || g.phase === 'lost') break;
    if (g.phase === 'build') {
      if (g.wave) onWave?.(g);
      buy();
      command(g, { type: 'startWave' });
    } else if (guard % 30 === 0) {
      buy();
      const danger = g.enemies.length >= 6 || g.enemies.some((e) => ENEMIES[e.type].boss || ENEMIES[e.type].leak >= 10);
      if (useUlts && danger) for (const t of g.towers) if (t.charge >= 1) command(g, { type: 'ult', id: t.id });
    }
    step(g, 1 / 60);
    onStep?.(g);
    g.events.length = 0;
  }
  return { phase: g.phase, wave: g.wave, core: g.core };
}

export const SQUAD = ['lilith', 'kaito', 'lilith+', 'sora', 'haru', 'kaito+', 'ryuji', 'mizuki', 'lilith+a', 'haru+', 'lilith', 'lilith+', 'lilith+b', 'kaito+b', 'ryuji+', 'sora+', 'haru+a', 'ryuji+a', 'sora+a', 'kaito', 'kaito+', 'kaito+b', 'haru', 'haru+', 'haru+a', 'ryuji', 'ryuji+', 'ryuji+b', 'mizuki+', 'mizuki+b', 'sora'];
export const mono = (c) => [c, c, `${c}+`, `${c}+a`, `${c}+`, `${c}+b`];

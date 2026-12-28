// Peças visuais de herói compartilhadas entre a partida e o menu.
import { RANKS } from './meta.js';
import { TOWERS, CONFIG, PATHS } from './data.js';
import { mods, traits } from './text.js';
import { drawHero, drawEnemy, makeFx, RARITY } from './render.js';
import { ICONS, ROLES } from './icons.js';
import { ATTACKS } from './fx.js';
import { faceUrl } from './sprites.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function portrait(char) {
  const img = new Image();
  img.className = 'face';
  img.alt = '';
  img.draggable = false;
  img.src = faceUrl(char);
  return img;
}
// sprite de corpo inteiro, sem fundo: pintado de preto vira silhueta
export function shadow(char) {
  const img = portrait(char);
  img.className = 'shadow';
  img.src = img.src.replace('-face.webp', '-idle.webp');
  return img;
}
export const badge = (r) => `<span class="rar" style="--r:${RARITY[r].color}" role="img" aria-label="${RARITY[r].name}">${RARITY[r].short}</span>`;

export const roleMark = (char) => {
  const { role, job } = TOWERS[char];
  return `<span class="role" style="--k:${ROLES[role].color}">${ICONS[job[2]]}</span>`;
};

export const traitList = (s) => traits(s).map(([icon, text, bad]) => `<li${bad ? ' class="bad"' : ''}>${ICONS[icon]}${text}</li>`).join('');
const BARS = [['Dano', 'damage', 100, (v) => Math.round(v)], ['Cadência', 'rate', 3, (v) => `${v.toFixed(2)}/s`], ['Alcance', 'range', 240, (v) => Math.round(v)]];
export const bars = (s) => BARS.map(([name, k, max, show]) => `<dt>${name}</dt><dd><i style="width:${Math.min(100, (s[k] / max) * 100)}%"></i></dd><dd>${show(s[k])}</dd>`).join('');
export const head = (char, sub) => {
  const def = TOWERS[char];
  const role = ROLES[def.role];
  return `<header style="--r:${RARITY[def.rarity].color}"><span id="face"></span><div><h2>${def.name}</h2><small>${sub}</small></div>${badge(def.rarity)}<button class="close" aria-label="Fechar">${ICONS.close}</button></header>
    <p class="does" style="--k:${role.color}">${roleMark(char)}<span><b>${def.job[0]}</b>${def.job[1]}</span></p>`;
};
export const ultLine = (def) => `<p class="ultline" style="--c:${def.color}"><span class="sigil"><span>${ICONS[def.ult.kind]}</span></span><span><b>${def.ult.name}</b>${def.ult.desc}</span></p>`;

// Caminhos como em Bloons: cor por função, quatro degraus cada.
export const pathName = (def, i) => (i === 1 ? def.job[0] : PATHS.names[i]);
export const pathList = (def) => `<div class="paths"><p>Dois caminhos por personagem: um vai até o nível ${PATHS.max}, o outro até o ${PATHS.second}.</p>${def.paths.map((path, i) => `<details class="p${i}"${i === 1 ? ' open' : ''}><summary>${pathName(def, i)}</summary><ol>${path.map((q) => `<li><b>${q.name}</b> ${mods(q)}</li>`).join('')}</ol></details>`).join('')}</div>`;

export const rankBadge = (rank) => `<span class="rank r${rank}" role="img" aria-label="Nota ${RANKS[rank]}"><b aria-hidden="true">${RANKS[rank]}</b></span>`;
export const starRow = (n) => (n ? `<span class="stars" aria-label="${n} estrelas de repetido">${'★'.repeat(n)}</span>` : '');
// 5 estrelas de repetido dão título; 3 aceleram a suprema.
const FIVE = { DPS: 'Lâmina Suprema', AOE: 'Cataclismo', Debuffer: 'Ruína do Véu', Controle: 'Senhor do Instante', Suporte: 'Guardião Eterno', Invocador: 'Soberano das Legiões' };
export const fiveStarTitle = (char) => FIVE[TOWERS[char].role];
const milestones = (char, stars) => `<p class="milestones"><span class="${stars >= 3 ? 'on' : ''}">3★ suprema carrega 25% mais rápido</span><span class="${stars >= 5 ? 'on' : ''}">5★ aura e título “${fiveStarTitle(char)}”</span></p>`;
export const GEM = '<svg class="gem" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10l5 6-10 12L2 9z" fill="#5fd9ff"/><path d="M7 3l5 6 5-6M2 9h20M12 9v12" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.3"/></svg>';

// Ficha completa de um herói fora de campo: usada na bandeja e na coleção.
export function heroSheet(char, stars = 0) {
  const def = TOWERS[char];
  const s = { ...def.stats, damage: def.stats.damage * (1 + CONFIG.starDamage * stars) };
  return `${head(char, (stars >= 5 ? fiveStarTitle(char) : def.title) + starRow(stars))}
    <canvas class="demo" style="--c:${def.color}" aria-hidden="true"></canvas>
    <ul class="traits">${traitList(s)}</ul>
    <dl class="bars" style="--c:${def.color}">${bars(s)}</dl>
    ${ultLine(def)}${milestones(char, stars)}`;
}

// Demonstração em laço: parado, ataque, suprema.
const fx = makeFx();
let act = {};
export function playDemo(demo, char, now) {
  if (!demo?.clientWidth) return;
  const dpr = Math.min(2, devicePixelRatio || 1);
  const [w, h] = [demo.clientWidth, demo.clientHeight];
  if (demo.width !== Math.round(w * dpr)) { demo.width = Math.round(w * dpr); demo.height = Math.round(h * dpr); }
  const c = demo.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  if (calm.matches) { drawHero(c, char, w / 2, h - 16, {}); return; }

  // herói à esquerda, alvo de treino à direita: dois ataques e a suprema a cada 4 s
  const def = TOWERS[char];
  const [hero, foe] = [{ x: w * 0.27, y: h - 34 }, { x: w * 0.78, y: h - 36, id: 1 }];
  if (act.char !== char) { fx.reset(); act = { char, last: now, t: 0, shot: null }; }
  const dt = Math.min(0.05, (now - act.last) / 1000);
  const before = act.t;
  act.last = now;
  act.t = (before + dt) % 4;
  const at = (q) => before < q && act.t >= q;
  const land = () => {
    const spot = { x: foe.x, y: foe.y, element: def.stats.element, color: def.color };
    if (def.stats.splash) fx.absorb([{ kind: 'boom', ...spot, radius: 34 }]);
    fx.absorb([{ kind: 'hit', ...spot, id: 1, fromX: hero.x, fromY: hero.y, crit: false }]);
  };
  if ((at(0.7) || at(1.7)) && ATTACKS[char].pulse) {
    fx.absorb([{ kind: 'pulse', x: hero.x, y: hero.y, radius: foe.x - hero.x, element: def.stats.element, color: def.color }]);
    land();
  } else if ((at(0.7) || at(1.7)) && ATTACKS[char].beam) {
    fx.absorb([{ kind: 'beam', x: hero.x, y: hero.y, tx: w * 0.97, ty: foe.y, width: def.stats.pierce, color: def.color }]);
    land();
  } else if ((at(0.7) || at(1.7)) && ATTACKS[char].clones) {
    act.clone = { x: hero.x, y: hero.y };
  } else if (at(0.7) || at(1.7)) {
    fx.absorb([{ kind: 'shot', char, x: hero.x, y: hero.y, tx: foe.x, ty: foe.y }]);
    if (def.stats.projectileSpeed) act.shot = { x: hero.x, y: hero.y };
    else land();
  }
  if (at(2.7)) fx.absorb([{ kind: 'ult', char, x: hero.x, y: hero.y }], null, { local: true });
  if (act.clone && (act.clone.x += 150 * dt) >= foe.x) { act.clone = null; land(); }
  if (act.shot) {
    act.shot.x += def.stats.projectileSpeed * 0.6 * dt;
    act.shot.y += ((foe.y - hero.y) * def.stats.projectileSpeed * 0.6 * dt) / (foe.x - hero.x);
    if (act.shot.x >= foe.x) { act.shot = null; land(); }
  }
  fx.update(dt);
  const s = now / 1000;
  const blow = fx.hurtOf(1)?.k ?? 0;
  const beat = [0.7, 1.7].map((q) => act.t - q).find((q) => q >= 0 && q < 0.4);
  const push = beat === undefined ? 0 : beat < 0.07 ? beat / 0.07 : 1 - (beat - 0.07) / 0.33;
  if (def.stats.pool) fx.lava(c, { x: foe.x, y: foe.y + 10, radius: 30, until: 9, color: def.color }, act.t > 1 ? 0 : 9, s);
  fx.draw(c, 0);
  drawEnemy(c, 'rastejante', foe.x + blow * 6, foe.y, 0, { scale: 1.25, hurt: blow });
  drawHero(c, char, hero.x, hero.y + 20, { frame: act.t > 2.7 ? 'ult' : beat !== undefined ? 'attack' : 'idle', now: s, push });
  if (act.shot) fx.projectile(c, act.shot, char, hero, foe, s, dt);
  if (act.clone) fx.clone(c, { ...act.clone, dist: 0 }, def.color, s);
  fx.draw(c, 1);
}

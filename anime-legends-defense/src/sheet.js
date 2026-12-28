// Peças visuais de herói compartilhadas entre a partida e o menu.
import { TOWERS, CONFIG } from './data.js';
import { drawHero, RARITY } from './render.js';
import { ICONS, ROLES } from './icons.js';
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
export const badge = (r) => `<span class="rar" style="--r:${RARITY[r].color}" role="img" aria-label="${RARITY[r].name}">${RARITY[r].short}</span>`;

export const roleMark = (char) => {
  const role = ROLES[TOWERS[char].classes[0]];
  return `<span class="role" style="--k:${role.color}">${role.icon}</span>`;
};

export const pct = (v) => `${Math.round(v * 100)}%`;
// O que o herói faz, lido dos atributos atuais: melhorias aparecem aqui sem texto extra.
function traits(s) {
  return [
    s.mark && ['mark', `Marca: alvo recebe +${pct(CONFIG.markBonus)} de dano`],
    s.shred && ['stun', `Corrói ${pct(s.shred)} da armadura`],
    s.vsMarked && ['hunt', `+${pct(s.vsMarked)} de dano em marcados`],
    s.bossDamage && ['boss', `+${pct(s.bossDamage)} de dano em chefes`],
    s.execute && ['hunt', `Elimina marcados abaixo de ${pct(s.execute)} de vida`],
    s.spread && ['jump', `Em marcados, salta aos próximos (${pct(s.echo)} do dano)`],
    s.splash && ['splash', 'Explosão em área'],
    s.burn && ['burn', 'Queima e bloqueia a cura'],
    s.slow && ['slow', `Reduz ${pct(s.slow)} da velocidade`],
    s.freezeEvery && ['blizzard', `Congela a cada ${s.freezeEvery} golpes`],
    s.stunOnHit && ['stun', 'Atordoa ao acertar'],
    s.auraRate && ['aura', `Aliados próximos atacam ${pct(s.auraRate)} mais rápido`],
    s.auraDamage && ['aura', `Aliados próximos causam +${pct(s.auraDamage)} de dano`],
    s.auraRange && ['aura', `Aliados próximos alcançam ${pct(s.auraRange)} mais longe`],
    s.auraCharge && ['aura', `Supremas próximas carregam ${pct(s.auraCharge)} mais rápido`],
    s.ward && ['ward', 'Aliados próximos não são atordoados'],
    s.coreHeal && ['heal', `Cura ${s.coreHeal} de núcleo por onda`],
    s.silence && ['silence', 'Silencia: sem cura nem invocação'],
    s.targets && ['multi', `Atinge ${s.targets} alvos por vez`],
    s.detectAura ? ['eye', 'Revela invisíveis para todos'] : s.detect && ['eye', 'Enxerga invisíveis'],
    s.air ? ['air', 'Acerta voadores'] : ['noair', 'Não acerta voadores', true],
  ].filter(Boolean);
}
export const traitList = (s) => traits(s).map(([icon, text, bad]) => `<li${bad ? ' class="bad"' : ''}>${ICONS[icon]}${text}</li>`).join('');
const BARS = [['Dano', 'damage', 100, (v) => Math.round(v)], ['Cadência', 'rate', 3, (v) => `${v.toFixed(2)}/s`], ['Alcance', 'range', 240, (v) => Math.round(v)]];
export const bars = (s) => BARS.map(([name, k, max, show]) => `<dt>${name}</dt><dd><i style="width:${Math.min(100, (s[k] / max) * 100)}%"></i></dd><dd>${show(s[k])}</dd>`).join('');
export const head = (char, sub) => {
  const def = TOWERS[char];
  const role = ROLES[def.classes[0]];
  return `<header style="--r:${RARITY[def.rarity].color}"><span id="face"></span><div><h2>${def.name}</h2><small>${sub}</small></div>${badge(def.rarity)}<button class="close" aria-label="Fechar">${ICONS.close}</button></header>
    <p class="does" style="--k:${role.color}">${roleMark(char)}<span><b>${role.label}</b>${role.does}</span></p>`;
};
export const ultLine = (def) => `<p class="ultline" style="--c:${def.color}"><span class="sigil"><span>${ICONS[def.ult.kind]}</span></span><span><b>${def.ult.name}</b>${def.ult.desc}</span></p>`;

export const starRow = (n) => (n ? `<span class="stars" aria-label="${n} estrelas de repetido">${'★'.repeat(n)}</span>` : '');
export const GEM = '<svg class="gem" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10l5 6-10 12L2 9z" fill="#5fd9ff"/><path d="M7 3l5 6 5-6M2 9h20M12 9v12" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.3"/></svg>';

// Ficha completa de um herói fora de campo: usada na bandeja e na coleção.
export function heroSheet(char, stars = 0) {
  const def = TOWERS[char];
  const s = { ...def.stats, damage: def.stats.damage * (1 + CONFIG.starDamage * stars) };
  return `${head(char, def.title + starRow(stars))}
    <canvas class="demo" style="--c:${def.color}" aria-hidden="true"></canvas>
    <ul class="traits">${traitList(s)}</ul>
    <dl class="bars" style="--c:${def.color}">${bars(s)}</dl>
    ${ultLine(def)}`;
}

// Demonstração em laço: parado, ataque, suprema.
export function playDemo(demo, char, now) {
  if (!demo?.clientWidth) return;
  const dpr = Math.min(2, devicePixelRatio || 1);
  const [w, h] = [demo.clientWidth, demo.clientHeight];
  if (demo.width !== Math.round(w * dpr)) { demo.width = Math.round(w * dpr); demo.height = Math.round(h * dpr); }
  const t = calm.matches ? 0 : (now / 1000) % 4;
  const frame = t < 1 ? 'idle' : t < 1.45 ? 'attack' : t < 2 ? 'idle' : t < 2.45 ? 'attack' : t < 2.8 ? 'idle' : 'ult';
  const c = demo.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  drawHero(c, char, w / 2, h - 16, { frame, now: now / 1000 });
}

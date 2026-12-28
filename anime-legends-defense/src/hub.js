// Menu fora da partida: fases, invocação e coleção. As regras ficam em meta.js.
import { TOWERS, STAGES, ENEMIES } from './data.js';
import { GACHA, BANNERS, readSave, pool, pull, payout, toggleSquad, unlocked } from './meta.js';
import { drawBackdrop, RARITY } from './render.js';
import { ROLES } from './icons.js';
import { portrait, badge, roleMark, heroSheet, playDemo, starRow, pathList, GEM } from './sheet.js';

const $ = (id) => document.getElementById(id);
const KEY = 'ald.save.v1';
let text = null;
try { text = localStorage.getItem(KEY); } catch { /* armazenamento bloqueado: o progresso vale só nesta visita */ }
export const save = readSave(text);
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* idem */ }
}

let tab = 'fases';
let stageId = STAGES[0].id;
let bannerId = BANNERS[0].id;
let picked = null;
let note = '';

// Paga a partida uma única vez, mesmo que a página recarregue na tela de resultado.
export function finish(g, outcome) {
  if (!g.paid) {
    g.paid = payout(save, g.stage, outcome);
    persist();
  }
  return g.paid;
}

const el = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};
const face = (char, cls = '') => {
  const def = TOWERS[char];
  const b = el(`<button class="tile ${cls}" style="--r:${RARITY[def.rarity].color}" title="${def.name}"></button>`);
  b.append(portrait(char));
  b.insertAdjacentHTML('beforeend', roleMark(char));
  return b;
};

function squadStrip() {
  const strip = el('<div class="strip"><span class="faces" aria-label="Esquadrão"></span></div>');
  for (const char of save.squad) {
    const b = face(char);
    b.onclick = () => { picked = char; show('herois'); };
    strip.firstElementChild.append(b);
  }
  for (let i = save.squad.length; i < GACHA.squad; i++) {
    const b = el('<button class="tile empty" aria-label="Vaga livre">+</button>');
    b.onclick = () => show('herois');
    strip.firstElementChild.append(b);
  }
  return strip;
}

const thumbs = {};
function thumb(stage) {
  return (thumbs[stage.id] ??= drawBackdrop({ w: 640, h: 360, s: 640 / 960, ox: 0, oy: 0 }, stage));
}

function stagesScreen() {
  if (!unlocked(save, stageId)) stageId = STAGES[0].id;
  const grid = el('<div class="stages"></div>');
  STAGES.forEach((stage, i) => {
    const open = unlocked(save, stage.id);
    const { stars = 0, waves = 0 } = save.stages[stage.id] ?? {};
    const boss = ENEMIES[stage.waves.at(-1).find((q) => ENEMIES[q.enemy].boss).enemy].name;
    const b = el(`<button class="stage" id="stage-${stage.id}" ${open ? '' : 'disabled'} aria-pressed="${stage.id === stageId}">
      <span class="body"><b>${i + 1}. ${stage.name}</b>
      <span class="st">${[0, 1, 2].map((n) => `<i class="${n < stars ? 'on' : ''}">★</i>`).join('')}</span>
      <small>${open ? `${stage.waves.length} ondas. Chefe: ${boss}. ${stage.rule.name}${!stars && waves ? `. Seu melhor: onda ${waves}` : ''}` : `Vença ${STAGES[i - 1].name} para abrir`}</small></span>
      <span class="prize ${stars ? 'got' : ''}"><small>${stars ? 'Obtida' : 'Libera'}</small></span></button>`);
    b.prepend(thumb(stage));
    b.querySelector('.prize').prepend(portrait(stage.reward));
    b.onclick = () => { stageId = stage.id; render(); };
    b.ondblclick = play;
    grid.append(b);
  });
  const bar = squadStrip();
  const go = el('<button class="big" id="play">Jogar</button>');
  go.onclick = play;
  bar.append(go);
  return [grid, bar];
}
const play = () => dispatchEvent(new CustomEvent('ald:play', { detail: stageId }));

const SECRET_ART = ['despertar', 'deusa', 'vazio'];
function summonScreen() {
  const banner = BANNERS.find((b) => b.id === bannerId);
  const art = banner.featured.length ? banner.featured : SECRET_ART;
  const main = TOWERS[art[0]];
  const tabs = el('<div class="banners"></div>');
  for (const b of BANNERS) {
    const t = el(`<button aria-pressed="${b.id === bannerId}">${b.name}</button>`);
    t.onclick = () => { bannerId = b.id; render(); };
    tabs.append(t);
  }
  const box = el(`<section class="banner" style="--c:${main.color}">
    <div class="art"></div>
    <div class="info"><h2>${banner.name}</h2>
      <p>${banner.featured.length ? `Metade das vezes que sair a raridade deles, vem um destes:` : 'Todos os heróis de invocação, sem destaque. É daqui que sai qualquer Secreto.'}</p>
      <ul class="feat">${banner.featured.map((c) => `<li>${badge(TOWERS[c].rarity)}${TOWERS[c].name}<small>${TOWERS[c].job[0]}</small></li>`).join('')}</ul>
      <dl class="pity"><dt>Lendário garantido em</dt><dd>${GACHA.pityLegendary - save.pity.legendary}</dd><dt>Mítico garantido em</dt><dd>${GACHA.pityMythic - save.pity.mythic}</dd></dl>
      <div class="pulls"></div></div></section>`);
  art.forEach((c, i) => {
    const img = portrait(c);
    img.style.setProperty('--r', RARITY[TOWERS[c].rarity].color);
    img.className = `face a${i}`;
    box.firstElementChild.append(img);
  });
  for (const [n, cost] of [[1, GACHA.cost], [10, GACHA.cost10]]) {
    const b = el(`<button class="${n === 10 ? 'big' : 'big alt'}" id="pull${n}" ${!save.infinite && save.gems < cost ? 'aria-disabled="true"' : ''}>Invocar ${n}<span>${GEM}${cost}</span></button>`);
    b.onclick = () => summon(n);
    box.querySelector('.pulls').append(b);
  }
  const pc = (v) => `${(v * 100).toLocaleString('pt-BR')}%`;
  const more = el(`<details><summary>Chances, garantias e histórico</summary><div class="odds">
    <table><thead><tr><th>Raridade</th><th>Chance</th><th>Heróis</th></tr></thead><tbody>${Object.entries(GACHA.rates).reverse().map(([r, v]) => `<tr><td>${badge(r)} ${RARITY[r].name}</td><td>${pc(v)}</td><td>${pool(r).map((c) => (r === 'secret' && !Object.hasOwn(save.owned, c) ? '???' : TOWERS[c].name)).join(', ')}</td></tr>`).join('')}</tbody></table>
    <p>Invocar 10 garante um Épico ou melhor. As garantias valem para todos os portais juntos. Repetido vira estrela (+5% de dano, até ${GACHA.maxStars}); depois disso devolve cristais. Cristais só se ganham jogando.</p>
    <p class="log">${save.history.length ? `Últimas: ${save.history.slice(0, 20).map((c) => `<span style="color:${RARITY[TOWERS[c].rarity].color}">${TOWERS[c].name}</span>`).join(', ')}` : 'Você ainda não invocou ninguém.'}</p></div></details>`);
  const test = el(`<label class="toggle"><input type="checkbox" id="infgems" ${save.infinite ? 'checked' : ''}> Cristais infinitos (teste)</label>`);
  test.firstElementChild.onchange = (e) => { save.infinite = e.target.checked; persist(); render(); };
  return [tabs, box, test, more];
}

function summon(n) {
  const r = pull(save, bannerId, n);
  if (!r.ok) { note = `${r.error} Vença ondas e fases para ganhar mais.`; render(); return; }
  persist();
  render();
  const rank = Object.keys(GACHA.rates);
  const top = r.results.map((q) => TOWERS[q.char].rarity).sort((a, b) => rank.indexOf(b) - rank.indexOf(a))[0];
  const box = $('reveal');
  box.style.setProperty('--top', RARITY[top].color);
  box.classList.toggle('one', n === 1);
  $('drops').replaceChildren(...r.results.map((q, i) => {
    const def = TOWERS[q.char];
    const li = el(`<li class="drop ${rank.indexOf(def.rarity) >= 2 ? 'rare-hit' : ''}" style="--r:${RARITY[def.rarity].color};--i:${i}">${badge(def.rarity)}<b>${def.name}</b><small>${q.isNew ? '<em>Novo</em>' : q.refund ? `${GEM}+${q.refund}` : `Estrela ${q.stars}`}</small></li>`);
    li.prepend(portrait(q.char));
    return li;
  }));
  $('more').textContent = `Invocar ${n} de novo`;
  $('more').disabled = !save.infinite && save.gems < (n === 10 ? GACHA.cost10 : GACHA.cost);
  $('more').onclick = () => summon(n);
  box.hidden = false;
  box.classList.remove('play');
  void box.offsetWidth; // reinicia a animação
  box.classList.add('play');
  $('done').focus();
}

function heroesScreen() {
  const order = Object.keys(RARITY).reverse();
  const all = Object.keys(TOWERS).sort((a, b) => Object.hasOwn(save.owned, b) - Object.hasOwn(save.owned, a) || order.indexOf(TOWERS[a].rarity) - order.indexOf(TOWERS[b].rarity));
  picked ??= save.squad[0];
  const wrap = el(`<div class="heroes"><div><p class="count">${Object.keys(save.owned).length} de ${all.length} heróis e torres. Esquadrão: ${save.squad.length} de ${GACHA.squad}.</p></div><aside class="detail"></aside></div>`);
  const grids = {};
  for (const [id, role] of Object.entries(ROLES)) {
    const group = el(`<section class="group" style="--k:${role.color}"><h2>${role.label}<small>${role.does}</small></h2><div class="grid"></div></section>`);
    grids[id] = group.lastElementChild;
    wrap.firstElementChild.append(group);
  }
  for (const char of all) {
    const def = TOWERS[char];
    const own = Object.hasOwn(save.owned, char);
    const hidden = !own && def.rarity === 'secret';
    const b = face(char, `${own ? '' : 'locked'} ${save.squad.includes(char) ? 'in' : ''}`);
    b.id = `hero-${char}`;
    if (hidden) b.title = '???';
    b.setAttribute('aria-pressed', char === picked);
    b.insertAdjacentHTML('beforeend', `${badge(def.rarity)}<span class="name">${hidden ? '???' : `${def.name}<small>${def.job[0]}</small>`}</span>${starRow(save.owned[char])}${save.squad.includes(char) ? '<span class="on">No time</span>' : ''}`);
    b.onclick = () => { picked = char; render(); wrapOpen(true); };
    grids[def.role].append(b);
  }
  const def = TOWERS[picked];
  const own = Object.hasOwn(save.owned, picked);
  const side = wrap.querySelector('.detail');
  if (!own && def.rarity === 'secret') {
    side.innerHTML = `<header><h2>???</h2><button class="close" aria-label="Fechar">×</button></header><p>Um herói Secreto. A chance é de ${(GACHA.rates.secret * 100).toLocaleString('pt-BR')}% por invocação.</p>`;
  } else {
    const from = STAGES.find((s) => s.reward === picked);
    side.innerHTML = `${heroSheet(picked, save.owned[picked])}${pathList(def)}
      <button class="big" id="equip">${own ? (save.squad.includes(picked) ? 'Tirar do esquadrão' : 'Pôr no esquadrão') : from ? `Vença ${from.name}` : 'Ir para Invocar'}</button>`;
    side.querySelector('#face').append(portrait(picked));
    const b = side.querySelector('#equip');
    b.disabled = !own && Boolean(from);
    b.onclick = () => {
      if (!own) { show('invocar'); return; }
      const r = toggleSquad(save, picked);
      note = r.ok ? '' : r.error;
      persist();
      render();
      wrapOpen(!r.ok);
    };
  }
  side.querySelector('.close').onclick = () => wrapOpen(false);
  return [wrap];
}
// No celular a ficha abre como folha; no computador fica sempre ao lado.
const wrapOpen = (on) => $('screen').querySelector('.detail')?.classList.toggle('open', on);

const SCREENS = { fases: stagesScreen, invocar: summonScreen, herois: heroesScreen };
function render() {
  $('gems').textContent = save.infinite ? '∞' : save.gems.toLocaleString('pt-BR');
  for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.tab === tab);
  const nodes = SCREENS[tab]();
  if (note) nodes.unshift(el(`<p class="note" role="alert">${note}</p>`));
  note = '';
  $('screen').className = tab;
  $('screen').replaceChildren(...nodes);
}
function show(next) {
  tab = next;
  render();
  $('menu').scrollTop = 0;
}

export function openHub(next) {
  const last = STAGES.filter((s) => unlocked(save, s.id)).at(-1);
  stageId = last.id;
  $('menu').hidden = false;
  show(next);
  requestAnimationFrame(loop);
}
export function closeHub() { $('menu').hidden = true; }

function loop(now) {
  if ($('menu').hidden) return;
  const demo = $('screen').querySelector('.demo');
  if (demo) playDemo(demo, picked, now);
  requestAnimationFrame(loop);
}

for (const b of $('tabs').children) b.onclick = () => show(b.dataset.tab);
$('done').onclick = () => { $('reveal').hidden = true; };
$('skip').onclick = () => { $('reveal').classList.remove('play'); };

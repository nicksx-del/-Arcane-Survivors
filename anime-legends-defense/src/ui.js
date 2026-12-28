// HUD, entrada e laço principal. Toda ação do jogador passa por command().
import { CHALLENGES } from './meta.js';
import { createGame, stageOf, command, step, canPlace, upgradeCost, upgradeBlock, sellValue } from './sim.js';
import { computeStats, ruleOf, surge } from './combat.js';
const ELEMENT = { fire: 'Fogo', shadow: 'Sombra', ice: 'Gelo', light: 'Luz' };
import { TOWERS, ENEMIES, STAGES, CONFIG, PATHS, PRIORITIES, MAP } from './data.js';
import { draw, resetEffects, RARITY } from './render.js';
import { ICONS } from './icons.js';
import { pct, mods } from './text.js';
import { sprite, foeUrl } from './sprites.js';
import { portrait, badge, roleMark, traitList, bars, head, ultLine, heroSheet, playDemo, starRow, rankBadge, pathName, GEM } from './sheet.js';
import { openHub, closeHub, finish, save } from './hub.js';

const $ = (id) => document.getElementById(id);
const canvas = $('map');
const ctx = canvas.getContext('2d');
const PRIORITY_NAMES = { first: 'Primeiro', last: 'Último', strongest: 'Mais forte (tipo)', weakest: 'Mais fraco', boss: 'Chefe', closest: 'Mais próximo', highestHp: 'Mais vida (agora)' };
const ULT_KEYS = 'qwertyuiop';

let g = createGame({ squad: save.squad });
let view = { selected: null, placing: null, moving: null, ghost: null, showNumbers: true, cam: null };

// Encaixa a área jogável no espaço livre entre o HUD (topo) e a bandeja (base).
function fit() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const w = innerWidth;
  const h = innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const top = $('top').offsetHeight;
  const portrait = h > w;
  // em paisagem só a bandeja de heróis ocupa a base; balão e supremas ficam numa coluna à direita
  const bottom = portrait ? $('dock').offsetHeight : $('squad').offsetHeight + 10;
  const right = portrait ? 0 : $('action').offsetWidth + 14;
  const s = Math.min((w - right) / MAP.width, (h - top - bottom) / MAP.height);
  const oy = portrait ? top + 6 : top + (h - top - bottom - MAP.height * s) / 2;
  view.cam = { w: canvas.width, h: canvas.height, s: s * dpr, ox: ((w - right - MAP.width * s) / 2) * dpr, oy: oy * dpr, dpr };
  document.body.style.setProperty('--tray', `${$('squad').offsetHeight + 14}px`);
  document.body.style.setProperty('--map-bottom', `${oy + MAP.height * s}px`);
}
addEventListener('resize', fit);
const layout = new ResizeObserver(() => fit());
for (const id of ['top', 'squad', 'dock', 'action']) layout.observe($(id));
let speed = 1;
let paused = false;
let started = false;
let panelKey = '';
let ultKey = '';
let waveKey = '';
let ended = false;
let toastTimer = 0;
const shown = {};

const calm = matchMedia('(prefers-reduced-motion: reduce)');
function pulse(el, name) {
  if (calm.matches) return;
  el.classList.remove(name);
  void el.offsetWidth; // reinicia a animação
  el.classList.add(name);
}
function reward(text) {
  const n = document.createElement('span');
  n.className = 'float';
  n.textContent = text;
  $('gold').parentElement.append(n);
  setTimeout(() => n.remove(), 900);
}

function toast(message, error = false) {
  $('toast').textContent = message;
  $('toast').classList.toggle('error', error);
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 1800);
}
function act(cmd) {
  const r = command(g, cmd);
  if (!r.ok) toast(r.error, true);
  else if (cmd.type === 'place' || cmd.type === 'upgrade' || cmd.type === 'move') {
    const t = cmd.type === 'place' ? g.towers.at(-1) : g.towers.find((q) => q.id === cmd.id);
    g.events.push({ kind: 'place', x: t.x, y: t.y, color: TOWERS[t.char].color });
  }
  return r.ok;
}

function cancelModes() {
  view.placing = view.moving = view.ghost = null;
}
function choose(char) {
  if (view.placing === char) return cancelModes();
  cancelModes();
  view.placing = char;
  view.selected = null;
}

// A bandeja mostra só o esquadrão desta partida.
function buildSquad() {
  $('squad').replaceChildren(...g.squad.map((char, i) => {
    const def = TOWERS[char];
    const b = document.createElement('button');
    b.className = 'card';
    b.id = `card-${char}`;
    b.style.setProperty('--c', def.color);
    b.style.setProperty('--r', RARITY[def.rarity].color);
    b.title = `${def.name}: ${def.job[1]} (tecla ${i + 1})`;
    b.append(portrait(char));
    b.insertAdjacentHTML('beforeend', `${roleMark(char)}${badge(def.rarity)}<span class="n">${def.name}<small>${def.job[0]}</small></span><span class="pips">${'<i></i>'.repeat(CONFIG.maxCopies)}</span><span class="p"><i></i>${ICONS.gold}<b>${def.cost}</b></span><span class="state sr"></span>`);
    b.onclick = () => {
      choose(char);
      if (b.classList.contains('poor')) pulse(b, 'shake');
    };
    sprite(char, 'idle'); // já carrega os quadros
    return b;
  }));
}

function buildPreview(char) {
  $('panel').innerHTML = `${heroSheet(char, g.stars[char])}<p id="buy"></p>`;
  $('face').append(portrait(char));
  $('panel').querySelector('.close').onclick = cancelModes;
}

function buildPanel(t) {
  const panel = $('panel');
  const def = TOWERS[t.char];
  const paths = def.paths.map((path, i) => {
    const [tier, block, next] = [t.paths[i], upgradeBlock(t, i), path[t.paths[i]]];
    const top = `<span class="tier"><b>${pathName(def, i)}</b><i class="steps" role="img" aria-label="Nível ${tier} de ${PATHS.max}">${path.map((_, n) => `<i class="${n < tier ? 'on' : ''}"></i>`).join('')}</i></span>`;
    if (block) return `<div class="up p${i} shut">${top}<span>${tier ? `<b>${path[tier - 1].name}.</b> ` : ''}${block}</span></div>`;
    return `<button class="up p${i}" data-path="${i}">${top}<b>${next.name} <em>${ICONS.gold}${upgradeCost(t, i)}</em></b><span>${mods(next)}</span></button>`;
  });
  panel.innerHTML = `
    ${head(t.char, `Nível ${t.paths.join('-')}${starRow(g.stars[t.char])}`)}
    <div id="ups">${paths.join('')}</div>
    <ul class="traits" id="traits"></ul>
    <dl class="bars" id="stats" style="--c:${def.color}"></dl>
    <p class="hint" id="total"></p>
    <label>Alvo <select id="prio">${PRIORITIES.map((p) => `<option value="${p}">${PRIORITY_NAMES[p]}</option>`).join('')}</select></label>
    ${ultLine(def)}
    <div class="row"><button id="move">Reposicionar</button><button id="sell" class="danger">Vender (+${sellValue(t)})</button></div>`;
  $('face').append(portrait(t.char));
  panel.querySelector('.close').onclick = () => { view.selected = null; };
  $('prio').value = t.priority;
  $('prio').onchange = (e) => act({ type: 'priority', id: t.id, value: e.target.value });
  for (const b of panel.querySelectorAll('button.up')) b.onclick = () => act({ type: 'upgrade', id: t.id, path: Number(b.dataset.path) });
  $('move').onclick = () => { view.moving = t.id; view.placing = null; toast('Toque no novo local.'); };
  $('sell').onclick = () => { act({ type: 'sell', id: t.id }); view.selected = null; };
}

function buildWaveInfo() {
  const next = stageOf(g).waves[g.phase === 'build' ? g.wave : g.wave - 1];
  if (!next) return;
  const n = g.phase === 'build' ? g.wave + 1 : g.wave;
  const boost = surge(g); // só a Fenda do Caos
  $('wavetitle').textContent = (g.phase === 'build' ? `Próxima: onda ${n}` : `Onda ${n} em combate`) + (boost ? ` · ${ELEMENT[boost]} +${pct(ruleOf(g).bonus)}` : '');
  const totals = next.reduce((m, { enemy, count }) => m.set(enemy, (m.get(enemy) ?? 0) + count), new Map());
  $('wavelist').replaceChildren(...[...totals].map(([type, count]) => {
    const li = document.createElement('li');
    const img = new Image();
    img.src = foeUrl(type);
    img.alt = '';
    li.append(img, `${ENEMIES[type].name} ×${count}`);
    return li;
  }));
}

function buildUlts() {
  $('ults').replaceChildren(...g.towers.map((t) => {
    const def = TOWERS[t.char];
    const b = document.createElement('button');
    b.className = 'ult';
    b.dataset.id = t.id;
    b.style.setProperty('--c', def.color);
    b.title = `${def.ult.name} (${def.name}): ${def.ult.desc}`;
    const key = ULT_KEYS[g.towers.indexOf(t)] ?? '';
    b.innerHTML = `<span class="sigil"><span>${ICONS[def.ult.kind]}</span></span><kbd>${key.toUpperCase()}</kbd><span class="cd"></span>`;
    b.onclick = () => {
      if (act({ type: 'ult', id: t.id })) {
        pulse(b, 'fired');
        pulse($('flash'), 'flash');
        $('flash').style.setProperty('--flash', def.color);
      }
    };
    return b;
  }));
}

// Dica do primeiro tipo de inimigo que ainda não apareceu nesta fase.
function waveTip(n) {
  const { waves } = stageOf(g);
  const seen = new Set(waves.slice(0, n - 1).flat().map((q) => q.enemy));
  const fresh = waves[n - 1]?.find((q) => !seen.has(q.enemy) && ENEMIES[q.enemy].tip);
  if (fresh) return ENEMIES[fresh.enemy].tip;
  return n === 1 ? ruleOf(g).tip : '';
}
const wavesWon = () => (g.phase === 'won' || g.phase === 'build' ? g.wave : g.wave - 1);

function showResult() {
  const won = g.phase === 'won';
  const stage = stageOf(g);
  const { gems, rank, reward, challenge, missions = [] } = finish(g, { won, waves: wavesWon(), core: g.core, squad: g.squad, team: g.towers.map((t) => t.char) });
  const next = won ? STAGES[STAGES.indexOf(stage) + 1] : null;
  $('r-title').textContent = won ? 'Vitória' : 'O núcleo caiu';
  $('r-rank').innerHTML = rankBadge(rank);
  $('r-text').textContent = won ? `${stage.name}. Núcleo restante: ${g.core}/${CONFIG.core}.` : `${stage.name}, onda ${g.wave} de ${stage.waves.length}. ${waveTip(g.wave) || 'Ajuste o esquadrão e tente de novo.'}`;
  $('r-gems').innerHTML = `${GEM}+${gems}`;
  $('r-extra').innerHTML = [challenge && `Desafio cumprido: ${CHALLENGES[stage.id].text}`, ...missions.map((m) => `Missão do dia: ${m}`)].filter(Boolean).map((t) => `<li>${t}</li>`).join('');
  $('r-reward').hidden = !reward;
  if (reward) {
    $('r-reward').innerHTML = `<span><small>Nova torre liberada</small><b>${TOWERS[reward].name}</b>Coloque no esquadrão em Heróis.</span>`;
    $('r-reward').prepend(portrait(reward));
  }
  const total = g.towers.reduce((s, t) => s + t.damageDone, 0) || 1;
  $('r-stats').innerHTML = `<li><span>Inimigos derrotados</span><b>${g.kills}</b></li>` + [...g.towers]
    .sort((a, b) => b.damageDone - a.damageDone).slice(0, 5)
    .map((t) => `<li><span>${TOWERS[t.char].name}</span><b>${Math.round((t.damageDone / total) * 100)}% do dano</b></li>`).join('');
  $('next').hidden = !next;
  $('next').onclick = () => startStage(next.id);
  $('again').classList.toggle('big', !next);
  $('result').hidden = false;
}

function hud() {
  $('core').textContent = `${g.core}/${CONFIG.core}`;
  $('gold').textContent = g.infinite ? '∞' : g.gold;
  $('wave').textContent = `${g.wave}/${stageOf(g).waves.length}`;
  $('corebar').style.width = `${(g.core / CONFIG.core) * 100}%`;
  if (g.core < shown.core) pulse($('core').parentElement, 'hurt');
  if (g.gold > shown.gold + 60) reward(`+${g.gold - shown.gold}`);
  if (g.gold !== shown.gold) pulse($('gold'), 'bump');
  Object.assign(shown, { core: g.core, gold: g.gold });
  for (const char of g.squad) {
    const card = $(`card-${char}`);
    const copies = g.towers.filter((t) => t.char === char).length;
    const full = copies >= CONFIG.maxCopies;
    const missing = g.infinite ? 0 : TOWERS[char].cost - g.gold;
    const state = full ? 'No limite' : missing > 0 ? `Faltam ${missing}` : copies ? `${copies} de ${CONFIG.maxCopies}` : '';
    const label = card.querySelector('.state');
    if (label.textContent !== state) label.textContent = state;
    card.classList.toggle('poor', full || missing > 0);
    card.classList.toggle('active', view.placing === char);
    card.setAttribute('aria-pressed', view.placing === char);
    card.style.setProperty('--have', full ? 0 : g.infinite ? 1 : Math.min(1, g.gold / TOWERS[char].cost));
    [...card.querySelectorAll('.pips i')].forEach((pip, n) => pip.classList.toggle('on', n < copies));
  }
  $('start').disabled = g.phase !== 'build';
  const startLabel = g.phase === 'build' ? `Iniciar onda ${g.wave + 1}` : 'Em combate';
  if ($('start').textContent !== startLabel) $('start').textContent = startLabel;
  $('tip').textContent = g.phase !== 'build' ? '' : g.towers.length ? waveTip(g.wave + 1) : g.wave ? 'Posicione seus heróis no mapa.' : ruleOf(g).tip;
  if (shown.paused !== paused) {
    shown.paused = paused;
    $('pause').innerHTML = paused ? ICONS.play : ICONS.pause;
    $('pause').setAttribute('aria-label', paused ? 'Continuar' : 'Pausar');
    $('pause').setAttribute('aria-pressed', paused);
    $('paused').hidden = !paused;
  }
  if ($('speedv').textContent !== `${speed}×`) $('speedv').textContent = `${speed}×`;

  const wk = `${g.wave}:${g.phase}`;
  if (wk !== waveKey) { waveKey = wk; buildWaveInfo(); }

  const t = g.towers.find((q) => q.id === view.selected);
  if (!t) view.selected = null;
  const preview = t ? null : view.placing;
  document.body.classList.toggle('inspecting', Boolean(t || preview));
  document.body.classList.toggle('choosing', Boolean(preview));
  const pk = t ? `${t.id}:${t.paths}` : preview ?? 'none';
  if (pk !== panelKey) {
    panelKey = pk;
    $('panel').scrollTop = 0;
    if (t) buildPanel(t);
    else if (preview) buildPreview(preview);
  }
  if (preview) {
    const missing = g.infinite ? 0 : TOWERS[preview].cost - g.gold;
    const full = g.towers.filter((q) => q.char === preview).length >= CONFIG.maxCopies;
    const text = full ? `Limite de ${CONFIG.maxCopies} em campo` : missing > 0 ? `Faltam ${missing} de ouro` : 'Toque no mapa para posicionar';
    if ($('buy').textContent !== text) $('buy').textContent = text;
    $('buy').classList.toggle('no', full || missing > 0);
  }
  if (t) {
    const s = computeStats(g, t);
    for (const [id, html] of [['stats', bars(s)], ['traits', traitList(s)], ['total', `Crítico ${pct(s.critChance)}. Dano causado: ${Math.round(t.damageDone)}`]]) {
      if (shown[id] !== html || !$(id).firstChild) { shown[id] = html; $(id).innerHTML = html; }
    }
    for (const b of $('panel').querySelectorAll('button.up')) b.disabled = !g.infinite && g.gold < upgradeCost(t, Number(b.dataset.path));
    $('move').disabled = g.phase !== 'build';
  }

  const uk = g.towers.map((q) => q.id).join();
  if (uk !== ultKey) { ultKey = uk; buildUlts(); }
  for (const b of $('ults').children) {
    const tower = g.towers.find((q) => q.id === Number(b.dataset.id));
    if (!tower) continue;
    const def = TOWERS[tower.char];
    const ready = tower.charge >= 1;
    const left = Math.ceil((1 - tower.charge) * def.ult.cooldown * (1 - computeStats(g, tower).cdr));
    b.style.setProperty('--fill', `${tower.charge * 100}%`);
    b.classList.toggle('ready', ready);
    b.disabled = g.phase !== 'wave' || !ready || tower.stun > 0;
    const cd = tower.stun > 0 ? 'atordoado' : ready ? 'pronta' : `${left}s`;
    if (b.lastChild.textContent !== cd) {
      b.lastChild.textContent = cd;
      b.setAttribute('aria-label', `${def.ult.name} de ${def.name}: ${cd}`);
    }
  }
}

function toMap(e) {
  const { s, ox, oy, dpr } = view.cam;
  return { x: (e.clientX * dpr - ox) / s, y: (e.clientY * dpr - oy) / s };
}
function ghostAt({ x, y }) {
  const moving = g.towers.find((t) => t.id === view.moving);
  const char = view.placing ?? moving?.char;
  view.ghost = char ? { x, y, char, valid: canPlace(g, x, y, moving?.id) } : null;
}
canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') ghostAt(toMap(e)); });
canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') view.ghost = null; });
canvas.addEventListener('pointerdown', (e) => {
  const p = toMap(e);
  if (view.placing || view.moving) {
    // no toque, o 1º toque mostra alcance e o 2º (perto) confirma: evita erro em tela pequena
    const confirmed = e.pointerType === 'mouse' || (view.ghost && Math.hypot(view.ghost.x - p.x, view.ghost.y - p.y) < 45);
    if (!confirmed) {
      ghostAt(p);
      toast(view.ghost?.valid ? 'Toque de novo para confirmar.' : 'Posição inválida.');
      return;
    }
    const at = e.pointerType === 'mouse' ? p : view.ghost;
    const ok = view.moving
      ? act({ type: 'move', id: view.moving, x: at.x, y: at.y })
      : act({ type: 'place', char: view.placing, x: at.x, y: at.y });
    if (ok) {
      // não abre o painel sozinho: ele cobriria o botão de iniciar a onda
      view.selected = null;
      cancelModes();
      toast('Pronto. Toque no herói para melhorar ou mudar o alvo.');
    }
    return;
  }
  const hit = g.towers.find((t) => Math.hypot(t.x - p.x, t.y - p.y) <= 34);
  view.selected = hit?.id ?? null;
});

$('start').onclick = () => act({ type: 'startWave' });
$('pause').onclick = () => { paused = !paused; };
$('speed').onclick = () => { speed = (speed % 3) + 1; };
$('numbers').onchange = (e) => { view.showNumbers = e.target.checked; };
$('softfx').onchange = (e) => { view.softFx = e.target.checked; };
$('infinite').onchange = (e) => { g.infinite = e.target.checked; };

function startStage(stage) {
  g = createGame({ stage, squad: [...save.squad], stars: { ...save.owned } });
  view = { ...view, selected: null, placing: null, moving: null, ghost: null };
  begin();
}
function begin() {
  panelKey = ultKey = waveKey = '';
  delete shown.core;
  delete shown.gold;
  g.infinite = $('infinite').checked;
  ended = paused = false;
  started = true;
  acc = 0;
  resetEffects();
  buildSquad();
  closeHub();
  $('result').hidden = true;
  fit();
}
function toHub(tab) {
  started = false;
  paused = false;
  $('paused').hidden = true;
  $('result').hidden = true;
  openHub(tab);
}
$('again').onclick = () => startStage(g.stage);
$('stages').onclick = () => toHub('fases');
$('leave').onclick = () => {
  const { gems } = finish(g, { won: false, waves: wavesWon(), core: g.core });
  if (gems) toast(`+${gems} cristais pelas ondas vencidas`);
  toHub('fases');
};
addEventListener('keydown', (e) => {
  if (!started || e.repeat || e.target.tagName === 'SELECT') return;
  const n = Number(e.key);
  if (n >= 1 && n <= g.squad.length) choose(g.squad[n - 1]);
  else if (ULT_KEYS.includes(e.key.toLowerCase())) $('ults').children[ULT_KEYS.indexOf(e.key.toLowerCase())]?.click();
  else if (e.key === 'Escape') { cancelModes(); view.selected = null; }
  else if (e.code === 'Space') {
    e.preventDefault();
    if (g.phase === 'build') act({ type: 'startWave' });
    else paused = !paused;
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && g.phase === 'wave') paused = true; });

let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  if (started && !paused) {
    acc += dt * speed;
    while (acc >= 1 / 60) {
      step(g, 1 / 60);
      acc -= 1 / 60;
    }
  }
  if (g.phase === 'build' && $('auto').checked && started && !paused && g.wave > 0) command(g, { type: 'startWave' });
  if (started) {
    hud();
    if (view.placing) playDemo($('panel').querySelector('.demo'), view.placing, now);
    draw(ctx, g, view, paused ? 0 : dt, g.time);
  }
  if (started && !ended && (g.phase === 'won' || g.phase === 'lost')) {
    ended = true;
    showResult();
  }
  requestAnimationFrame(frame);
}

// preserva a partida quando a página é republicada no claude.ai
window.claude?.hot?.snapshot(() => ({ g, started }));
const boot = (data) => {
  const known = data?.started && STAGES.some((q) => q.id === data.g?.stage) && data.g.squad?.every((c) => Object.hasOwn(TOWERS, c)) && data.g.towers?.every((t) => Object.hasOwn(TOWERS, t.char) && t.paths) && data.g.rules;
  if (known) { g = data.g; begin(); } else openHub('fases');
  requestAnimationFrame(frame);
};
addEventListener('ald:play', (e) => startStage(e.detail));
if (window.claude?.hot?.ready) window.claude.hot.ready(boot);
else boot(window.claude?.hot?.data);

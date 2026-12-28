// HUD, entrada e laço principal. Toda ação do jogador passa por command().
import { createGame, command, step, canPlace, upgradeCost, sellValue } from './sim.js';
import { computeStats } from './combat.js';
import { TOWERS, ENEMIES, WAVES, WAVE_HINTS, CONFIG, PRIORITIES } from './data.js';
import { draw, drawHero, drawEnemy, resetEffects } from './render.js';

const $ = (id) => document.getElementById(id);
const canvas = $('map');
const ctx = canvas.getContext('2d');
const SAVE_KEY = 'ald.best.v1';
const PRIORITY_NAMES = { first: 'Primeiro', last: 'Último', strongest: 'Mais forte (tipo)', weakest: 'Mais fraco', boss: 'Chefe', closest: 'Mais próximo', highestHp: 'Mais vida (agora)' };
const CHARS = Object.keys(TOWERS);

let g = createGame();
let view = { selected: null, placing: null, moving: null, ghost: null, showNumbers: true };
let speed = 1;
let paused = false;
let started = false;
let panelKey = '';
let ultKey = '';
let waveKey = '';
let ended = false;
let toastTimer = 0;

function toast(message) {
  $('toast').textContent = message;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 1800);
}
function act(cmd) {
  const r = command(g, cmd);
  if (!r.ok) toast(r.error);
  return r.ok;
}

function loadBest() {
  try {
    const best = JSON.parse(localStorage.getItem(SAVE_KEY));
    return best && Number.isInteger(best.wave) && Number.isFinite(best.core) ? best : null;
  } catch {
    return null;
  }
}
function saveBest(result) {
  const best = loadBest();
  const better = !best || result.wave > best.wave || (result.wave === best.wave && result.core > best.core);
  if (!better) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(result)); } catch { /* armazenamento indisponível: só não guarda o recorde */ }
}
function showBest() {
  const best = loadBest();
  $('best').textContent = best ? `Seu recorde: ${best.won ? 'vitória' : `onda ${best.wave}`} · núcleo ${best.core}` : '';
}

function portrait(char, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size * 2;
  c.style.width = c.style.height = `${size}px`;
  drawHero(c.getContext('2d'), char, size * 0.9, size * 1.25, (size * 2) / 56);
  return c;
}

function cancelModes() {
  view.placing = view.moving = view.ghost = null;
}
function choose(char) {
  if (view.placing === char) return cancelModes();
  cancelModes();
  view.placing = char;
  view.selected = null;
  toast(`${TOWERS[char].name}: ${TOWERS[char].passive}`);
}

CHARS.forEach((char, i) => {
  const def = TOWERS[char];
  const b = document.createElement('button');
  b.className = 'card';
  b.id = `card-${char}`;
  b.style.setProperty('--c', def.color);
  b.title = `${def.title} — ${def.classes.join(' / ')}\n${def.passive}`;
  b.append(portrait(char, 46));
  b.insertAdjacentHTML('beforeend', `<span class="n">${def.name.split(' ')[0]}</span><span class="k">${def.classes[0]}</span><span class="p">${def.cost} ouro</span><kbd>${i + 1}</kbd>`);
  b.onclick = () => choose(char);
  $('squad').append(b);
});

function buildPanel(t) {
  const panel = $('panel');
  if (!t) {
    panel.innerHTML = '<p class="hint">Escolha um personagem abaixo e toque no mapa. Toque em um personagem posicionado para melhorar, mudar o alvo ou vender.</p>';
    return;
  }
  const def = TOWERS[t.char];
  const cost = upgradeCost(t);
  const options = cost === null ? [] : t.level === 1 ? [[null, def.upgrades[0]]] : Object.entries(def.branches);
  panel.innerHTML = `
    <header><span id="face"></span><div><h2 style="color:${def.color}">${def.name}</h2><small>${def.title} · ${def.classes.join(' / ')} · nível ${t.level}${t.branch ? ` (${def.branches[t.branch].name})` : ''}</small></div></header>
    <p class="hint">${def.passive}</p>
    <dl id="stats"></dl>
    <label>Alvo <select id="prio">${PRIORITIES.map((p) => `<option value="${p}">${PRIORITY_NAMES[p]}</option>`).join('')}</select></label>
    <div id="ups">${options.map(([branch, u]) => `<button class="up" data-branch="${branch ?? ''}"><b>${u.name} <em>${cost}</em></b><span>${u.desc}</span></button>`).join('') || '<p class="hint">Nível máximo.</p>'}</div>
    <p class="hint"><b>Suprema — ${def.ult.name}:</b> ${def.ult.desc}</p>
    <div class="row"><button id="move">Reposicionar</button><button id="sell" class="danger">Vender (+${sellValue(t)})</button></div>`;
  $('face').append(portrait(t.char, 40));
  $('prio').value = t.priority;
  $('prio').onchange = (e) => act({ type: 'priority', id: t.id, value: e.target.value });
  for (const b of panel.querySelectorAll('.up')) b.onclick = () => act({ type: 'upgrade', id: t.id, branch: b.dataset.branch || undefined });
  $('move').onclick = () => { view.moving = t.id; view.placing = null; toast('Toque no novo local.'); };
  $('sell').onclick = () => { act({ type: 'sell', id: t.id }); view.selected = null; };
}

function buildWaveInfo() {
  const next = WAVES[g.phase === 'build' ? g.wave : g.wave - 1];
  if (!next) return;
  const n = g.phase === 'build' ? g.wave + 1 : g.wave;
  $('wavetitle').textContent = g.phase === 'build' ? `Próxima: onda ${n}` : `Onda ${n} em andamento`;
  const totals = next.reduce((m, { enemy, count }) => m.set(enemy, (m.get(enemy) ?? 0) + count), new Map());
  $('wavelist').replaceChildren(...[...totals].map(([type, count]) => {
    const li = document.createElement('li');
    const c = document.createElement('canvas');
    c.width = c.height = 52;
    drawEnemy(c.getContext('2d'), type, 26, 28, 0, { scale: 13 / ENEMIES[type].size });
    li.append(c, `${ENEMIES[type].name} ×${count}`);
    return li;
  }));
  $('wavehint').textContent = WAVE_HINTS[n] ?? '';
}

function buildUlts() {
  $('ults').replaceChildren(...g.towers.map((t) => {
    const b = document.createElement('button');
    b.className = 'ult';
    b.dataset.id = t.id;
    b.style.setProperty('--c', TOWERS[t.char].color);
    b.title = `${TOWERS[t.char].ult.name}: ${TOWERS[t.char].ult.desc}`;
    b.setAttribute('aria-label', `Suprema de ${TOWERS[t.char].name}: ${TOWERS[t.char].ult.name}`);
    b.append(portrait(t.char, 30));
    b.insertAdjacentHTML('beforeend', `<span>${TOWERS[t.char].ult.name}</span>`);
    b.onclick = () => act({ type: 'ult', id: t.id });
    return b;
  }));
}

function showResult() {
  const won = g.phase === 'won';
  saveBest({ wave: g.wave, core: g.core, won });
  $('r-title').textContent = won ? 'Vitória' : 'O núcleo caiu';
  $('r-text').textContent = won ? `O Véu recuou. Núcleo restante: ${g.core}/${CONFIG.core}.` : `Você chegou à onda ${g.wave} de ${WAVES.length}. ${WAVE_HINTS[g.wave] ?? 'Ajuste a composição e tente de novo.'}`;
  const total = g.towers.reduce((s, t) => s + t.damageDone, 0) || 1;
  $('r-stats').innerHTML = `<li><span>Inimigos derrotados</span><b>${g.kills}</b></li>` + [...g.towers]
    .sort((a, b) => b.damageDone - a.damageDone)
    .map((t) => `<li><span>${TOWERS[t.char].name}</span><b>${Math.round((t.damageDone / total) * 100)}% do dano</b></li>`).join('');
  $('result').hidden = false;
}

function hud() {
  $('core').textContent = `${g.core}/${CONFIG.core}`;
  $('gold').textContent = g.gold;
  $('wave').textContent = `${g.wave}/${WAVES.length}`;
  for (const char of CHARS) {
    const card = $(`card-${char}`);
    const full = g.towers.filter((t) => t.char === char).length >= CONFIG.maxCopies;
    card.classList.toggle('poor', full || g.gold < TOWERS[char].cost);
    card.classList.toggle('active', view.placing === char);
    card.setAttribute('aria-pressed', view.placing === char);
  }
  $('start').disabled = g.phase !== 'build';
  $('start').textContent = g.phase === 'build' ? `Iniciar onda ${g.wave + 1}` : 'Onda em andamento';
  $('pause').textContent = paused ? 'Continuar' : 'Pausar';
  $('speed').textContent = `${speed}x`;

  const wk = `${g.wave}:${g.phase}`;
  if (wk !== waveKey) { waveKey = wk; buildWaveInfo(); }

  const t = g.towers.find((q) => q.id === view.selected);
  if (!t) view.selected = null;
  const pk = t ? `${t.id}:${t.level}` : 'none';
  if (pk !== panelKey) { panelKey = pk; buildPanel(t); }
  if (t) {
    const s = computeStats(g, t);
    const html = `<dt>Dano</dt><dd>${Math.round(s.damage)}</dd><dt>Ataques/s</dt><dd>${s.rate.toFixed(2)}</dd><dt>Alcance</dt><dd>${Math.round(s.range)}</dd><dt>Crítico</dt><dd>${Math.round(s.critChance * 100)}%</dd><dt>Total causado</dt><dd>${Math.round(t.damageDone)}</dd>`;
    if ($('stats').innerHTML !== html) $('stats').innerHTML = html;
    const cost = upgradeCost(t);
    for (const b of $('panel').querySelectorAll('.up')) b.disabled = g.gold < cost;
    $('move').disabled = g.phase !== 'build';
  }

  const uk = g.towers.map((q) => q.id).join();
  if (uk !== ultKey) { ultKey = uk; buildUlts(); }
  for (const b of $('ults').children) {
    const tower = g.towers.find((q) => q.id === Number(b.dataset.id));
    if (!tower) continue;
    b.style.setProperty('--fill', `${tower.charge * 100}%`);
    b.disabled = g.phase !== 'wave' || tower.charge < 1 || tower.stun > 0;
  }
}

function toMap(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height };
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
      view.selected = view.moving ?? g.towers.at(-1).id;
      cancelModes();
    }
    return;
  }
  const hit = g.towers.find((t) => Math.hypot(t.x - p.x, t.y - p.y) <= 34);
  view.selected = hit?.id ?? null;
});

$('start').onclick = () => act({ type: 'startWave' });
$('pause').onclick = () => { paused = !paused; };
$('speed').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 3 : 1; };
$('numbers').onchange = (e) => { view.showNumbers = e.target.checked; };
$('play').onclick = () => { started = true; $('menu').hidden = true; };
$('again').onclick = () => {
  g = createGame();
  view = { ...view, selected: null, placing: null, moving: null, ghost: null };
  panelKey = ultKey = waveKey = '';
  ended = false;
  paused = false;
  resetEffects();
  $('result').hidden = true;
};
addEventListener('keydown', (e) => {
  if (!started || e.repeat || e.target.tagName === 'SELECT') return;
  const n = Number(e.key);
  if (n >= 1 && n <= CHARS.length) choose(CHARS[n - 1]);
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
  draw(ctx, g, view, paused ? 0 : dt, g.time);
  hud();
  if (!ended && (g.phase === 'won' || g.phase === 'lost')) {
    ended = true;
    showResult();
  }
  requestAnimationFrame(frame);
}

// preserva a partida quando a página é republicada no claude.ai
window.claude?.hot?.snapshot(() => ({ g, started }));
const boot = (data) => {
  if (data?.g?.towers) { g = data.g; started = data.started; $('menu').hidden = started; }
  showBest();
  requestAnimationFrame(frame);
};
if (window.claude?.hot?.ready) window.claude.hot.ready(boot);
else boot(window.claude?.hot?.data);

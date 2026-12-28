// HUD, entrada e laço principal. Toda ação do jogador passa por command().
import { createGame, command, step, canPlace, upgradeCost, sellValue } from './sim.js';
import { computeStats } from './combat.js';
import { TOWERS, ENEMIES, WAVES, WAVE_HINTS, CONFIG, PRIORITIES, MAP } from './data.js';
import { draw, drawHero, drawEnemy, resetEffects, RARITY } from './render.js';
import { ICONS, ROLES } from './icons.js';
import { faceUrl } from './sprites.js';

const $ = (id) => document.getElementById(id);
const canvas = $('map');
const ctx = canvas.getContext('2d');
const SAVE_KEY = 'ald.best.v1';
const PRIORITY_NAMES = { first: 'Primeiro', last: 'Último', strongest: 'Mais forte (tipo)', weakest: 'Mais fraco', boss: 'Chefe', closest: 'Mais próximo', highestHp: 'Mais vida (agora)' };
const CHARS = Object.keys(TOWERS);
const ULT_KEYS = 'qwertyuiop';

let g = createGame();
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

function portrait(char) {
  const img = new Image();
  img.className = 'face';
  img.alt = '';
  img.draggable = false;
  img.src = faceUrl(char);
  return img;
}
const badge = (r) => `<span class="rar" style="--r:${RARITY[r].color}" role="img" aria-label="${RARITY[r].name}">${RARITY[r].short}</span>`;

const roleMark = (char) => {
  const role = ROLES[TOWERS[char].classes[0]];
  return `<span class="role" style="--k:${role.color}">${role.icon}</span>`;
};

const pct = (v) => `${Math.round(v * 100)}%`;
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
    s.targets && ['multi', `Atinge ${s.targets} alvos por vez`],
    s.detectAura ? ['eye', 'Revela invisíveis para todos'] : s.detect && ['eye', 'Enxerga invisíveis'],
    s.air ? ['air', 'Acerta voadores'] : ['noair', 'Não acerta voadores', true],
  ].filter(Boolean);
}
const traitList = (s) => traits(s).map(([icon, text, bad]) => `<li${bad ? ' class="bad"' : ''}>${ICONS[icon]}${text}</li>`).join('');
const BARS = [['Dano', 'damage', 100, (v) => Math.round(v)], ['Cadência', 'rate', 3, (v) => `${v.toFixed(2)}/s`], ['Alcance', 'range', 240, (v) => Math.round(v)]];
const bars = (s) => BARS.map(([name, k, max, show]) => `<dt>${name}</dt><dd><i style="width:${Math.min(100, (s[k] / max) * 100)}%"></i></dd><dd>${show(s[k])}</dd>`).join('');
const head = (char, sub) => {
  const def = TOWERS[char];
  const role = ROLES[def.classes[0]];
  return `<header style="--r:${RARITY[def.rarity].color}"><span id="face"></span><div><h2>${def.name}</h2><small>${sub}</small></div>${badge(def.rarity)}<button id="close" aria-label="Fechar">${ICONS.close}</button></header>
    <p class="does" style="--k:${role.color}">${roleMark(char)}<span><b>${role.label}</b>${role.does}</span></p>`;
};
const ultLine = (def) => `<p class="ultline" style="--c:${def.color}"><span class="sigil"><span>${ICONS[def.ult.kind]}</span></span><span><b>${def.ult.name}</b>${def.ult.desc}</span></p>`;

// Ficha do herói escolhido na bandeja, antes de posicionar.
function buildPreview(char) {
  const def = TOWERS[char];
  $('panel').innerHTML = `${head(char, def.title)}
    <canvas id="demo" style="--c:${def.color}" aria-hidden="true"></canvas>
    <ul class="traits">${traitList(def.stats)}</ul>
    <dl class="bars" style="--c:${def.color}">${bars(def.stats)}</dl>
    ${ultLine(def)}
    <p id="buy"></p>`;
  $('face').append(portrait(char));
  $('close').onclick = cancelModes;
}
// Demonstração em laço: parado, ataque, suprema.
function playDemo(char, now) {
  const demo = $('demo');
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

function cancelModes() {
  view.placing = view.moving = view.ghost = null;
}
function choose(char) {
  if (view.placing === char) return cancelModes();
  cancelModes();
  view.placing = char;
  view.selected = null;
}

CHARS.forEach((char, i) => {
  const def = TOWERS[char];
  const b = document.createElement('button');
  b.className = 'card';
  b.id = `card-${char}`;
  b.style.setProperty('--c', def.color);
  b.style.setProperty('--r', RARITY[def.rarity].color);
  const role = ROLES[def.classes[0]];
  b.title = `${def.name}: ${role.does} (tecla ${i + 1})`;
  b.append(portrait(char));
  b.insertAdjacentHTML('beforeend', `${roleMark(char)}${badge(def.rarity)}<span class="n">${def.name}<small>${role.label}</small></span><span class="pips">${'<i></i>'.repeat(CONFIG.maxCopies)}</span><span class="p"><i></i>${ICONS.gold}<b>${def.cost}</b></span><span class="state sr"></span>`);
  b.onclick = () => {
    choose(char);
    if (b.classList.contains('poor')) pulse(b, 'shake');
  };
  $('squad').append(b);
  const li = document.createElement('li');
  li.append(portrait(char));
  li.insertAdjacentHTML('beforeend', `${roleMark(char)}<b>${def.name}</b><small style="color:${role.color}">${role.label}</small>`);
  $('lineup').append(li);
});

function buildPanel(t) {
  const panel = $('panel');
  const def = TOWERS[t.char];
  const cost = upgradeCost(t);
  const options = cost === null ? [] : t.level === 1 ? [[null, def.upgrades[0]]] : Object.entries(def.branches);
  panel.innerHTML = `
    ${head(t.char, `Nível ${t.level}${t.branch ? `, ${def.branches[t.branch].name}` : ''}`)}
    <ul class="traits" id="traits"></ul>
    <dl class="bars" id="stats" style="--c:${def.color}"></dl>
    <p class="hint" id="total"></p>
    <label>Alvo <select id="prio">${PRIORITIES.map((p) => `<option value="${p}">${PRIORITY_NAMES[p]}</option>`).join('')}</select></label>
    <div id="ups">${options.map(([branch, u]) => `<button class="up" data-branch="${branch ?? ''}"><b>${u.name} <em>${ICONS.gold}${cost}</em></b><span>${u.desc}</span></button>`).join('') || '<p class="hint">Nível máximo.</p>'}</div>
    ${ultLine(def)}
    <div class="row"><button id="move">Reposicionar</button><button id="sell" class="danger">Vender (+${sellValue(t)})</button></div>`;
  $('face').append(portrait(t.char));
  $('close').onclick = () => { view.selected = null; };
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
  $('wavetitle').textContent = g.phase === 'build' ? `Próxima: onda ${n}` : `Onda ${n} em combate`;
  const totals = next.reduce((m, { enemy, count }) => m.set(enemy, (m.get(enemy) ?? 0) + count), new Map());
  $('wavelist').replaceChildren(...[...totals].map(([type, count]) => {
    const li = document.createElement('li');
    const c = document.createElement('canvas');
    c.width = c.height = 52;
    drawEnemy(c.getContext('2d'), type, 26, 28, 0, { scale: 13 / ENEMIES[type].size });
    li.append(c, `${ENEMIES[type].name} ×${count}`);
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
  $('corebar').style.width = `${(g.core / CONFIG.core) * 100}%`;
  if (g.core < shown.core) pulse($('core').parentElement, 'hurt');
  if (g.gold > shown.gold + 60) reward(`+${g.gold - shown.gold}`);
  if (g.gold !== shown.gold) pulse($('gold'), 'bump');
  Object.assign(shown, { core: g.core, gold: g.gold });
  for (const char of CHARS) {
    const card = $(`card-${char}`);
    const copies = g.towers.filter((t) => t.char === char).length;
    const full = copies >= CONFIG.maxCopies;
    const missing = TOWERS[char].cost - g.gold;
    const state = full ? 'No limite' : missing > 0 ? `Faltam ${missing}` : copies ? `${copies} de ${CONFIG.maxCopies}` : '';
    const label = card.querySelector('.state');
    if (label.textContent !== state) label.textContent = state;
    card.classList.toggle('poor', full || missing > 0);
    card.classList.toggle('active', view.placing === char);
    card.setAttribute('aria-pressed', view.placing === char);
    card.style.setProperty('--have', full ? 0 : Math.min(1, g.gold / TOWERS[char].cost));
    [...card.querySelectorAll('.pips i')].forEach((pip, n) => pip.classList.toggle('on', n < copies));
  }
  $('start').disabled = g.phase !== 'build';
  const startLabel = g.phase === 'build' ? `Iniciar onda ${g.wave + 1}` : 'Em combate';
  if ($('start').textContent !== startLabel) $('start').textContent = startLabel;
  $('tip').textContent = g.towers.length ? WAVE_HINTS[g.phase === 'build' ? g.wave + 1 : g.wave] ?? '' : 'Posicione seus heróis no mapa.';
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
  const pk = t ? `${t.id}:${t.level}` : preview ?? 'none';
  if (pk !== panelKey) {
    panelKey = pk;
    $('panel').scrollTop = 0;
    if (t) buildPanel(t);
    else if (preview) buildPreview(preview);
  }
  if (preview) {
    const missing = TOWERS[preview].cost - g.gold;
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
    const cost = upgradeCost(t);
    for (const b of $('panel').querySelectorAll('.up')) b.disabled = g.gold < cost;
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
$('play').onclick = () => { started = true; $('menu').hidden = true; fit(); };
$('again').onclick = () => {
  g = createGame();
  view = { ...view, selected: null, placing: null, moving: null, ghost: null };
  panelKey = ultKey = waveKey = '';
  delete shown.core;
  delete shown.gold;
  ended = false;
  paused = false;
  resetEffects();
  $('result').hidden = true;
};
addEventListener('keydown', (e) => {
  if (!started || e.repeat || e.target.tagName === 'SELECT') return;
  const n = Number(e.key);
  if (n >= 1 && n <= CHARS.length) choose(CHARS[n - 1]);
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
  hud();
  if (view.placing) playDemo(view.placing, now);
  draw(ctx, g, view, paused ? 0 : dt, g.time);
  if (!ended && (g.phase === 'won' || g.phase === 'lost')) {
    ended = true;
    showResult();
  }
  requestAnimationFrame(frame);
}

// preserva a partida quando a página é republicada no claude.ai
window.claude?.hot?.snapshot(() => ({ g, started }));
const boot = (data) => {
  if (data?.g?.towers?.every((t) => Object.hasOwn(TOWERS, t.char))) { g = data.g; started = data.started; $('menu').hidden = started; }
  showBest();
  fit();
  requestAnimationFrame(frame);
};
if (window.claude?.hot?.ready) window.claude.hot.ready(boot);
else boot(window.claude?.hot?.data);

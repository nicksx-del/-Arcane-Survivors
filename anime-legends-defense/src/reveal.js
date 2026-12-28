// Revelação da invocação: cartas viram uma a uma; Lendário mostra a silhueta antes e Mítico/Secreto tomam a tela.
import { TOWERS } from './data.js';
import { GACHA } from './meta.js';
import { portrait, shadow, fiveStarTitle } from './sheet.js';
import { RARITY } from './render.js';

const $ = (id) => document.getElementById(id);
const ORDER = Object.keys(GACHA.rates);
const rankOfRarity = (char) => ORDER.indexOf(TOWERS[char].rarity);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Som sintetizado: sem arquivos. O contexto nasce no primeiro clique do jogador.
const MUTE = 'ald.mute';
let muted = false;
try { muted = localStorage.getItem(MUTE) === '1'; } catch { /* armazenamento bloqueado */ }
let audio = null;
function chime(notes, step = 0.09, len = 0.25, type = 'triangle') {
  if (muted) return;
  try {
    audio ??= new AudioContext();
    notes.forEach((hz, i) => {
      const [osc, gain] = [audio.createOscillator(), audio.createGain()];
      const at = audio.currentTime + i * step;
      osc.type = type;
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.12, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + len);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + len);
    });
  } catch { /* sem áudio: segue mudo */ }
}
const SOUNDS = [
  () => chime([440]),
  () => chime([520, 660]),
  () => chime([523, 659, 784, 1047]),
  () => chime([392, 523, 659, 784, 1047], 0.11, 0.6, 'sawtooth'),
  () => chime([262, 392, 523, 622, 784, 1047, 1245], 0.12, 0.8, 'sawtooth'),
];

let run = 0;
let wake = () => {};
const pause = (ms) => new Promise((done) => { wake = done; setTimeout(done, ms); });

export function stopReveal() {
  run += 1;
  wake();
  $('splash').hidden = true;
  for (const li of $('drops').children) {
    li.classList.remove('down', 'tease');
    li.querySelector('.shadow')?.remove();
  }
  $('reveal').classList.remove('play', 'busy');
}

export async function playReveal(results) {
  stopReveal();
  const mine = run;
  const box = $('reveal');
  if (calm.matches) return;
  const cards = [...$('drops').children];
  for (const li of cards) li.classList.add('down');
  void box.offsetWidth; // reinicia a animação
  box.classList.add('play', 'busy');
  await pause(750);
  for (const [i, { char }] of results.entries()) {
    if (mine !== run) return;
    const tier = rankOfRarity(char);
    if (tier >= 2) {
      cards[i].classList.add('tease');
      cards[i].append(shadow(char));
      await pause(600);
    }
    if (mine !== run) return;
    if (tier >= 3) await splash(char, tier);
    if (mine !== run) return;
    cards[i].classList.remove('down', 'tease');
    cards[i].querySelector('.shadow')?.remove();
    if (tier < 3) SOUNDS[tier]();
    await pause(tier >= 2 ? 420 : 160);
  }
  if (mine === run) box.classList.remove('busy');
}

async function splash(char, tier) {
  const mine = run;
  const def = TOWERS[char];
  const el = $('splash');
  el.style.setProperty('--r', RARITY[def.rarity].color);
  el.className = 'hidden-face';
  $('splash-face').replaceChildren(portrait(char), shadow(char));
  $('splash-rar').textContent = RARITY[def.rarity].name;
  $('splash-name').textContent = def.name;
  $('splash-title').textContent = def.title || fiveStarTitle(char);
  el.hidden = false;
  chime([110, 138, 165], 0.2, 0.5, 'sine');
  await pause(900);
  if (mine !== run) return;
  el.className = '';
  SOUNDS[tier]();
  await pause(2400);
  if (mine === run) el.hidden = true;
}

$('splash').onclick = () => wake();
const label = () => { $('mute').textContent = muted ? 'Som desligado' : 'Som ligado'; $('mute').setAttribute('aria-pressed', !muted); };
$('mute').onclick = () => {
  muted = !muted;
  try { localStorage.setItem(MUTE, muted ? '1' : '0'); } catch { /* idem */ }
  label();
};
label();

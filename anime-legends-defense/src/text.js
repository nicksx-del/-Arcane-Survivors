// Textos de atributos e melhorias, sempre gerados dos números: descrição e efeito não têm como divergir.
import { CONFIG } from './data.js';

export const pct = (v) => `${Math.round(v * 100)}%`;
const num = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

// atributo: [ícone, frase]. A ordem é a ordem da ficha.
export const TEXT = {
  bossDamage: ['boss', (v) => `+${pct(v)} de dano em chefes`],
  vsMarked: ['hunt', (v) => `+${pct(v)} de dano em marcados`],
  vsAir: ['wing', (v) => `+${pct(v)} de dano em voadores`],
  vsFrozen: ['freeze', (v) => `+${pct(v)} de dano em congelados`],
  reap: ['reap', (v) => `Elimina quem tem menos de ${pct(v)} da vida (menos chefes)`],
  crush: ['crush', (v) => `Tira também ${pct(v)} da vida máxima (${num(v * 100 * CONFIG.crushBoss)}% em chefes)`],
  ramp: ['ramp', (v) => `+${pct(v)} de dano por golpe seguido no mesmo alvo, até +${pct(v * CONFIG.rampMax)}`],
  pierce: ['pierce', () => 'Atravessa todos em linha reta'],
  pulse: ['pulse', () => 'Atinge todos ao redor a cada pulso'],
  clones: ['clones', (v) => `Cada clone acerta ${v} inimigos antes de sumir`],
  targets: ['multi', (v) => `Atinge ${v} alvos por vez`],
  splash: ['splash', () => 'Explode em área'],
  pool: ['pool', (v) => `Deixa lava por ${v}s: fere quem passa e bloqueia a cura`],
  poolSlow: ['slow', (v) => `A lava reduz ${pct(v)} da velocidade`],
  mark: ['mark', (v) => `Marca por ${v}s: o alvo sofre mais dano de todos`],
  markBonus: ['mark', (v) => `Marcados sofrem +${pct(v)} de dano, em vez de +${pct(CONFIG.markBonus)}`],
  shred: ['shred', (v) => `Corrói ${pct(v)} da armadura`],
  soak: ['soak', (v) => `Encharca: +${pct(v)} de dano mágico recebido`],
  spread: ['jump', () => 'De um marcado, salta para os próximos e passa a Marca'],
  echo: ['jump', (v) => `O salto causa ${pct(v)} do dano`],
  slow: ['slow', (v) => `Reduz ${pct(v)} da velocidade`],
  freezeEvery: ['freeze', (v) => `Congela a cada ${v} golpes`],
  freezeTime: ['freeze', (v) => `O gelo dura ${num(v)}s`],
  stunOnHit: ['stun', (v) => `Atordoa por ${num(v)}s`],
  knock: ['knock', (v) => `Empurra ${v} passos para trás`],
  pull: ['pull', () => 'Puxa o grupo para junto do último'],
  warp: ['warp', (v) => `${pct(v)} de chance de teleportar para trás`],
  silence: ['silence', (v) => `Silencia por ${v}s: sem cura nem invocação`],
  burn: ['burn', (v) => `Queima ${v} por segundo e bloqueia a cura`],
  auraRate: ['speed', (v) => `Aliados próximos atacam ${pct(v)} mais rápido`],
  auraDamage: ['aura', (v) => `Aliados próximos causam +${pct(v)} de dano`],
  auraRange: ['reach', (v) => `Aliados próximos alcançam ${pct(v)} mais longe`],
  auraCharge: ['charge', (v) => `Supremas próximas carregam ${pct(v)} mais rápido`],
  ward: ['ward', () => 'Aliados próximos não são atordoados'],
  coreHeal: ['heal', (v) => `Cura ${v} de núcleo por onda`],
  income: ['gold', (v) => `+${v} de ouro por onda`],
  armorPen: ['shred', (v) => `Ignora ${pct(v)} da armadura`],
  critChance: ['hunt', (v) => `${pct(v)} de chance de crítico`],
  critDamage: ['hunt', (v) => `Crítico causa ${num(v)}x o dano`],
  cdr: ['charge', (v) => `Suprema recarrega ${pct(v)} mais rápido`],
  detectAura: ['eye', () => 'Revela invisíveis para todos'],
  detect: ['eye', () => 'Enxerga invisíveis'],
  air: ['wing', () => 'Acerta voadores'],
};
const MUL = {
  damage: 'de dano', rate: 'de cadência', range: 'de alcance', splash: 'de área da explosão', pierce: 'de largura do golpe', pull: 'de força do puxão',
  poolRadius: 'de área da lava', warpDistance: 'de distância do teleporte', spread: 'de alcance do salto',
};
export const mods = ({ mul, set }) => [
  ...Object.entries(mul ?? {}).map(([k, v]) => `+${pct(v - 1)} ${MUL[k]}`),
  ...Object.entries(set ?? {}).map(([k, v]) => TEXT[k][1](v)),
].join('. ');

const ALWAYS = { armorPen: 0.3, critChance: 0.25, critDamage: 2.5 }; // só aparecem na ficha quando são destaque
// [ícone, frase, ruim?] do que o herói faz agora.
export function traits(s) {
  const list = Object.entries(TEXT)
    .filter(([k]) => s[k] && k !== 'air' && !(s[k] < ALWAYS[k]) && !(k === 'detect' && s.detectAura) && !(k === 'freezeTime' && !s.freezeEvery))
    .map(([k, [icon, say]]) => [icon, say(s[k])]);
  return [...list, s.air ? ['wing', 'Acerta voadores'] : ['noair', 'Não acerta voadores', true]];
}

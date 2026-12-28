// Ícones próprios em SVG (24x24, traço único). As supremas são indexadas por ult.kind.
const svg = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

// Função de cada herói: a chave é a primeira classe em data.js.
export const ROLES = {
  DPS: { label: 'Dano', color: '#ff5a5f', does: 'Dano alto e direto', icon: svg('<path d="M4 3l11 11M20 3L9 14M4 3v4M4 3h4M20 3v4M20 3h-4M6 14l4 4M18 14l-4 4M8 16l-4 5M16 16l4 5"/>') },
  AOE: { label: 'Área', color: '#ff9a2e', does: 'Atinge vários inimigos juntos', icon: svg('<circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>') },
  Debuffer: { label: 'Enfraquece', color: '#ff5fa8', does: 'Deixa os inimigos mais frágeis', icon: svg('<path d="M12 21l-8-4V5l8-2 8 2v12z" fill="currentColor" fill-opacity=".25"/><path d="M13 4l-3 6 4 3-3 7"/>') },
  Controle: { label: 'Controle', color: '#5fd0ff', does: 'Atrasa e congela inimigos', icon: svg('<path d="M12 2v20M3.5 7l17 10M3.5 17l17-10M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"/>') },
  Suporte: { label: 'Suporte', color: '#62e39a', does: 'Fortalece os aliados por perto', icon: svg('<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="currentColor" fill-opacity=".35"/>') },
  Invocador: { label: 'Invocador', color: '#9db8ff', does: 'Ataca com criaturas invocadas', icon: svg('<path d="M4 3l5 5h6l5-5v9l-8 9-8-9z" fill="currentColor" fill-opacity=".3"/><path d="M9 12v1M15 12v1"/>') },
};

export const ICONS = {
  nova: svg('<path d="M12 1l2.5 7L21 5l-3 6.5 5 3.5-7 .5L12 23l-4-7.5-7-.5 5-3.5L3 5l6.500 3z" fill="currentColor" fill-opacity=".4"/>'),
  ward: svg('<path d="M12 2l8 3v6c0 6-4 9-8 11-4-2-8-5-8-11V5z" fill="currentColor" fill-opacity=".3"/>'),
  heal: svg('<path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 4-3 7-10 13z" fill="currentColor" fill-opacity=".35"/>'),
  silence: svg('<path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor" fill-opacity=".35"/><path d="M17 9l5 6M22 9l-5 6"/>'),
  mark: svg('<path d="M12 2l7 10-7 10-7-10z" fill="currentColor" fill-opacity=".35"/><path d="M12 8v8"/>'),
  hunt: svg('<circle cx="12" cy="12" r="7"/><path d="M12 1v6M12 17v6M1 12h6M17 12h6"/>'),
  boss: svg('<path d="M3 8l4 4 5-8 5 8 4-4-2 12H5z" fill="currentColor" fill-opacity=".35"/>'),
  splash: svg('<circle cx="12" cy="12" r="3" fill="currentColor"/><circle cx="12" cy="12" r="9" stroke-dasharray="4 3"/>'),
  burn: svg('<path d="M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-4 3-7 2 1 3 2 3 4 1-3 1-6 1-10z" fill="currentColor" fill-opacity=".35"/>'),
  slow: svg('<path d="M5 3h14M5 21h14M7 3c0 6 10 7 10 18M17 3c0 6-10 7-10 18"/>'),
  eye: svg('<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>'),
  aura: svg('<path d="M6 13l6-6 6 6M6 20l6-6 6 6" stroke-width="2.6"/>'),
  jump: svg('<circle cx="4" cy="17" r="2" fill="currentColor"/><circle cx="20" cy="17" r="2" fill="currentColor"/><path d="M5 13c2-8 12-8 14-1M19 12l1-5M19 12l-5-1"/>'),
  multi: svg('<path d="M4 12h12M4 5l12-1M4 19l12 1M14 9l4 3-4 3"/>'),
  stun: svg('<path d="M13 2L5 14h6l-1 8 9-13h-7z" fill="currentColor" fill-opacity=".35"/>'),
  air: svg('<path d="M12 18C8 18 3 14 2 5c4 0 8 3 10 7 2-4 6-7 10-7-1 9-6 13-10 13z" fill="currentColor" fill-opacity=".3"/>'),
  noair: svg('<path d="M12 18C8 18 3 14 2 5c4 0 8 3 10 7 2-4 6-7 10-7-1 9-6 13-10 13z"/><path d="M4 21L20 3" stroke-width="2.6"/>'),
  speed: svg('<path d="M3 5l9 7-9 7zM12 5l9 7-9 7z" fill="currentColor"/>'),
  core: svg('<path d="M12 2l6 8-6 12-6-12z" fill="currentColor" fill-opacity=".35"/><path d="M6 10h12"/>'),
  gold: svg('<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity=".3"/><path d="M12 7l4 5-4 5-4-5z"/>'),
  pause: svg('<path d="M9 5v14M15 5v14" stroke-width="3"/>'),
  play: svg('<path d="M7 4l13 8-13 8z" fill="currentColor"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  judgement: svg('<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><path d="M12 9l3 3-3 3-3-3z" fill="currentColor"/><path d="M12 1v3M5 3l2 3M19 3l-2 3"/>'),
  form: svg('<path d="M15 3a9 9 0 1 0 6 15A10 10 0 0 1 15 3z" fill="currentColor" fill-opacity=".35"/><path d="M4 20L20 4M16 4h4v4"/>'),
  collapse: svg('<circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M3 3l5 5M8 4v4H4M21 3l-5 5M16 4v4h4M3 21l5-5M4 16h4v4M21 21l-5-5M16 20v-4h4"/>'),
  supernova: svg('<path d="M12 2l2.5 6.5L21 6l-3 6 4 4-7 .5L14 22l-3-5-6 3 2-6-5-3 7-2z" fill="currentColor" fill-opacity=".35"/>'),
  blessing: svg('<path d="M12 2l4 7-4 13-4-13z" fill="currentColor" fill-opacity=".35"/><path d="M4 9v6M1 12h6M20 9v6M17 12h6"/>'),
  blizzard: svg('<path d="M12 2v20M3.5 7l17 10M3.5 17l17-10M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"/>'),
};

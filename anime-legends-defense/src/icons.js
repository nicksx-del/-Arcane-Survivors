// Ícones próprios em SVG (24x24, traço único). As supremas são indexadas por ult.kind.
const svg = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICONS = {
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

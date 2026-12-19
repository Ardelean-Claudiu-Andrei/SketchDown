import type { Tool } from '../store/app';

export interface ToolInfo { id: Tool; icon: string; key?: string; label: string; hint: string }

export const DRAW_TOOLS: ToolInfo[] = [
  { id: 'line', icon: '╱', key: 'L', label: 'Linie', hint: 'Click pentru puncte; o buclă închisă devine față. Săgețile blochează axa. Tastează lungimea + Enter. Esc = gata.' },
  { id: 'rect', icon: '▭', key: 'R', label: 'Dreptunghi', hint: 'Click colț, apoi colțul opus (pe sol sau pe o față). Tastează 3;2 + Enter.' },
  { id: 'circle', icon: '◯', key: 'C', label: 'Cerc', hint: 'Click centru, apoi rază. Tastează raza + Enter, sau 32s pentru 32 de laturi.' },
  { id: 'arc', icon: '◠', key: 'A', label: 'Arc', hint: 'Click început, click sfârșit, apoi săgeata. Tastează lungimea / săgeata + Enter, 16s = segmente.' },
  { id: 'polygon', icon: '⬡', label: 'Poligon', hint: 'Click centru, apoi rază. 8s + Enter = 8 laturi.' },
];

export const NAV_TOOLS: ToolInfo[] = [
  { id: 'orbit', icon: '⟳', key: 'O', label: 'Orbită', hint: 'Trage pentru a roti vederea. Oricând: rotița apăsată.' },
  { id: 'pan', icon: '✋', key: 'H', label: 'Deplasare', hint: 'Trage pentru a deplasa vederea. Oricând: Shift + rotița apăsată.' },
  { id: 'zoom', icon: '🔍', key: 'Z', label: 'Zoom', hint: 'Trage în sus/jos pentru zoom. Oricând: scroll (spre cursor).' },
];

export const ALL_TOOLS = [...DRAW_TOOLS, ...NAV_TOOLS];
export const KEYS: Record<string, Tool> = Object.fromEntries(
  ALL_TOOLS.filter((t) => t.key).map((t) => [t.key!.toLowerCase(), t.id]),
);

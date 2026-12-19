import type { Tool } from '../store/app';

export interface ToolInfo { id: Tool; icon: string; key?: string; char?: string; label: string; hint: string }

export const TOOL_GROUPS: ToolInfo[][] = [
  [
    { id: 'select', icon: '↖', key: '␣', char: ' ', label: 'Selecție (Spațiu)', hint: 'Click selectează, dublu click + vecinii, triplu click tot ce e conectat. Trage: stânga→dreapta fereastră, dreapta→stânga crossing. Shift comută, Ctrl/Alt adaugă. Delete șterge.' },
    { id: 'eraser', icon: '⌫', key: 'E', label: 'Radieră', hint: 'Click sau trage peste muchii (și ghidaje). Fețele coplanare vecine se unesc.' },
    { id: 'paint', icon: '🪣', key: 'B', label: 'Vopsea', hint: 'Click pe o față sau un grup (sau pe selecție). Alege materialul în panoul Materiale. Alt+click preia materialul.' },
  ],
  [
    { id: 'line', icon: '╱', key: 'L', label: 'Linie', hint: 'Click pentru puncte; o buclă închisă devine față. Săgețile blochează axa. Tastează lungimea + Enter. Esc = gata.' },
    { id: 'rect', icon: '▭', key: 'R', label: 'Dreptunghi', hint: 'Click colț, apoi colțul opus (pe sol sau pe o față). Tastează 3;2 + Enter.' },
    { id: 'circle', icon: '◯', key: 'C', label: 'Cerc', hint: 'Click centru, apoi rază. Tastează raza + Enter, sau 32s pentru 32 de laturi.' },
    { id: 'arc', icon: '◠', key: 'A', label: 'Arc', hint: 'Click început, click sfârșit, apoi săgeata. Tastează lungimea / săgeata + Enter, 16s = segmente.' },
    { id: 'polygon', icon: '⬡', label: 'Poligon', hint: 'Click centru, apoi rază. 8s + Enter = 8 laturi.' },
  ],
  [
    { id: 'pushpull', icon: '⇕', key: 'P', label: 'Push/Pull', hint: 'Click pe față, mișcă, click (sau trage). Se aliniază la înălțimea altor puncte. Dublu click repetă ultima distanță.' },
    { id: 'move', icon: '✥', key: 'M', label: 'Mută', hint: 'Click punct de bază, apoi destinația. Ctrl/Alt = copie; după copie tastează 5x (5 copii) sau /5 (împarte).' },
    { id: 'rotate', icon: '⟲', key: 'Q', label: 'Rotește', hint: 'Click centru (săgețile aleg axa), click direcția de start, apoi unghiul (pas de 15°). Ctrl/Alt = copie; apoi 5x.' },
    { id: 'scale', icon: '⤡', key: 'S', label: 'Scalează', hint: 'Selectează, apoi trage un mâner: colț = uniform, muchie = 2 axe, față = 1 axă. Ctrl/Alt = față de centru. Tastează factorul.' },
    { id: 'offset', icon: '⧈', key: 'F', label: 'Offset', hint: 'Click pe față, mișcă spre interior/exterior, click. Tastează distanța + Enter.' },
    { id: 'followme', icon: '➰', label: 'Follow Me', hint: 'Selectează drumul (muchii sau o față), apoi click pe fața profil.' },
  ],
  [
    { id: 'tape', icon: '📏', key: 'T', label: 'Ruletă', hint: 'Click, click: măsoară. Din muchie = ghidaj paralel, din punct = punct ghid. Ctrl/Alt = fără ghidaj. Tastează o lungime = redimensionează modelul.' },
    { id: 'protractor', icon: '◔', label: 'Raportor', hint: 'Click centru, click linia de bază, apoi unghiul → ghidaj. Tastează unghiul + Enter.' },
    { id: 'section', icon: '⊟', label: 'Plan de secțiune', hint: 'Click pe o față, mișcă planul spre interior, click (sau tastează distanța). Partea din fața feței e tăiată. Gestionare în panoul Aspect.' },
  ],
  [
    { id: 'orbit', icon: '⟳', key: 'O', label: 'Orbită', hint: 'Trage pentru a roti vederea. Oricând: rotița apăsată.' },
    { id: 'pan', icon: '✋', key: 'H', label: 'Deplasare', hint: 'Trage pentru a deplasa vederea. Oricând: Shift + rotița apăsată.' },
    { id: 'zoom', icon: '🔍', key: 'Z', label: 'Zoom', hint: 'Trage în sus/jos pentru zoom. Oricând: scroll (spre cursor).' },
  ],
];

export const ALL_TOOLS = TOOL_GROUPS.flat();
export const KEYS: Record<string, Tool> = Object.fromEntries(
  ALL_TOOLS.filter((t) => t.key).map((t) => [t.char ?? t.key!.toLowerCase(), t.id]),
);

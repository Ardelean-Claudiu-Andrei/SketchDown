import type { Tool } from '../store/app';

export const TOOLS: { id: Tool; icon: string; key: string; label: string; hint: string }[] = [
  { id: 'orbit', icon: '⟳', key: 'O', label: 'Orbită', hint: 'Trage pentru a roti vederea. Oricând: rotița apăsată.' },
  { id: 'pan', icon: '✋', key: 'H', label: 'Deplasare', hint: 'Trage pentru a deplasa vederea. Oricând: Shift + rotița apăsată.' },
  { id: 'zoom', icon: '🔍', key: 'Z', label: 'Zoom', hint: 'Trage în sus/jos pentru zoom. Oricând: scroll (spre cursor).' },
];

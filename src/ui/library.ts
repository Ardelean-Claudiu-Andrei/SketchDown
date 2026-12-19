// Biblioteca de materiale: culori și texturi desenate procedural (fără fișiere externe).
export interface LibItem { key: string; name: string; color: string; size?: [number, number]; draw?: (c: CanvasRenderingContext2D, s: number) => void }

const rnd = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

function noise(c: CanvasRenderingContext2D, s: number, base: string, spread: number, seed: number) {
  c.fillStyle = base;
  c.fillRect(0, 0, s, s);
  const r = rnd(seed);
  for (let i = 0; i < s * s / 6; i++) {
    const v = Math.floor((r() - 0.5) * spread);
    c.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 255})`;
    c.fillRect(r() * s, r() * s, 2, 2);
  }
}

export const LIBRARY: LibItem[] = [
  { key: 'alb', name: 'Alb', color: '#ffffff' },
  { key: 'bej', name: 'Bej', color: '#e8dcc4' },
  { key: 'teracota', name: 'Teracotă', color: '#b5553c' },
  { key: 'salvie', name: 'Verde salvie', color: '#8a9a5b' },
  { key: 'albastru', name: 'Albastru', color: '#4f7cac' },
  { key: 'mustar', name: 'Muștar', color: '#d9b44a' },
  { key: 'gri', name: 'Gri', color: '#8c8c8c' },
  { key: 'antracit', name: 'Antracit', color: '#3a3a3a' },
  { key: 'sticla', name: 'Sticlă', color: '#a8c8d8' },
  {
    key: 'caramida', name: 'Cărămidă', color: '#a8513a', size: [0.5, 0.26],
    draw(c, s) {
      noise(c, s, '#a8513a', 60, 3);
      c.fillStyle = '#d8d0c0';
      const h = s / 4;
      for (let y = 0; y < 4; y++) {
        c.fillRect(0, y * h, s, s / 40);
        const off = y % 2 ? s / 4 : 0;
        for (let x = 0; x < 3; x++) c.fillRect(((off + (x * s) / 2) % s), y * h, s / 40, h);
      }
    },
  },
  {
    key: 'parchet', name: 'Parchet', color: '#b98a5a', size: [1, 1],
    draw(c, s) {
      const r = rnd(7), n = 6, w = s / n;
      for (let i = 0; i < n; i++) {
        c.fillStyle = `hsl(30, ${35 + r() * 15}%, ${45 + r() * 12}%)`;
        c.fillRect(i * w, 0, w, s);
        c.strokeStyle = 'rgba(60,35,15,0.25)';
        for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(i * w + r() * w, 0); c.bezierCurveTo(i * w + r() * w, s / 3, i * w + r() * w, (2 * s) / 3, i * w + r() * w, s); c.stroke(); }
        c.fillStyle = 'rgba(40,25,10,0.5)';
        c.fillRect(i * w, 0, 1.5, s);
        c.fillRect(i * w, r() * s, w, 1.5);
      }
    },
  },
  {
    key: 'gresie', name: 'Gresie', color: '#cfcac0', size: [0.6, 0.6],
    draw(c, s) { noise(c, s, '#cfcac0', 30, 11); c.fillStyle = '#9b958a'; c.fillRect(0, 0, s, s / 60); c.fillRect(0, 0, s / 60, s); },
  },
  { key: 'beton', name: 'Beton', color: '#a3a19c', size: [1, 1], draw: (c, s) => noise(c, s, '#a3a19c', 70, 5) },
  { key: 'iarba', name: 'Iarbă', color: '#5f8a3c', size: [1, 1], draw: (c, s) => noise(c, s, '#5f8a3c', 110, 9) },
];

/** Desenează textura unui element de bibliotecă și o întoarce ca data URL. */
export function libTexture(item: LibItem): string | undefined {
  if (!item.draw) return undefined;
  const s = 256, cv = document.createElement('canvas');
  cv.width = cv.height = s;
  item.draw(cv.getContext('2d')!, s);
  return cv.toDataURL('image/jpeg', 0.85);
}

// Câmpul de măsurători: „2.5”, „2,5”, „250cm”, „3;2” / „3,2” (două valori), „24s” (segmente).
const UNITS = { mm: 0.001, cm: 0.01, m: 1 } as const;

export function parseLength(s: string): number | null {
  const m = /^(-?\d*[.,]?\d+)\s*(mm|cm|m)?$/i.exec(s.trim());
  if (!m) return null;
  return parseFloat(m[1].replace(',', '.')) * UNITS[(m[2]?.toLowerCase() ?? 'm') as keyof typeof UNITS];
}

export type VcbInput = { kind: 'segments'; n: number } | { kind: 'values'; values: number[] };

export function parseVcb(s: string, arity: 1 | 2): VcbInput | null {
  const seg = /^(\d+)\s*s$/i.exec(s.trim());
  if (seg) return +seg[1] >= 3 ? { kind: 'segments', n: +seg[1] } : null;
  const parts = arity === 1 ? [s] : s.includes(';') ? s.split(';') : s.split(/[,x×*]/);
  const values = parts.map(parseLength);
  return values.length === arity && values.every((v) => v !== null) ? { kind: 'values', values: values as number[] } : null;
}

export const formatLength = (x: number) => `${+Math.abs(x).toFixed(3)} m`;

/** Unghi în grade („45”, „-22,5”, „90°”) → radiani. */
export function parseAngle(s: string): number | null {
  const m = /^(-?\d*[.,]?\d+)\s*°?$/.exec(s.trim());
  return m ? (parseFloat(m[1].replace(',', '.')) * Math.PI) / 180 : null;
}

/** Număr simplu (factor de scară). */
export function parseNumber(s: string): number | null {
  const m = /^(-?\d*[.,]?\d+)$/.exec(s.trim());
  return m ? parseFloat(m[1].replace(',', '.')) : null;
}

/** Matrice de copii după Move/Rotate: „5x” / „*5” = 5 copii, „/5” = împarte distanța în 5. */
export function parseArray(s: string): { mode: 'mul' | 'div'; n: number } | null {
  const t = s.trim(), mul = /^(\d+)\s*x$/i.exec(t) || /^\*\s*(\d+)$/.exec(t), div = /^\/\s*(\d+)$/.exec(t);
  if (mul && +mul[1] >= 1) return { mode: 'mul', n: +mul[1] };
  return div && +div[1] >= 1 ? { mode: 'div', n: +div[1] } : null;
}

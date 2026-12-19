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

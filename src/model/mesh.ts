// Model → tablouri pentru randare (triangulare în planul feței).
import { Color, ShapeUtils, Vector2, Vector3 } from 'three';
import { frame } from '../geometry/plane';
import { V } from '../geometry/vec';
import { pos } from './edges';
import type { Face, Id, Model } from './types';

export const FRONT = '#f2efe8';
export const BACK = '#b8b2c9';

export function triangulateFace(m: Model, f: Face): Vector3[][] {
  const n = V(f.normal), fr = frame(n);
  const loops = [f.outer, ...f.holes].map((l) => l.map((id) => pos(m, id)));
  const flat = (l: Vector3[]) => l.map((p) => new Vector2(p.dot(fr.u), p.dot(fr.v)));
  const all = loops.flat();
  return ShapeUtils.triangulateShape(flat(loops[0]), loops.slice(1).map(flat)).map(([a, b, c]) => {
    const t = [all[a], all[b], all[c]];
    // orientăm triunghiul după normala feței (fața din față = CCW)
    return t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])).dot(n) < 0 ? [t[0], t[2], t[1]] : t;
  });
}

const SEL = new Color('#5b8def');

export function buildMeshData(m: Model, sel: { edges: Id[]; faces: Id[] } = { edges: [], faces: [] }) {
  const positions: number[] = [], colors: number[] = [], faceIds: Id[] = [], edges: number[] = [], selEdges: number[] = [];
  const sf = new Set(sel.faces), se = new Set(sel.edges);
  for (const f of Object.values(m.faces)) {
    const c = new Color(f.color ?? FRONT);
    if (sf.has(f.id)) c.lerp(SEL, 0.5);
    for (const t of triangulateFace(m, f)) {
      for (const p of t) { positions.push(p.x, p.y, p.z); colors.push(c.r, c.g, c.b); }
      faceIds.push(f.id);
    }
  }
  for (const e of Object.values(m.edges)) (se.has(e.id) ? selEdges : edges).push(...m.vertices[e.a].p, ...m.vertices[e.b].p);
  return { positions, colors, faceIds, edges, selEdges };
}

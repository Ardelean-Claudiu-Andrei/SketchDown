// Motorul de inferență: alege punctul „inteligent” de sub cursor.
// Prioritate: capăt > mijloc > direcție (axe/paralel/perpendicular) > pe muchie > pe față > plan.
import { Plane, Ray, Vector3 } from 'three';
import { closestOnLineToRay, closestOnSegmentToRay, V } from '../geometry/vec';
import type { Id, Model } from '../model/types';

export type InferKind = 'endpoint' | 'midpoint' | 'onEdge' | 'onFace' | 'axis' | 'parallel' | 'perpendicular' | 'free';
export interface Inference { p: Vector3; kind: InferKind; color: number; label: string; edgeId?: Id; faceId?: Id; normal?: Vector3 }
export interface FaceHit { point: Vector3; faceId: Id; instanceId?: Id; normal: Vector3 } // faceId -1 = față a unei instanțe
type Pt = { x: number; y: number };

export interface InferInput {
  model: Model;
  ray: Ray;
  mouse: Pt;
  toScreen(p: Vector3): Pt;
  hitFace?: () => FaceHit | null;
  from?: Vector3;        // punctul anterior (pentru axe / paralel / perpendicular)
  plane?: Plane;         // planul de desen (implicit solul)
  planeOnly?: boolean;   // rezultatul e proiectat pe plan, fețele sunt ignorate
  refEdges?: Id[];       // muchii de referință pentru paralel / perpendicular
  lock?: Vector3 | null; // direcție blocată (săgeți)
}

export const COLORS = { endpoint: 0x1f9d55, midpoint: 0x0aa5c0, onEdge: 0xd23b3b, onFace: 0x3b6fd2, magenta: 0xc935c9, ink: 0x2b2a27 };
export const AXES = [
  { d: new Vector3(1, 0, 0), color: 0xd23b3b, label: 'Pe axa roșie' },
  { d: new Vector3(0, 1, 0), color: 0x2f9a46, label: 'Pe axa verde' },
  { d: new Vector3(0, 0, 1), color: 0x3b6fd2, label: 'Pe axa albastră' },
];
const SNAP = 12, DIR = 10, EDGE = 7;
const GROUND = new Plane(new Vector3(0, 0, 1), 0);

export function infer(i: InferInput): Inference | null {
  const sd = (p: Vector3) => { const s = i.toScreen(p); return Math.hypot(s.x - i.mouse.x, s.y - i.mouse.y); };
  const plane = i.plane ?? GROUND;
  const fin = (r: Inference) => { if (i.planeOnly) plane.projectPoint(r.p, r.p); return r; };
  const m = i.model, edges = Object.values(m.edges);

  if (i.lock && i.from) {
    const ax = AXES.find((a) => Math.abs(a.d.dot(i.lock!)) > 0.999);
    const p = i.from.clone().addScaledVector(i.lock, closestOnLineToRay(i.from, i.lock, i.ray));
    return fin({ p, kind: 'axis', color: ax?.color ?? COLORS.magenta, label: `${ax?.label ?? 'Direcție'} (blocat)` });
  }

  let best: Inference | null = null, bd = SNAP;
  for (const v of Object.values(m.vertices)) {
    const p = V(v.p), d = sd(p);
    if (d < bd) { bd = d; best = { p, kind: 'endpoint', color: COLORS.endpoint, label: 'Capăt' }; }
  }
  for (const g of Object.values(m.guides)) {
    if (g.kind !== 'point') continue;
    const p = V(g.p), d = sd(p);
    if (d < bd) { bd = d; best = { p, kind: 'endpoint', color: COLORS.endpoint, label: 'Punct ghid' }; }
  }
  if (best) return fin(best);

  bd = SNAP;
  for (const e of edges) {
    const p = V(m.vertices[e.a].p).add(V(m.vertices[e.b].p)).multiplyScalar(0.5), d = sd(p);
    if (d < bd) { bd = d; best = { p, kind: 'midpoint', color: COLORS.midpoint, label: 'Mijloc', edgeId: e.id }; }
  }
  if (best) return fin(best);

  if (i.from) {
    const r = directional(i, sd, plane);
    if (r) return fin(r);
  }

  bd = EDGE;
  for (const e of edges) {
    const p = closestOnSegmentToRay(V(m.vertices[e.a].p), V(m.vertices[e.b].p), i.ray), d = sd(p);
    if (d < bd) { bd = d; best = { p, kind: 'onEdge', color: COLORS.onEdge, label: 'Pe muchie', edgeId: e.id }; }
  }
  for (const g of Object.values(m.guides)) {
    if (g.kind !== 'line') continue;
    const P = V(g.p), dir = V(g.d!), p = P.clone().addScaledVector(dir, closestOnLineToRay(P, dir, i.ray)), d = sd(p);
    if (d < bd) { bd = d; best = { p, kind: 'onEdge', color: COLORS.onEdge, label: 'Pe ghidaj' }; }
  }
  if (best) return fin(best);

  if (!i.planeOnly) {
    const h = i.hitFace?.();
    if (h) return { p: h.point.clone(), kind: 'onFace', color: COLORS.onFace, label: 'Pe față', faceId: h.faceId, normal: h.normal };
  }
  const p = i.ray.intersectPlane(plane, new Vector3());
  return p && { p, kind: 'free', color: COLORS.ink, label: '' };
}

function directional(i: InferInput, sd: (p: Vector3) => number, plane: Plane): Inference | null {
  const from = i.from!, s0 = i.toScreen(from), L = from.distanceTo(i.ray.origin) * 0.1;
  const cands: { d: Vector3; kind: InferKind; color: number; label: string; edgeId?: Id }[] =
    AXES.map((a) => ({ d: a.d, kind: 'axis', color: a.color, label: a.label }));
  for (const id of i.refEdges ?? []) {
    const e = i.model.edges[id];
    if (!e) continue;
    const d = V(i.model.vertices[e.b].p).sub(V(i.model.vertices[e.a].p)).normalize();
    cands.push({ d, kind: 'parallel', color: COLORS.magenta, label: 'Paralel cu muchia', edgeId: id });
    const perp = plane.normal.clone().cross(d);
    if (perp.lengthSq() > 1e-9) cands.push({ d: perp.normalize(), kind: 'perpendicular', color: COLORS.magenta, label: 'Perpendicular pe muchie', edgeId: id });
  }
  let best: Inference | null = null, bd = DIR;
  for (const c of cands) {
    const s1 = i.toScreen(from.clone().addScaledVector(c.d, L));
    if (Math.hypot(s1.x - s0.x, s1.y - s0.y) < 8) continue; // direcție aproape paralelă cu privirea
    const p = from.clone().addScaledVector(c.d, closestOnLineToRay(from, c.d, i.ray)), d = sd(p);
    if (d < bd) { bd = d; best = { p, kind: c.kind, color: c.color, label: c.label, edgeId: c.edgeId }; }
  }
  return best;
}

import type { Raycaster } from 'three';
import { closestOnLineToRay, closestOnSegmentToRay, V } from '../geometry/vec';
import { pos } from '../model/edges';
import type { Model } from '../model/types';
import type { Hit, Pt } from '../tools/types';
import { pickFace } from './registry';

/** Entitatea de sub cursor: muchie/ghidaj (în 6 px) au prioritate, apoi fața. */
export function pickAt(m: Model, raycaster: Raycaster, mouse: Pt, toScreen: (p: import('three').Vector3) => Pt): Hit | null {
  const sd = (p: import('three').Vector3) => { const s = toScreen(p); return Math.hypot(s.x - mouse.x, s.y - mouse.y); };
  let best: Hit | null = null, bd = 6;
  for (const e of Object.values(m.edges)) {
    const p = closestOnSegmentToRay(pos(m, e.a), pos(m, e.b), raycaster.ray), d = sd(p);
    if (d < bd) { bd = d; best = { kind: 'edge', id: e.id, point: p }; }
  }
  for (const g of Object.values(m.guides)) {
    const P = V(g.p), p = g.kind === 'point' ? P : P.clone().addScaledVector(V(g.d!), closestOnLineToRay(P, V(g.d!), raycaster.ray));
    const d = sd(p);
    if (d < bd) { bd = d; best = { kind: 'guide', id: g.id, point: p }; }
  }
  if (best) return best;
  const h = pickFace(raycaster);
  if (!h) return null;
  return h.instanceId !== undefined
    ? { kind: 'instance', id: h.instanceId, point: h.point, normal: h.normal }
    : { kind: 'face', id: h.faceId, point: h.point, normal: h.normal };
}

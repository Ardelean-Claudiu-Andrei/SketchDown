import { Vector3 } from 'three';
import { area2, frame, pointInPolygon, to2D, type P2 } from '../geometry/plane';
import { V } from '../geometry/vec';
import { pos } from './edges';
import { drawPolyline } from './ops';
import type { Id, Model } from './types';

/** Poligon decalat cu îmbinări în colț. P în sens CCW; d > 0 spre interior. */
export function offsetPolygon(P: P2[], d: number): P2[] {
  const n = P.length;
  return P.map((cur, i) => {
    const prev = P[(i + n - 1) % n], next = P[(i + 1) % n];
    const e1 = norm([cur[0] - prev[0], cur[1] - prev[1]]), e2 = norm([next[0] - cur[0], next[1] - cur[1]]);
    const l1: P2 = [-e1[1], e1[0]], l2: P2 = [-e2[1], e2[0]];
    const k = d / Math.max(1 + l1[0] * l2[0] + l1[1] * l2[1], 1e-6);
    return [cur[0] + (l1[0] + l2[0]) * k, cur[1] + (l1[1] + l2[1]) * k];
  });
}
const norm = ([x, y]: P2): P2 => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

/** Fiecare latură decalată trebuie să-și păstreze sensul și aria să rămână pozitivă. */
export function validOffset(P: P2[], Q: P2[]) {
  if (area2(Q) <= 1e-10) return false;
  return P.every((p, i) => {
    const j = (i + 1) % P.length, q = Q[i], r = Q[j];
    return (P[j][0] - p[0]) * (r[0] - q[0]) + (P[j][1] - p[1]) * (r[1] - q[1]) > 0;
  });
}

/** Distanța până la conturul poligonului: pozitivă în interior. */
export function signedDistance(pt: P2, P: P2[]) {
  let best = Infinity;
  for (let i = 0; i < P.length; i++) {
    const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length];
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((pt[0] - ax) * dx + (pt[1] - ay) * dy) / L2));
    best = Math.min(best, Math.hypot(pt[0] - ax - t * dx, pt[1] - ay - t * dy));
  }
  return pointInPolygon(pt, P) ? best : -best;
}

/** Contur 2D al feței în baza ei + funcția de întoarcere în 3D. */
export function faceOutline(m: Model, faceId: Id) {
  const f = m.faces[faceId], n = V(f.normal), fr = frame(n);
  const P3 = f.outer.map((id) => pos(m, id)), h = n.dot(P3[0]);
  const to3 = ([x, y]: P2) => new Vector3().addScaledVector(fr.u, x).addScaledVector(fr.v, y).addScaledVector(n, h);
  return { P: P3.map((p) => to2D(p, fr)), to3, fr, n, h };
}

/** Desenează conturul decalat (fața se împarte automat). Întoarce false dacă decalajul nu e valid. */
export function offsetFace(m: Model, faceId: Id, d: number): boolean {
  if (!m.faces[faceId] || Math.abs(d) < 1e-6) return false;
  const { P, to3 } = faceOutline(m, faceId);
  const Q = offsetPolygon(P, d);
  if (!validOffset(P, Q)) return false; // s-a strâns prea mult (laturi inversate)
  drawPolyline(m, Q.map(to3), true);
  return true;
}

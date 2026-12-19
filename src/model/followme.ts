// Follow Me: extrudează profilul de-a lungul unui drum de muchii, cu plane de îmbinare la colțuri.
import { Vector3 } from 'three';
import { addVertex, pos } from './edges';
import { addFace, newell, weld } from './topology';
import type { Id, Model } from './types';

/** Ordonează muchiile într-un lanț de vârfuri. null dacă se ramifică sau nu e conex. */
export function orderPath(m: Model, edgeIds: Id[]): { ids: Id[]; closed: boolean } | null {
  const adj = new Map<Id, Id[]>();
  for (const id of edgeIds) {
    const e = m.edges[id];
    if (!e) continue;
    for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) adj.set(x, [...(adj.get(x) ?? []), y]);
  }
  if (!adj.size || [...adj.values()].some((n) => n.length > 2)) return null;
  const closed = [...adj.values()].every((n) => n.length === 2);
  const start = closed ? [...adj.keys()][0] : [...adj].find(([, n]) => n.length === 1)![0];
  const ids = [start];
  for (let prev = -1, cur = start; ; ) {
    const next = adj.get(cur)!.find((x) => x !== prev);
    if (next === undefined || ids.includes(next)) break;
    ids.push(next);
    prev = cur;
    cur = next;
  }
  return ids.length === adj.size ? { ids, closed } : null;
}

const closestOnSegment = (p: Vector3, A: Vector3, B: Vector3) => {
  const d = B.clone().sub(A), t = Math.max(0, Math.min(1, p.clone().sub(A).dot(d) / (d.lengthSq() || 1)));
  return A.clone().addScaledVector(d, t);
};

const project = (q: Vector3, dir: Vector3, P: Vector3, n: Vector3) =>
  q.clone().addScaledVector(dir, P.clone().sub(q).dot(n) / (dir.dot(n) || 1e-9));

export function followMe(m: Model, profileId: Id, pathEdges: Id[]): boolean {
  const f = m.faces[profileId], path = orderPath(m, pathEdges);
  if (!f || !path || path.ids.length < 2) return false;
  const prof = f.outer.map((id) => pos(m, id));
  const c = prof.reduce((a, p) => a.add(p), new Vector3()).divideScalar(prof.length);
  let P = path.ids.map((id) => pos(m, id));
  // pornim din capătul (sau vârful, la drum închis) cel mai apropiat de profil
  if (path.closed) {
    let k = 0;
    P.forEach((p, i) => { if (p.distanceTo(c) < P[k].distanceTo(c)) k = i; });
    P = [...P.slice(k), ...P.slice(0, k)];
  } else if (P[P.length - 1].distanceTo(c) < P[0].distanceTo(c)) P.reverse();

  const n = P.length, segs = path.closed ? n : n - 1;
  const d = Array.from({ length: segs }, (_, i) => P[(i + 1) % n].clone().sub(P[i]).normalize());
  const miter = (i: number) => {
    if (!path.closed && i === 0) return d[0];
    if (!path.closed && i === n - 1) return d[segs - 1];
    return d[(i - 1 + segs) % segs].clone().add(d[i % segs]).normalize();
  };
  const rings: Vector3[][] = [prof.map((q) => project(q, d[0], P[0], miter(0)))];
  for (let i = 1; i < n; i++) rings.push(rings[i - 1].map((q) => project(q, d[i - 1], P[i], miter(i))));

  const ids = rings.map((r) => r.map((p) => addVertex(m, p)));
  delete m.faces[profileId];
  const K = prof.length;
  for (let i = 0; i < segs; i++) {
    const A = ids[i], B = ids[(i + 1) % n];
    for (let j = 0; j < K; j++) {
      const quad = [A[j], A[(j + 1) % K], B[(j + 1) % K], B[j]];
      const pts = quad.map((id) => pos(m, id)), nn = newell(pts);
      if (nn.lengthSq() < 1e-14) continue;
      // normala spre exterior: departe de axa drumului
      const mid = pts.reduce((a, p) => a.add(p), new Vector3()).divideScalar(4);
      const axis = closestOnSegment(mid, P[i], P[(i + 1) % n]);
      addFace(m, quad, mid.clone().sub(axis).dot(nn) >= 0 ? nn : nn.negate());
    }
  }
  if (!path.closed) {
    addFace(m, ids[0], d[0].clone().negate(), [], f.material);
    addFace(m, ids[n - 1], d[segs - 1].clone(), [], f.material);
  }
  weld(m, ids.flat());
  return true;
}

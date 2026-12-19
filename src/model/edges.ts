import type { Vector3 } from 'three';
import { onClosedSegment, paramOnSegment, segmentIntersection, T, V } from '../geometry/vec';
import { TOL, type Id, type Model } from './types';

export const pos = (m: Model, id: Id) => V(m.vertices[id].p);

export function findVertex(m: Model, p: Vector3): Id | undefined {
  for (const v of Object.values(m.vertices)) if (V(v.p).distanceTo(p) < TOL) return v.id;
}

export function addVertex(m: Model, p: Vector3): Id {
  const id = m.nextId++;
  m.vertices[id] = { id, p: T(p) };
  return id;
}

export const edgeBetween = (m: Model, a: Id, b: Id) =>
  Object.values(m.edges).find((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a));

export function addEdge(m: Model, a: Id, b: Id): Id {
  const ex = edgeBetween(m, a, b);
  if (ex) return ex.id;
  const id = m.nextId++;
  m.edges[id] = { id, a, b };
  return id;
}

/** Sparge muchia în vârful w și inserează w în buclele fețelor care o foloseau. */
export function splitEdge(m: Model, edgeId: Id, w: Id) {
  const { a, b } = m.edges[edgeId];
  delete m.edges[edgeId];
  addEdge(m, a, w);
  addEdge(m, w, b);
  for (const f of Object.values(m.faces))
    for (const loop of [f.outer, ...f.holes])
      for (let i = 0; i < loop.length; i++) {
        const j = (i + 1) % loop.length;
        if ((loop[i] === a && loop[j] === b) || (loop[i] === b && loop[j] === a)) { loop.splice(i + 1, 0, w); break; }
      }
}

/** Vârf existent la p; altfel sparge muchia pe care cade p; altfel vârf nou. */
export function vertexAt(m: Model, p: Vector3): Id {
  const found = findVertex(m, p);
  if (found !== undefined) return found;
  for (const e of Object.values(m.edges)) {
    if (paramOnSegment(p, pos(m, e.a), pos(m, e.b), TOL) !== null) {
      const w = addVertex(m, p);
      splitEdge(m, e.id, w);
      return w;
    }
  }
  return addVertex(m, p);
}

/** Inserează segmentul AB: sudează capetele, sparge muchiile intersectate, nu dublează muchii. */
export function insertSegment(m: Model, A: Vector3, B: Vector3) {
  const a = vertexAt(m, A), b = vertexAt(m, B);
  if (a === b) return;
  const PA = pos(m, a), PB = pos(m, b);
  const hits = new Map<Id, number>([[a, 0], [b, 1]]);
  for (const v of Object.values(m.vertices)) {
    if (hits.has(v.id)) continue;
    const t = paramOnSegment(V(v.p), PA, PB, TOL);
    if (t !== null) hits.set(v.id, t);
  }
  for (const e of Object.values(m.edges)) {
    if (hits.has(e.a) || hits.has(e.b)) continue; // atinge segmentul într-un vârf → nu-l mai poate tăia
    const x = segmentIntersection(PA, PB, pos(m, e.a), pos(m, e.b), TOL);
    if (!x) continue;
    const w = addVertex(m, x.p);
    splitEdge(m, e.id, w);
    hits.set(w, x.s);
  }
  const order = [...hits].sort((x, y) => x[1] - y[1]).map((x) => x[0]);
  order.slice(1).forEach((id, i) => addEdge(m, order[i], id));
}

/** Muchiile care stau în întregime pe segmentul AB. */
export const edgesOnSegment = (m: Model, A: Vector3, B: Vector3) =>
  Object.values(m.edges)
    .filter((e) => onClosedSegment(pos(m, e.a), A, B, TOL) && onClosedSegment(pos(m, e.b), A, B, TOL))
    .map((e) => e.id);

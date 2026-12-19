import { edgeBetween } from './edges';
import { EMPTY_SEL, facesOfEdge, faceVertexIds, loopPairs, loops, type Selection } from './topology';
import type { Id, Model } from './types';

/** Dublu click pe față: fața + muchiile ei. */
export function expandFace(m: Model, fid: Id): Selection {
  const f = m.faces[fid];
  if (!f) return EMPTY_SEL;
  const edges = loops(f).flatMap(loopPairs).map(([a, b]) => edgeBetween(m, a, b)?.id).filter((x): x is Id => x !== undefined);
  return { edges, faces: [fid], instances: [] };
}

/** Dublu click pe muchie: muchia + fețele vecine. */
export function expandEdge(m: Model, eid: Id): Selection {
  const e = m.edges[eid];
  return e ? { edges: [eid], faces: facesOfEdge(m, e.a, e.b).map((f) => f.id), instances: [] } : EMPTY_SEL;
}

/** Triplu click: toată geometria conectată. */
export function connected(m: Model, seed: Selection): Selection {
  const verts = new Set<Id>();
  for (const id of seed.edges) if (m.edges[id]) verts.add(m.edges[id].a).add(m.edges[id].b);
  for (const id of seed.faces) if (m.faces[id]) faceVertexIds(m.faces[id]).forEach((v) => verts.add(v));
  const edges = Object.values(m.edges);
  for (let grew = true; grew; ) {
    grew = false;
    for (const e of edges)
      if (verts.has(e.a) !== verts.has(e.b)) { verts.add(e.a).add(e.b); grew = true; }
  }
  return {
    edges: edges.filter((e) => verts.has(e.a)).map((e) => e.id),
    faces: Object.values(m.faces).filter((f) => verts.has(f.outer[0])).map((f) => f.id),
    instances: seed.instances,
  };
}

/** Combină cu selecția curentă după modificatori: nimic = înlocuiește, Ctrl/Alt = adaugă, Shift = comută, Ctrl+Shift = scade. */
export function combine(cur: Selection, add: Selection, e: { shiftKey: boolean; ctrlKey: boolean; altKey: boolean }): Selection {
  const plus = e.ctrlKey || e.altKey;
  if (!plus && !e.shiftKey) return add;
  const op = (a: Id[], b: Id[]) => {
    const s = new Set(a);
    for (const id of b) {
      if (plus && e.shiftKey) s.delete(id);
      else if (plus) s.add(id);
      else if (s.has(id)) s.delete(id);
      else s.add(id);
    }
    return [...s];
  };
  return { edges: op(cur.edges, add.edges), faces: op(cur.faces, add.faces), instances: op(cur.instances, add.instances) };
}

export const isEmpty = (s: Selection) => !s.edges.length && !s.faces.length && !s.instances.length;

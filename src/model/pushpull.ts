import { Matrix4 } from 'three';
import { T, V } from '../geometry/vec';
import { addVertex, pos } from './edges';
import { addFace, faceVertexIds, facesOfEdge, loopPairs, loops, transformVertices } from './topology';
import { TOL, type Face, type Id, type Model } from './types';

/** Fața poate doar „aluneca”: fiecare muchie are exact o față vecină, perpendiculară (ex. capacul unei cutii). */
export function canSlide(m: Model, f: Face) {
  const n = V(f.normal);
  return loops(f).every((l) => loopPairs(l).every(([a, b]) => {
    const others = facesOfEdge(m, a, b).filter((g) => g.id !== f.id);
    return others.length === 1 && Math.abs(V(others[0].normal).dot(n)) < 1e-6;
  }));
}

/** Push/Pull cu distanța d pe normala feței. Întoarce fața capac (mutată sau nouă). */
export function pushPull(m: Model, faceId: Id, d: number): Id | undefined {
  const f = m.faces[faceId];
  if (!f || Math.abs(d) < TOL) return faceId;
  const n = V(f.normal), off = n.clone().multiplyScalar(d);

  if (canSlide(m, f)) {
    transformVertices(m, new Set(faceVertexIds(f)), new Matrix4().makeTranslation(off.x, off.y, off.z));
    return faceId;
  }

  // față liberă → devine solid (păstrăm fața ca un capac); față pe un solid → excrescență sau buzunar
  const free = loops(f).every((l) => loopPairs(l).every(([a, b]) => facesOfEdge(m, a, b).length === 1));
  const top = new Map<Id, Id>();
  for (const id of faceVertexIds(f)) top.set(id, addVertex(m, pos(m, id).add(off)));
  const sideSign = free || d > 0 ? 1 : -1; // pereții privesc spre exteriorul prismei (sau spre buzunar)
  for (const l of loops(f))
    for (const [a, b] of loopPairs(l)) {
      const out = pos(m, b).sub(pos(m, a)).cross(n).normalize().multiplyScalar(sideSign);
      addFace(m, [a, b, top.get(b)!, top.get(a)!], out);
    }
  const capN = free ? n.clone().multiplyScalar(Math.sign(d)) : n;
  const cap = addFace(m, f.outer.map((id) => top.get(id)!), capN, f.holes.map((h) => h.map((id) => top.get(id)!)), f.material);
  if (!free) delete m.faces[faceId];
  else if (d > 0) {
    f.outer.reverse();
    f.holes.forEach((h) => h.reverse());
    f.normal = T(n.clone().negate());
  }
  return cap;
}

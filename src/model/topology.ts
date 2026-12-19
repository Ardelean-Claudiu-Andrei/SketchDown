// Operații topologice de bază: fețe orientate, ștergere cu lipirea fețelor, copiere, sudare, transformări.
import { Matrix4, Vector3 } from 'three';
import { samePlane, type PlaneDef } from '../geometry/plane';
import { T, V } from '../geometry/vec';
import { addEdge, addVertex, pos } from './edges';
import { facePlane, rebuildInPlane } from './faces';
import { TOL, type Face, type Id, type Model } from './types';

export interface Selection { edges: Id[]; faces: Id[]; instances: Id[] }
export const EMPTY_SEL: Selection = { edges: [], faces: [], instances: [] };
export const sel = (s: Partial<Selection>): Selection => ({ ...EMPTY_SEL, ...s });

export const loops = (f: Face) => [f.outer, ...f.holes];
export const loopPairs = (l: Id[]): [Id, Id][] => l.map((a, i) => [a, l[(i + 1) % l.length]]);
export const faceVertexIds = (f: Face) => loops(f).flat();
export const edgeKey = (a: Id, b: Id) => (a < b ? `${a}_${b}` : `${b}_${a}`);

export function facesOfEdge(m: Model, a: Id, b: Id): Face[] {
  const k = edgeKey(a, b);
  return Object.values(m.faces).filter((f) => loops(f).some((l) => loopPairs(l).some(([x, y]) => edgeKey(x, y) === k)));
}

export function newell(P: Vector3[]) {
  const n = new Vector3();
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length];
    n.x += (a.y - b.y) * (a.z + b.z);
    n.y += (a.z - b.z) * (a.x + b.x);
    n.z += (a.x - b.x) * (a.y + b.y);
  });
  return n;
}

/** Adaugă o față cu normala dorită; orientează buclele (exterior CCW, găuri CW) și creează muchiile. */
export function addFace(m: Model, outer: Id[], normal: Vector3, holes: Id[][] = [], material?: Id): Id {
  const orient = (l: Id[], ccw: boolean) => ((newell(l.map((id) => pos(m, id))).dot(normal) > 0) === ccw ? l : [...l].reverse());
  const o = orient(outer, true), hs = holes.map((h) => orient(h, false));
  for (const l of [o, ...hs]) for (const [a, b] of loopPairs(l)) addEdge(m, a, b);
  const id = m.nextId++;
  m.faces[id] = { id, outer: o, holes: hs, normal: T(normal.clone().normalize()), ...(material !== undefined ? { material } : {}) };
  return id;
}

/** Normala din ordinea buclei exterioare (CCW ⇒ normala corectă). */
export function refreshNormals(m: Model, ids: Iterable<Id>) {
  for (const id of ids) {
    const f = m.faces[id];
    const n = f && newell(f.outer.map((v) => pos(m, v)));
    if (n && n.lengthSq() > 1e-18) f.normal = T(n.normalize());
  }
}

export function cleanupOrphans(m: Model) {
  const used = new Set<Id>();
  for (const e of Object.values(m.edges)) used.add(e.a).add(e.b);
  for (const id of Object.keys(m.vertices).map(Number)) if (!used.has(id)) delete m.vertices[id];
}

export const deleteFaces = (m: Model, ids: Id[]) => ids.forEach((id) => delete m.faces[id]);

/** Șterge muchii. Fețele care le foloseau dispar; cele coplanare rămase vecine se lipesc într-una. */
export function deleteEdges(m: Model, ids: Id[]) {
  const keys = new Set(ids.map((id) => m.edges[id]).filter(Boolean).map((e) => edgeKey(e.a, e.b)));
  const groups: { pl: PlaneDef; parents: Face[] }[] = [];
  for (const f of Object.values(m.faces)) {
    if (!loops(f).some((l) => loopPairs(l).some(([a, b]) => keys.has(edgeKey(a, b))))) continue;
    const pl = facePlane(m, f), g = groups.find((x) => samePlane(x.pl, pl));
    if (g) g.parents.push(f);
    else groups.push({ pl, parents: [f] });
    delete m.faces[f.id];
  }
  for (const id of ids) delete m.edges[id];
  for (const g of groups) rebuildInPlane(m, g.pl, new Set(), g.parents);
  cleanupOrphans(m);
}

export function selectionVertices(m: Model, s: Selection): Set<Id> {
  const out = new Set<Id>();
  for (const id of s.faces) if (m.faces[id]) faceVertexIds(m.faces[id]).forEach((v) => out.add(v));
  for (const id of s.edges) if (m.edges[id]) out.add(m.edges[id].a).add(m.edges[id].b);
  return out;
}

/** Copiază selecția din `src` în `dst` (vârfuri noi, fără sudare); întoarce selecția copiei.
 *  Instanțele copiate împart definiția (ca în SketchUp). */
export function copyInto(dst: Model, src: Model, s: Selection): Selection {
  const map = new Map<Id, Id>();
  const nv = (id: Id) => { if (!map.has(id)) map.set(id, addVertex(dst, pos(src, id))); return map.get(id)!; };
  const edges = new Set<Id>(), faces: Id[] = [], instances: Id[] = [];
  for (const fid of s.faces) {
    const f = src.faces[fid];
    if (!f) continue;
    const id = dst.nextId++;
    dst.faces[id] = { ...structuredClone(f), id, outer: f.outer.map(nv), holes: f.holes.map((h) => h.map(nv)) };
    for (const l of loops(dst.faces[id])) for (const [a, b] of loopPairs(l)) edges.add(addEdge(dst, a, b));
    faces.push(id);
  }
  for (const eid of s.edges) if (src.edges[eid]) edges.add(addEdge(dst, nv(src.edges[eid].a), nv(src.edges[eid].b)));
  for (const iid of s.instances) {
    if (!src.instances[iid]) continue;
    const id = dst.nextId++;
    dst.instances[id] = { ...structuredClone(src.instances[iid]), id };
    instances.push(id);
  }
  return { edges: [...edges], faces, instances };
}
export const copySelection = (m: Model, s: Selection) => copyInto(m, m, s);

/** Aplică matricea pe selecție: vârfurile ei și transformarea instanțelor selectate. */
export function transformSelection(m: Model, s: Selection, mat: Matrix4) {
  const vids = selectionVertices(m, s);
  transformVertices(m, vids, mat);
  for (const id of s.instances) {
    const i = m.instances[id];
    if (i) i.matrix = mat.clone().multiply(new Matrix4().fromArray(i.matrix)).toArray();
  }
  return vids;
}

/** Ștergere (Delete): fețele, muchiile (cu lipirea fețelor) și instanțele selectate. */
export function deleteSelection(m: Model, s: Selection) {
  deleteFaces(m, s.faces);
  deleteEdges(m, s.edges.filter((id) => m.edges[id]));
  for (const id of s.instances) delete m.instances[id];
}

/** Lipește vârfurile din `vids` de vârfurile existente aflate în aceeași poziție. */
export function weld(m: Model, vids: Iterable<Id>) {
  const moving = new Set(vids), rep = new Map<Id, Id>();
  for (const id of moving) {
    if (!m.vertices[id]) continue;
    const p = pos(m, id);
    const other = Object.values(m.vertices).find((v) => !moving.has(v.id) && V(v.p).distanceTo(p) < TOL);
    if (other) rep.set(id, other.id);
  }
  if (!rep.size) return;
  const r = (id: Id) => rep.get(id) ?? id, seen = new Set<string>();
  for (const e of Object.values(m.edges)) {
    e.a = r(e.a);
    e.b = r(e.b);
    const k = edgeKey(e.a, e.b);
    if (e.a === e.b || seen.has(k)) delete m.edges[e.id];
    else seen.add(k);
  }
  for (const f of Object.values(m.faces)) { f.outer = f.outer.map(r); f.holes = f.holes.map((h) => h.map(r)); }
  for (const id of rep.keys()) delete m.vertices[id];
}

/** Aplică matricea pe vârfuri; recalculează normalele; o oglindire inversează fețele mutate integral. */
export function transformVertices(m: Model, vids: Set<Id>, mat: Matrix4) {
  for (const id of vids) if (m.vertices[id]) m.vertices[id].p = T(pos(m, id).applyMatrix4(mat));
  const mirror = mat.determinant() < 0, touched: Id[] = [];
  for (const f of Object.values(m.faces)) {
    const ids = faceVertexIds(f);
    if (!ids.some((i) => vids.has(i))) continue;
    if (mirror && ids.every((i) => vids.has(i))) { f.outer.reverse(); f.holes.forEach((h) => h.reverse()); }
    touched.push(f.id);
  }
  refreshNormals(m, touched);
}

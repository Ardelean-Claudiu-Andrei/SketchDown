// Documentul ierarhic: definiții (grupuri / componente), instanțe, contexte de editare. Pur, testabil.
import { Box3, Matrix4, Vector3 } from 'three';
import { V } from '../geometry/vec';
import { addEdge, addVertex, pos } from './edges';
import { cleanupOrphans, copyInto, deleteFaces, facesOfEdge, transformSelection, weld, type Selection } from './topology';
import { emptyModel, type Doc, type Id, type Instance, type Model } from './types';

export const mat4 = (i: Instance) => new Matrix4().fromArray(i.matrix);
const IDENTITY = new Matrix4().toArray();

/** Containerul activ pentru calea de instanțe + transformarea lui în lume. Calea invalidă se trunchiază. */
export function resolve(doc: Doc, path: Id[]) {
  let ents = doc.root, depth = 0;
  const matrix = new Matrix4();
  for (const id of path) {
    const inst = ents.instances[id], def = inst && doc.defs[inst.def];
    if (!def) break;
    matrix.multiply(mat4(inst));
    ents = def.ents;
    depth++;
  }
  return { ents, matrix, depth };
}

export const hiddenTags = (doc: Doc) => new Set(Object.values(doc.tags).filter((t) => !t.visible).map((t) => t.id));
export const visible = (i: Instance, hidden: Set<Id>) => i.tag === undefined || !hidden.has(i.tag);
export const instanceName = (doc: Doc, i: Instance) => i.name || doc.defs[i.def]?.name || '?';

/** Câte instanțe folosesc definiția (în tot documentul). */
export function defUsers(doc: Doc, defId: Id) {
  let n = 0;
  for (const m of [doc.root, ...Object.values(doc.defs).map((d) => d.ents)])
    for (const i of Object.values(m.instances)) if (i.def === defId) n++;
  return n;
}

/** Face definiția instanței unică (copie proprie), dacă e partajată. Întoarce true dacă a schimbat ceva. */
export function makeUnique(doc: Doc, ents: Model, instId: Id) {
  const inst = ents.instances[instId], def = inst && doc.defs[inst.def];
  if (!def || defUsers(doc, def.id) < 2) return false;
  const id = doc.nextId++;
  doc.defs[id] = { ...structuredClone(def), id, name: def.kind === 'component' ? `${def.name}#${id}` : def.name };
  inst.def = id;
  return true;
}

/** Mută selecția din `ents` într-o definiție nouă și pune în locul ei o instanță. Întoarce id-ul instanței. */
export function makeGroup(doc: Doc, ents: Model, s: Selection, kind: 'group' | 'component', name: string): Id | null {
  if (!s.faces.length && !s.edges.length && !s.instances.length) return null;
  const inner = emptyModel();
  copyInto(inner, ents, s);
  // muchiile selectate rămân afară doar dacă le mai folosește o față neselectată (ca în SketchUp)
  deleteFaces(ents, s.faces);
  for (const id of s.edges) {
    const e = ents.edges[id];
    if (e && !facesOfEdge(ents, e.a, e.b).length) delete ents.edges[id];
  }
  for (const id of s.instances) delete ents.instances[id];
  cleanupOrphans(ents);
  const def = doc.nextId++;
  doc.defs[def] = { id: def, name, kind, ents: inner };
  const id = ents.nextId++;
  ents.instances[id] = { id, def, matrix: [...IDENTITY] };
  return id;
}

/** Explodează instanța: conținutul definiției, transformat, ajunge în container (sudat la contact). */
export function explode(doc: Doc, ents: Model, instId: Id): Selection | null {
  const inst = ents.instances[instId], def = inst && doc.defs[inst.def];
  if (!def) return null;
  const src = def.ents;
  const all = { edges: Object.keys(src.edges).map(Number), faces: Object.keys(src.faces).map(Number), instances: Object.keys(src.instances).map(Number) };
  const copy = copyInto(ents, src, all);
  for (const f of copy.faces) if (inst.material !== undefined && ents.faces[f].material === undefined) ents.faces[f].material = inst.material;
  weld(ents, transformSelection(ents, copy, mat4(inst)));
  delete ents.instances[instId];
  if (defUsers(doc, def.id) === 0) delete doc.defs[def.id];
  return copy;
}

/** Cutia de încadrare a instanței, în coordonatele containerului ei. */
export function instanceBox(doc: Doc, inst: Instance, hidden = new Set<Id>(), depth = 0): Box3 {
  const box = new Box3(), def = doc.defs[inst.def], m = mat4(inst);
  if (!def || depth > 32) return box;
  for (const v of Object.values(def.ents.vertices)) box.expandByPoint(V(v.p).applyMatrix4(m));
  for (const i of Object.values(def.ents.instances))
    if (visible(i, hidden)) box.union(instanceBox(doc, i, hidden, depth + 1).applyMatrix4(m));
  return box;
}

export function boxCorners(b: Box3): Vector3[] {
  if (b.isEmpty()) return [];
  return [0, 1, 2, 3, 4, 5, 6, 7].map((k) => new Vector3(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z));
}

/** Container doar pentru inferențe: geometria activă + muchiile instanțelor vizibile (id-uri temporare). */
export function snapModel(doc: Doc, ents: Model): Model {
  if (!Object.keys(ents.instances).length) return ents;
  const out: Model = { ...ents, vertices: { ...ents.vertices }, edges: { ...ents.edges }, nextId: ents.nextId };
  const hidden = hiddenTags(doc);
  const walk = (m: Model, mat: Matrix4, depth: number) => {
    if (depth > 32) return;
    for (const i of Object.values(m.instances)) {
      const def = doc.defs[i.def];
      if (!def || !visible(i, hidden)) continue;
      const w = mat.clone().multiply(mat4(i)), map = new Map<Id, Id>();
      const nv = (id: Id) => { if (!map.has(id)) map.set(id, addVertex(out, pos(def.ents, id).applyMatrix4(w))); return map.get(id)!; };
      for (const e of Object.values(def.ents.edges)) addEdge(out, nv(e.a), nv(e.b));
      walk(def.ents, w, depth + 1);
    }
  };
  walk(ents, new Matrix4(), 0);
  return out;
}


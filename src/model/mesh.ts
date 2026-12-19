// Document → tablouri pentru randare (triangulare în planul feței), cu instanțe transformate.
import { Color, Matrix4, ShapeUtils, Vector2, Vector3 } from 'three';
import { frame } from '../geometry/plane';
import { V } from '../geometry/vec';
import { mat4, visible } from './doc';
import { pos } from './edges';
import { EMPTY_SEL, type Selection } from './topology';
import type { Doc, Face, Id, Model } from './types';

export const FRONT = '#f2efe8';
export const BACK = '#b8b2c9';
const SEL = new Color('#5b8def');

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

/** Cine deține triunghiul: o față a containerului activ sau o instanță (de nivel superior) din el. */
export type Owner = { kind: 'face' | 'instance'; id: Id };
/** `mats`: materialul texturat al fiecărui triunghi (-1 = doar culoare); `uvs` în repetări ale plăcii. */
export interface MeshData { positions: number[]; colors: number[]; uvs: number[]; mats: number[]; owners: Owner[]; edges: number[]; selEdges: number[] }
export const emptyMesh = (): MeshData => ({ positions: [], colors: [], uvs: [], mats: [], owners: [], edges: [], selEdges: [] });

interface Opts { doc?: Doc; mat?: Matrix4; sel?: Selection; hidden?: Set<Id>; skip?: Id; owner?: Owner; material?: Id; selected?: boolean; depth?: number }

/** Adaugă în `out` geometria containerului și, recursiv, a instanțelor vizibile. */
export function appendMesh(out: MeshData, m: Model, o: Opts = {}) {
  const mat = o.mat ?? new Matrix4(), s = o.sel ?? EMPTY_SEL, depth = o.depth ?? 0;
  const sf = new Set(s.faces), se = new Set(s.edges), si = new Set(s.instances);
  for (const f of Object.values(m.faces)) {
    const mid = f.material ?? o.material, mtl = mid !== undefined ? o.doc?.materials[mid] : undefined;
    const c = new Color(mtl?.texture ? '#ffffff' : (mtl?.color ?? FRONT)); // textura e înmulțită cu culoarea vârfului
    if (sf.has(f.id)) c.lerp(SEL, 0.5);
    const fr = frame(V(f.normal));
    for (const t of triangulateFace(m, f)) {
      for (const q of t) {
        const p = q.clone().applyMatrix4(mat);
        out.positions.push(p.x, p.y, p.z);
        out.colors.push(c.r, c.g, c.b);
        out.uvs.push(mtl?.texture ? q.dot(fr.u) / mtl.size[0] : 0, mtl?.texture ? q.dot(fr.v) / mtl.size[1] : 0);
      }
      out.mats.push(mtl?.texture ? mtl.id : -1);
      out.owners.push(o.owner ?? { kind: 'face', id: f.id });
    }
  }
  for (const e of Object.values(m.edges))
    (o.selected || se.has(e.id) ? out.selEdges : out.edges).push(...pos(m, e.a).applyMatrix4(mat).toArray(), ...pos(m, e.b).applyMatrix4(mat).toArray());
  if (!o.doc || depth > 32) return out;
  for (const i of Object.values(m.instances)) {
    const def = o.doc.defs[i.def];
    if (!def || i.id === o.skip || !visible(i, o.hidden ?? new Set())) continue;
    appendMesh(out, def.ents, {
      doc: o.doc, hidden: o.hidden, depth: depth + 1,
      mat: mat.clone().multiply(mat4(i)),
      owner: o.owner ?? { kind: 'instance', id: i.id },
      material: i.material ?? o.material,
      selected: o.selected || si.has(i.id),
    });
  }
  return out;
}

/** Compatibilitate: un singur container, fără instanțe. */
export function buildMeshData(m: Model, sel: Selection = EMPTY_SEL) {
  const d = appendMesh(emptyMesh(), m, { sel });
  return { ...d, faceIds: d.owners.map((x) => x.id) };
}

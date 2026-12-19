// Construiește obiectele three.js pentru un MeshData: fețe (cu texturi, pe grupuri de material), muchii, secțiuni.
import {
  BackSide, BufferGeometry, Color, Float32BufferAttribute, FrontSide, LineBasicMaterial, LineDashedMaterial, LineSegments, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector3, type Material, type Object3D, type Plane, type Texture,
} from 'three';
import { frame } from '../geometry/plane';
import { BACK, type MeshData } from '../model/mesh';
import { sectionPlane, sectionSegments } from '../model/section';
import type { Doc, Style } from '../model/types';

export interface Look { doc: Doc; style: Style; planes: Plane[]; faded?: boolean; shadows?: boolean; onTexture(): void }

const offset = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
const textures = new Map<string, Texture>();
const loader = new TextureLoader();

function texture(src: string, onLoad: () => void) {
  let t = textures.get(src);
  if (!t) {
    t = loader.load(src, onLoad);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.colorSpace = SRGBColorSpace;
    textures.set(src, t);
  }
  return t;
}

/** Geometrie cu triunghiurile ordonate pe material (un grup per material texturat). */
function sortedGeometry(d: MeshData) {
  const order = d.mats.map((_, i) => i).sort((a, b) => d.mats[a] - d.mats[b]);
  const pick = (src: number[], k: number) => order.flatMap((t) => src.slice(t * 3 * k, (t + 1) * 3 * k));
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pick(d.positions, 3), 3));
  g.setAttribute('color', new Float32BufferAttribute(pick(d.colors, 3), 3));
  g.setAttribute('uv', new Float32BufferAttribute(pick(d.uvs, 2), 2));
  g.computeVertexNormals();
  const ids: number[] = [];
  order.forEach((t, i) => {
    const mid = d.mats[t];
    if (!i || d.mats[order[i - 1]] !== mid) { ids.push(mid); g.addGroup(i * 3, 0, ids.length - 1); }
    g.groups[g.groups.length - 1].count += 3;
  });
  return { g, ids };
}

const segments = (data: number[], mat: LineBasicMaterial) => {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(data, 3));
  return new LineSegments(g, mat);
};

export function meshObjects(d: MeshData, look: Look): Object3D[] {
  const clip = { clippingPlanes: look.planes };
  const fade = look.faded ? { transparent: true, opacity: 0.25, depthWrite: false } : {};
  const out: Object3D[] = [
    segments(d.edges, new LineBasicMaterial({ color: 0x1e1d1b, ...clip, ...(look.faded ? { transparent: true, opacity: 0.2 } : {}) })),
    segments(d.selEdges, new LineBasicMaterial({ color: 0x2a6fdb, ...clip })),
  ];
  if (look.style === 'wireframe' || !d.positions.length) return out;
  const { g, ids } = sortedGeometry(d);
  let front: Material[], back: Material;
  if (look.style === 'hidden') {
    front = ids.map(() => new MeshBasicMaterial({ color: 0xffffff, side: FrontSide, ...offset, ...clip, ...fade }));
    back = new MeshBasicMaterial({ color: 0xffffff, side: BackSide, ...offset, ...clip, ...fade });
  } else {
    front = ids.map((mid) => {
      const src = mid >= 0 ? look.doc.materials[mid]?.texture : undefined;
      return new MeshLambertMaterial({ vertexColors: true, side: FrontSide, map: src ? texture(src, look.onTexture) : null, ...offset, ...clip, ...fade });
    });
    back = new MeshLambertMaterial({ color: BACK, side: BackSide, ...offset, ...clip, ...fade });
  }
  const f = new Mesh(g, front), b = new Mesh(g, back);
  f.castShadow = f.receiveShadow = b.castShadow = !!look.shadows && !look.faded;
  out.push(f, b);
  return out;
}

/** Planurile de secțiune (contur portocaliu; cel activ plin) și linia neagră a tăieturii. */
export function sectionObjects(doc: Doc, positions: number[]): Object3D[] {
  if (!doc.sections.length) return [];
  const pts = [];
  for (let i = 0; i < positions.length; i += 3) pts.push(new Vector3(positions[i], positions[i + 1], positions[i + 2]));
  const c = pts.reduce((a, p) => a.add(p), new Vector3()).divideScalar(Math.max(pts.length, 1));
  const r = Math.max(1, ...pts.map((p) => p.distanceTo(c))) * 1.1;
  const out: Object3D[] = [];
  for (const s of doc.sections) {
    const active = s.id === doc.activeSection, plane = sectionPlane(s);
    if (active) out.push(segments(sectionSegments(positions, plane), new LineBasicMaterial({ color: 0x000000 })));
    if (!doc.showSections) continue;
    const o = plane.projectPoint(c, new Vector3()), { u, v } = frame(plane.normal);
    const corner = (a: number, b: number) => o.clone().addScaledVector(u, a * r).addScaledVector(v, b * r).toArray();
    const sq = [corner(-1, -1), corner(1, -1), corner(1, -1), corner(1, 1), corner(1, 1), corner(-1, 1), corner(-1, 1), corner(-1, -1)].flat();
    const arrow = [...o.toArray(), ...o.clone().addScaledVector(plane.normal, r * 0.25).toArray()];
    const color = new Color(0xd9622b);
    const l = segments([...sq, ...arrow], active ? new LineBasicMaterial({ color }) : new LineDashedMaterial({ color, dashSize: r / 20, gapSize: r / 30 }));
    if (!active) l.computeLineDistances();
    out.push(l);
  }
  return out;
}

export function disposeAll(objs: Object3D[]) {
  for (const o of objs) o.traverse((x) => {
    const m = x as Mesh;
    m.geometry?.dispose();
    for (const mat of [m.material].flat()) if (mat && !(mat as MeshLambertMaterial).map) mat.dispose();
  });
}

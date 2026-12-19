import { useEffect, useMemo } from 'react';
import {
  BackSide, BufferGeometry, DoubleSide, Float32BufferAttribute, FrontSide, Group, LineBasicMaterial, LineDashedMaterial, LineSegments, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, Points, PointsMaterial, Vector3, type Matrix4,
} from 'three';
import { V } from '../geometry/vec';
import { hiddenTags, mat4, resolve } from '../model/doc';
import { appendMesh, BACK, emptyMesh, type MeshData } from '../model/mesh';
import type { Model } from '../model/types';
import { useApp } from '../store/app';
import { useModel } from '../store/model';
import { registry } from './registry';

const offset = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
const MATS = {
  front: new MeshLambertMaterial({ vertexColors: true, side: FrontSide, ...offset }),
  back: new MeshLambertMaterial({ color: BACK, side: BackSide, ...offset }),
  edge: new LineBasicMaterial({ color: 0x1e1d1b }),
};
// restul modelului, estompat, cât timp editezi un grup / o componentă
const FADED = {
  front: new MeshLambertMaterial({ vertexColors: true, side: FrontSide, transparent: true, opacity: 0.25, depthWrite: false, ...offset }),
  back: new MeshLambertMaterial({ color: BACK, side: BackSide, transparent: true, opacity: 0.25, depthWrite: false, ...offset }),
  edge: new LineBasicMaterial({ color: 0x1e1d1b, transparent: true, opacity: 0.2 }),
};
const pickMat = new MeshBasicMaterial({ side: DoubleSide });
const selEdgeMat = new LineBasicMaterial({ color: 0x2a6fdb });
const guideMat = new LineDashedMaterial({ color: 0x7a756b, dashSize: 0.15, gapSize: 0.1 });
const guidePtMat = new PointsMaterial({ color: 0x7a756b, size: 7, sizeAttenuation: false });

const segments = (data: number[], mat: LineBasicMaterial) => {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(data, 3));
  return new LineSegments(g, mat);
};

function meshObjects(d: MeshData, mats: typeof MATS) {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(d.positions, 3));
  g.setAttribute('color', new Float32BufferAttribute(d.colors, 3));
  g.computeVertexNormals();
  return [new Mesh(g, mats.front), new Mesh(g, mats.back), segments(d.edges, mats.edge), segments(d.selEdges, selEdgeMat)];
}

function guideObjects(m: Model, mat: Matrix4) {
  const lines: number[] = [], pts: Vector3[] = [];
  for (const g of Object.values(m.guides)) {
    if (g.kind === 'point') { pts.push(V(g.p)); continue; }
    const p = V(g.p), d = V(g.d!);
    lines.push(...p.clone().addScaledVector(d, -200).toArray(), ...p.clone().addScaledVector(d, 200).toArray());
  }
  const l = segments(lines, guideMat);
  l.computeLineDistances();
  const grp = new Group();
  grp.add(l, new Points(new BufferGeometry().setFromPoints(pts), guidePtMat));
  grp.matrixAutoUpdate = false;
  grp.matrix.copy(mat);
  return grp;
}

// Containerul activ (cu selecția, ghidajele și rezultatul provizoriu al uneltei), plus restul
// documentului estompat când editezi în context. Instanțele sunt randate recursiv.
export function ModelView() {
  const doc = useModel((s) => s.doc);
  const path = useModel((s) => s.path);
  const committed = useModel((s) => s.model);
  const preview = useModel((s) => s.preview);
  const sel = useApp((s) => s.selection);

  const objs = useMemo(() => {
    const hidden = hiddenTags(doc), { matrix } = resolve(doc, path), active = preview ?? committed;
    const out = [...meshObjects(appendMesh(emptyMesh(), active, { doc, hidden, mat: matrix, sel }), MATS), guideObjects(active, matrix)];
    if (path.length) {
      const rest = emptyMesh();
      let ents = doc.root;
      const m = resolve(doc, []).matrix;
      for (const id of path) {
        appendMesh(rest, ents, { doc, hidden, mat: m, skip: id });
        m.multiply(mat4(ents.instances[id]));
        ents = doc.defs[ents.instances[id].def].ents;
      }
      out.push(...meshObjects(rest, FADED));
    }
    return out;
  }, [doc, path, committed, preview, sel]);

  // picking pe containerul activ confirmat, în coordonate locale
  const pick = useMemo(() => {
    const d = appendMesh(emptyMesh(), committed, { doc, hidden: hiddenTags(doc) });
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(d.positions, 3));
    if (d.positions.length) g.computeBoundsTree();
    return { mesh: new Mesh(g, pickMat), owners: d.owners };
  }, [committed, doc]);

  useEffect(() => {
    registry.pick = pick.mesh;
    registry.owners = pick.owners;
    return () => { pick.mesh.geometry.disposeBoundsTree(); pick.mesh.geometry.dispose(); };
  }, [pick]);
  useEffect(() => () => objs.forEach((o) => o.traverse((x) => (x as Mesh).geometry?.dispose())), [objs]);

  return (
    <group name="model">
      {objs.map((o) => <primitive key={o.uuid} object={o} />)}
    </group>
  );
}

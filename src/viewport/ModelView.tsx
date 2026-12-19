import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, LineDashedMaterial, LineSegments, Mesh, MeshBasicMaterial, Points, PointsMaterial, Vector3, type Matrix4 } from 'three';
import { V } from '../geometry/vec';
import { hiddenTags, mat4, resolve } from '../model/doc';
import { appendMesh, emptyMesh } from '../model/mesh';
import { sectionPlane } from '../model/section';
import type { Model } from '../model/types';
import { useApp } from '../store/app';
import { useModel } from '../store/model';
import { disposeAll, meshObjects, sectionObjects } from './meshObjects';
import { registry } from './registry';

const pickMat = new MeshBasicMaterial({ side: DoubleSide });
const guideMat = new LineDashedMaterial({ color: 0x7a756b, dashSize: 0.15, gapSize: 0.1 });
const guidePtMat = new PointsMaterial({ color: 0x7a756b, size: 7, sizeAttenuation: false });

function guideObjects(m: Model, mat: Matrix4) {
  const lines: number[] = [], pts: Vector3[] = [];
  for (const g of Object.values(m.guides)) {
    if (g.kind === 'point') { pts.push(V(g.p)); continue; }
    const p = V(g.p), d = V(g.d!);
    lines.push(...p.clone().addScaledVector(d, -200).toArray(), ...p.clone().addScaledVector(d, 200).toArray());
  }
  const lg = new BufferGeometry();
  lg.setAttribute('position', new Float32BufferAttribute(lines, 3));
  const l = new LineSegments(lg, guideMat);
  l.computeLineDistances();
  const grp = new Group();
  grp.add(l, new Points(new BufferGeometry().setFromPoints(pts), guidePtMat));
  grp.matrixAutoUpdate = false;
  grp.matrix.copy(mat);
  return grp;
}

// Containerul activ (cu selecția, ghidajele și rezultatul provizoriu al uneltei), plus restul
// documentului estompat când editezi în context. Stil, texturi, umbre și secțiune din document.
export function ModelView() {
  const doc = useModel((s) => s.doc);
  const path = useModel((s) => s.path);
  const committed = useModel((s) => s.model);
  const preview = useModel((s) => s.preview);
  const sel = useApp((s) => s.selection);
  const invalidate = useThree((s) => s.invalidate);

  const objs = useMemo(() => {
    const hidden = hiddenTags(doc), { matrix } = resolve(doc, path), active = preview ?? committed;
    const sec = doc.sections.find((s) => s.id === doc.activeSection);
    const look = { doc, style: doc.style, planes: sec ? [sectionPlane(sec)] : [], shadows: doc.shadows.on, onTexture: invalidate };
    const main = appendMesh(emptyMesh(), active, { doc, hidden, mat: matrix, sel });
    const out = [...meshObjects(main, look), guideObjects(active, matrix)];
    const all = [...main.positions];
    if (path.length) {
      const rest = emptyMesh();
      let ents = doc.root;
      const m = resolve(doc, []).matrix;
      for (const id of path) {
        appendMesh(rest, ents, { doc, hidden, mat: m, skip: id });
        m.multiply(mat4(ents.instances[id]));
        ents = doc.defs[ents.instances[id].def].ents;
      }
      out.push(...meshObjects(rest, { ...look, faded: true }));
      all.push(...rest.positions);
    }
    out.push(...sectionObjects(doc, all));
    return out;
  }, [doc, path, committed, preview, sel, invalidate]);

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
  useEffect(() => () => disposeAll(objs), [objs]);

  return (
    <group name="model">
      {objs.map((o) => <primitive key={o.uuid} object={o} />)}
    </group>
  );
}

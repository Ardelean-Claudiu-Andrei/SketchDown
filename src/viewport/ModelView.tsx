import { useEffect, useMemo } from 'react';
import {
  BackSide, BufferGeometry, DoubleSide, Float32BufferAttribute, FrontSide, LineBasicMaterial, LineDashedMaterial, LineSegments, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, Points, PointsMaterial, Vector3,
} from 'three';
import { V } from '../geometry/vec';
import { BACK, buildMeshData } from '../model/mesh';
import type { Model } from '../model/types';
import { useApp } from '../store/app';
import { useModel } from '../store/model';
import { registry } from './registry';

const offset = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
const frontMat = new MeshLambertMaterial({ vertexColors: true, side: FrontSide, ...offset });
const backMat = new MeshLambertMaterial({ color: BACK, side: BackSide, ...offset });
const pickMat = new MeshBasicMaterial({ side: DoubleSide });
const edgeMat = new LineBasicMaterial({ color: 0x1e1d1b });
const selEdgeMat = new LineBasicMaterial({ color: 0x2a6fdb });
const guideMat = new LineDashedMaterial({ color: 0x7a756b, dashSize: 0.15, gapSize: 0.1 });
const guidePtMat = new PointsMaterial({ color: 0x7a756b, size: 7, sizeAttenuation: false });

const segments = (data: number[], mat: LineBasicMaterial) => {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(data, 3));
  return new LineSegments(g, mat);
};

function guideObjects(m: Model) {
  const lines: number[] = [], pts: Vector3[] = [];
  for (const g of Object.values(m.guides)) {
    if (g.kind === 'point') { pts.push(V(g.p)); continue; }
    const p = V(g.p), d = V(g.d!);
    lines.push(...p.clone().addScaledVector(d, -200).toArray(), ...p.clone().addScaledVector(d, 200).toArray());
  }
  const l = segments(lines, guideMat);
  l.computeLineDistances();
  return [l, new Points(new BufferGeometry().setFromPoints(pts), guidePtMat)];
}

// Fețe (față/spate cu culori diferite), muchii negre, selecția în albastru, ghidaje punctate.
// Afișează rezultatul provizoriu al uneltei, dacă există.
export function ModelView() {
  const model = useModel((s) => s.preview ?? s.model);
  const committed = useModel((s) => s.model);
  const sel = useApp((s) => s.selection);
  const objs = useMemo(() => {
    const d = buildMeshData(model, sel);
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(d.positions, 3));
    g.setAttribute('color', new Float32BufferAttribute(d.colors, 3));
    g.computeVertexNormals();
    return {
      g, front: new Mesh(g, frontMat), back: new Mesh(g, backMat),
      edges: segments(d.edges, edgeMat), selEdges: segments(d.selEdges, selEdgeMat), guides: guideObjects(model),
    };
  }, [model, sel]);

  // picking-ul se face mereu pe modelul confirmat (nu pe cel provizoriu)
  const pick = useMemo(() => {
    const d = buildMeshData(committed);
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(d.positions, 3));
    if (d.positions.length) g.computeBoundsTree();
    return { mesh: new Mesh(g, pickMat), faceIds: d.faceIds };
  }, [committed]);

  useEffect(() => {
    registry.pick = pick.mesh;
    registry.faceIds = pick.faceIds;
    return () => { pick.mesh.geometry.disposeBoundsTree(); pick.mesh.geometry.dispose(); };
  }, [pick]);
  useEffect(() => () => {
    objs.g.dispose();
    for (const o of [objs.edges, objs.selEdges, ...objs.guides]) o.geometry.dispose();
  }, [objs]);

  return (
    <group name="model">
      <primitive object={objs.front} />
      <primitive object={objs.back} />
      <primitive object={objs.edges} />
      <primitive object={objs.selEdges} />
      {objs.guides.map((o) => <primitive key={o.uuid} object={o} />)}
    </group>
  );
}

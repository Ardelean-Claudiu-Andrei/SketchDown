import { useEffect, useMemo } from 'react';
import {
  BackSide, BufferGeometry, DoubleSide, Float32BufferAttribute, FrontSide, LineBasicMaterial, LineSegments, Mesh,
  MeshBasicMaterial, MeshLambertMaterial,
} from 'three';
import { BACK, buildMeshData } from '../model/mesh';
import { useModel } from '../store/model';
import { registry } from './registry';

const offset = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
const frontMat = new MeshLambertMaterial({ vertexColors: true, side: FrontSide, ...offset });
const backMat = new MeshLambertMaterial({ color: BACK, side: BackSide, ...offset });
const pickMat = new MeshBasicMaterial({ side: DoubleSide });
const edgeMat = new LineBasicMaterial({ color: 0x1e1d1b });

// Fețe (față/spate cu culori diferite) + muchii negre. Reconstruit la fiecare schimbare a modelului.
export function ModelView() {
  const model = useModel((s) => s.model);
  const objs = useMemo(() => {
    const d = buildMeshData(model);
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(d.positions, 3));
    g.setAttribute('color', new Float32BufferAttribute(d.colors, 3));
    g.computeVertexNormals();
    if (d.positions.length) g.computeBoundsTree();
    const eg = new BufferGeometry();
    eg.setAttribute('position', new Float32BufferAttribute(d.edges, 3));
    return { front: new Mesh(g, frontMat), back: new Mesh(g, backMat), pick: new Mesh(g, pickMat), edges: new LineSegments(eg, edgeMat), faceIds: d.faceIds };
  }, [model]);

  useEffect(() => {
    registry.pick = objs.pick;
    registry.faceIds = objs.faceIds;
    return () => {
      objs.front.geometry.disposeBoundsTree();
      objs.front.geometry.dispose();
      objs.edges.geometry.dispose();
    };
  }, [objs]);

  return (
    <group name="model">
      <primitive object={objs.front} />
      <primitive object={objs.back} />
      <primitive object={objs.edges} />
    </group>
  );
}

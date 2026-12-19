import { BufferGeometry, Mesh, Raycaster } from 'three';
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from 'three-mesh-bvh';
import type { FaceHit } from '../inference/infer';
import type { Owner } from '../model/mesh';

// three-mesh-bvh: raycasting accelerat pe toate mesh-urile
BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
Mesh.prototype.raycast = acceleratedRaycast;

/** Mesh-ul de picking al containerului activ (coordonate locale) + maparea triunghi → față / instanță. */
export const registry: { pick: Mesh | null; owners: Owner[] } = { pick: null, owners: [] };

export function pickFace(raycaster: Raycaster): FaceHit | null {
  if (!registry.pick) return null;
  raycaster.firstHitOnly = true;
  const hit = raycaster.intersectObject(registry.pick, false)[0];
  const o = hit?.faceIndex != null ? registry.owners[hit.faceIndex] : undefined;
  if (!o || !hit.face) return null;
  const normal = hit.face.normal.clone();
  if (normal.dot(raycaster.ray.direction) > 0 && o.kind === 'instance') normal.negate();
  return o.kind === 'face' ? { point: hit.point, faceId: o.id, normal } : { point: hit.point, faceId: -1, instanceId: o.id, normal };
}

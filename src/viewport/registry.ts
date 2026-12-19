import { BufferGeometry, Mesh, Raycaster, Vector3 } from 'three';
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from 'three-mesh-bvh';
import type { FaceHit } from '../inference/infer';
import type { Id, Model } from '../model/types';

// three-mesh-bvh: raycasting accelerat pe toate mesh-urile
BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
Mesh.prototype.raycast = acceleratedRaycast;

/** Mesh-ul de picking al fețelor (setat de ModelView) + maparea triunghi → față. */
export const registry: { pick: Mesh | null; faceIds: Id[] } = { pick: null, faceIds: [] };

export function pickFace(raycaster: Raycaster, model: Model): FaceHit | null {
  if (!registry.pick) return null;
  raycaster.firstHitOnly = true;
  const hit = raycaster.intersectObject(registry.pick, false)[0];
  if (!hit || hit.faceIndex == null) return null;
  const faceId = registry.faceIds[hit.faceIndex], f = model.faces[faceId];
  return f ? { point: hit.point, faceId, normal: new Vector3(...f.normal) } : null;
}

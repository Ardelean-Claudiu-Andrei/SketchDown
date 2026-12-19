import type { Vector3 } from 'three';
import { edgesOnSegment, insertSegment } from './edges';
import { rebuildFaces } from './faces';
import type { Model } from './types';

/** Desenează segmente: inserare cu spargere, apoi fețe automate. Mută `m`. */
export function drawSegments(m: Model, segs: [Vector3, Vector3][]) {
  for (const [a, b] of segs) insertSegment(m, a, b);
  rebuildFaces(m, [...new Set(segs.flatMap(([a, b]) => edgesOnSegment(m, a, b)))]);
}

export function drawPolyline(m: Model, pts: Vector3[], closed = false) {
  const segs: [Vector3, Vector3][] = pts.slice(1).map((p, i) => [pts[i], p]);
  if (closed && pts.length > 2) segs.push([pts[pts.length - 1], pts[0]]);
  drawSegments(m, segs);
}

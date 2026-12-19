import { Plane, Vector3 } from 'three';
import { frame } from '../geometry/plane';
import type { Inference } from '../inference/infer';

export interface DrawingPlane { n: Vector3; u: Vector3; v: Vector3; plane: Plane }

/** Planul de desen pornind de la primul click: fața de sub cursor sau un plan orizontal. */
export function drawingPlane(r: Inference): DrawingPlane {
  const f = frame(r.normal ?? new Vector3(0, 0, 1));
  return { ...f, plane: new Plane().setFromNormalAndCoplanarPoint(f.n, r.p) };
}

export const DIRECTIONAL = new Set(['axis', 'parallel', 'perpendicular']);

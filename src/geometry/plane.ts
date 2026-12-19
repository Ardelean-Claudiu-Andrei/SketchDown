import { Vector3 } from 'three';
import { TOL } from '../model/types';

export interface PlaneDef { n: Vector3; d: number } // n·p = d, cu n canonic
export type P2 = [number, number];

/** Plan cu normala canonică (componenta dominantă pozitivă), ca planele egale să se compare ușor. */
export function canonicalPlane(n: Vector3, p: Vector3): PlaneDef {
  const c = n.clone().normalize();
  const a = [Math.abs(c.x), Math.abs(c.y), Math.abs(c.z)];
  if (c.getComponent(a.indexOf(Math.max(...a))) < 0) c.negate();
  return { n: c, d: c.dot(p) };
}
export const samePlane = (a: PlaneDef, b: PlaneDef) => a.n.distanceTo(b.n) < 1e-6 && Math.abs(a.d - b.d) < TOL;
export const onPlane = (pl: PlaneDef, p: Vector3) => Math.abs(pl.n.dot(p) - pl.d) < TOL;

/** Bază ortonormată (u, v, n), dreaptă: CCW în (u,v) = CCW privit dinspre n. */
export function frame(normal: Vector3) {
  const n = normal.clone().normalize();
  const u = Math.abs(n.z) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1).cross(n);
  u.addScaledVector(n, -u.dot(n)).normalize();
  return { u, v: n.clone().cross(u), n };
}
export const to2D = (p: Vector3, f: { u: Vector3; v: Vector3 }): P2 => [p.dot(f.u), p.dot(f.v)];

export function area2(P: P2[]) {
  let s = 0;
  for (let i = 0; i < P.length; i++) {
    const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % P.length];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
}

export function pointInPolygon([x, y]: P2, P: P2[]) {
  let inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i], [xj, yj] = P[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

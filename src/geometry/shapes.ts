import { Vector3 } from 'three';

export const rectCorners = (o: Vector3, u: Vector3, v: Vector3, a: number, b: number) => [
  o.clone(),
  o.clone().addScaledVector(u, a),
  o.clone().addScaledVector(u, a).addScaledVector(v, b),
  o.clone().addScaledVector(v, b),
];

/** Poligon regulat cu n laturi, centrat în c, cu un vârf în direcția lui `start`. `normal` unitar. */
export function ngon(c: Vector3, start: Vector3, normal: Vector3, n: number): Vector3[] {
  const r = start.clone().sub(c);
  r.addScaledVector(normal, -r.dot(normal));
  return Array.from({ length: n }, (_, i) => c.clone().add(r.clone().applyAxisAngle(normal, (2 * Math.PI * i) / n)));
}

/** Arc prin p0 și p1 cu săgeata h (semn = partea, față de normal × coardă), în n segmente. */
export function arcPoints(p0: Vector3, p1: Vector3, h: number, normal: Vector3, n: number): Vector3[] {
  const chord = p1.clone().sub(p0), c = chord.length() / 2;
  if (Math.abs(h) < 1e-9 || c < 1e-9) return [p0.clone(), p1.clone()];
  const w = normal.clone().cross(chord).normalize();
  const mid = p0.clone().add(p1).multiplyScalar(0.5);
  const r = (c * c + h * h) / (2 * Math.abs(h));
  const center = mid.clone().addScaledVector(w, h - Math.sign(h) * r);
  const sweep = 4 * Math.atan(Math.abs(h) / c);
  const apex = mid.clone().addScaledVector(w, h), r0 = p0.clone().sub(center);
  // sensul de rotație care trece prin vârful arcului
  const dir = r0.clone().applyAxisAngle(normal, sweep / 2).add(center).distanceTo(apex) < 1e-6 * (1 + r) ? 1 : -1;
  const pts = Array.from({ length: n + 1 }, (_, i) => center.clone().add(r0.clone().applyAxisAngle(normal, (dir * sweep * i) / n)));
  pts[0] = p0.clone();
  pts[n] = p1.clone();
  return pts;
}

import { Ray, Vector3 } from 'three';
import type { Vec3 } from '../model/types';

export const V = (p: Vec3) => new Vector3(p[0], p[1], p[2]);
export const T = (v: Vector3): Vec3 => [v.x, v.y, v.z];

/** Parametrul t pe dreapta P + t·d (d unitar) cel mai apropiat de rază. */
export function closestOnLineToRay(P: Vector3, d: Vector3, ray: Ray): number {
  const r = ray.direction, w = P.clone().sub(ray.origin), b = d.dot(r), den = 1 - b * b;
  return den < 1e-12 ? 0 : (b * r.dot(w) - d.dot(w)) / den;
}

/** Punctul de pe segmentul AB cel mai apropiat de rază. */
export function closestOnSegmentToRay(A: Vector3, B: Vector3, ray: Ray): Vector3 {
  const d = B.clone().sub(A), len = d.length();
  if (len < 1e-12) return A.clone();
  d.divideScalar(len);
  return A.clone().addScaledVector(d, Math.min(len, Math.max(0, closestOnLineToRay(A, d, ray))));
}

/** t ∈ (0,1) dacă P e strict în interiorul segmentului AB (la toleranță), altfel null. */
export function paramOnSegment(P: Vector3, A: Vector3, B: Vector3, tol: number): number | null {
  const d = B.clone().sub(A), L2 = d.lengthSq();
  if (L2 < 1e-18) return null;
  const t = P.clone().sub(A).dot(d) / L2, len = Math.sqrt(L2);
  if (t * len <= tol || (1 - t) * len <= tol) return null;
  return A.clone().addScaledVector(d, t).distanceTo(P) < tol ? t : null;
}

/** P pe segmentul închis AB (capete incluse). */
export function onClosedSegment(P: Vector3, A: Vector3, B: Vector3, tol: number): boolean {
  return P.distanceTo(A) < tol || P.distanceTo(B) < tol || paramOnSegment(P, A, B, tol) !== null;
}

/** Intersecția interioară (fără capete) a două segmente neparalele, în 3D. */
export function segmentIntersection(A: Vector3, B: Vector3, C: Vector3, D: Vector3, tol: number) {
  const d1 = B.clone().sub(A), d2 = D.clone().sub(C), r = A.clone().sub(C);
  const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r), c = d1.dot(r), b = d1.dot(d2), den = a * e - b * b;
  if (den <= 1e-12 * a * e) return null; // paralele
  const s = (b * f - c * e) / den, t = (b * s + f) / e;
  const p = A.clone().addScaledVector(d1, s);
  if (p.distanceTo(C.clone().addScaledVector(d2, t)) > tol) return null;
  const l1 = Math.sqrt(a), l2 = Math.sqrt(e);
  if (s * l1 <= tol || (1 - s) * l1 <= tol || t * l2 <= tol || (1 - t) * l2 <= tol) return null;
  return { s, t, p };
}

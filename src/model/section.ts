// Linia de tăietură a unui plan de secțiune prin triunghiuri (tablou plat x,y,z).
import { Plane, Vector3 } from 'three';
import type { Section } from './types';

export const sectionPlane = (s: Section) => {
  const n = new Vector3(...s.n).normalize();
  return new Plane(n, -n.dot(new Vector3(...s.p)));
};

/** Segmentele în care planul taie triunghiurile (pentru linia groasă a tăieturii). */
export function sectionSegments(positions: ArrayLike<number>, plane: Plane): number[] {
  const out: number[] = [], P = [new Vector3(), new Vector3(), new Vector3()];
  for (let i = 0; i + 8 < positions.length; i += 9) {
    P.forEach((p, k) => p.set(positions[i + k * 3], positions[i + k * 3 + 1], positions[i + k * 3 + 2]));
    const d = P.map((p) => plane.distanceToPoint(p)), hits: Vector3[] = [];
    for (let k = 0; k < 3; k++) {
      const a = d[k], b = d[(k + 1) % 3];
      if ((a < 0) !== (b < 0)) hits.push(P[k].clone().lerp(P[(k + 1) % 3], a / (a - b)));
    }
    if (hits.length === 2) out.push(...hits[0].toArray(), ...hits[1].toArray());
  }
  return out;
}

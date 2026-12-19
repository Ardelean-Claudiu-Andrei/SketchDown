// Matematica pură a camerei: fără React, fără scenă. Axa Z e „sus”.
import { Vector3 } from 'three';

export const UP = new Vector3(0, 0, 1);
export const FOV = 35;

export type ViewName = 'top' | 'front' | 'right' | 'iso';

// direcția de la țintă spre cameră
const VIEW_DIRS: Record<ViewName, [number, number, number]> = {
  top: [0, -1e-4, 1], // un pic înclinat, altfel OrbitControls e la pol (singularitate)
  front: [0, -1, 0],
  right: [1, 0, 0],
  iso: [1, -1, 1],
};

export const viewDir = (v: ViewName) => new Vector3(...VIEW_DIRS[v]).normalize();

const halfFov = (fovDeg: number) => (fovDeg * Math.PI) / 360;

/** Distanța la care o sferă de rază r încape în cadrul unei camere perspectivă. */
export function fitDistance(r: number, fovDeg: number, aspect: number) {
  const v = halfFov(fovDeg);
  const h = Math.atan(Math.tan(v) * aspect);
  return r / Math.sin(Math.min(v, h));
}

/** Zoom ortografic care arată la fel ca o cameră perspectivă la distanța d (la nivelul țintei). */
export const orthoZoom = (d: number, fovDeg: number, viewportH: number) =>
  viewportH / (2 * d * Math.tan(halfFov(fovDeg)));

/** Inversa lui orthoZoom. */
export const perspDistance = (zoom: number, fovDeg: number, viewportH: number) =>
  viewportH / (2 * zoom * Math.tan(halfFov(fovDeg)));

/** Zoom ortografic la care o sferă de rază r încape în viewport (pixeli). */
export const orthoFitZoom = (r: number, w: number, h: number) => Math.min(w, h) / (2 * r);

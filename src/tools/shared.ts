// Ajutoare comune uneltelor: țintele unei transformări, copii/matrice, raportor, dreptunghi pe ecran.
import { Matrix4, Plane, Vector3 } from 'three';
import { frame } from '../geometry/plane';
import { pos } from '../model/edges';
import { expandFace, isEmpty } from '../model/selection';
import { copySelection, selectionVertices, transformVertices, weld, type Selection } from '../model/topology';
import type { Model } from '../model/types';
import type { ScreenRect } from '../store/app';
import type { Pt, ToolCtx } from './types';

export const BLUE = 0x2a6fdb;

/** Selecția curentă sau, dacă e goală, entitatea de sub cursor (ca la Move/Rotate). */
export function targetSelection(ctx: ToolCtx): Selection | null {
  const s = ctx.selection();
  if (!isEmpty(s)) return s;
  const h = ctx.pick();
  if (!h || h.kind === 'guide') return null;
  return h.kind === 'face' ? expandFace(ctx.model(), h.id) : { edges: [h.id], faces: [] };
}

/** Aplică `mat(i)` pe selecție: mutare (i=1) sau `n` copii (i=1..n). Sudează la contact. */
export function applyTransform(m: Model, sel: Selection, mat: (i: number) => Matrix4, copy: boolean, n = 1) {
  if (!copy) {
    const vids = selectionVertices(m, sel);
    transformVertices(m, vids, mat(1));
    weld(m, vids);
    return;
  }
  for (let i = 1; i <= n; i++) {
    const c = copySelection(m, sel), vids = selectionVertices(m, c);
    transformVertices(m, vids, mat(i));
    weld(m, vids);
  }
}

export const translation = (d: Vector3) => new Matrix4().makeTranslation(d.x, d.y, d.z);
export const rotationAbout = (c: Vector3, axis: Vector3, a: number) =>
  translation(c).multiply(new Matrix4().makeRotationAxis(axis, a)).multiply(translation(c.clone().negate()));

/** Planul raportorului: săgeata blocată, normala feței sau solul. */
export function protractorPlane(lock: Vector3 | null, normal: Vector3 | undefined, c: Vector3) {
  const n = (lock ?? normal ?? new Vector3(0, 0, 1)).clone().normalize();
  return { n, plane: new Plane().setFromNormalAndCoplanarPoint(n, c) };
}

export function signedAngle(s: Vector3, v: Vector3, n: Vector3) {
  return Math.atan2(s.clone().cross(v).dot(n), s.dot(v));
}

/** Lipește unghiul de multiplii de 15° când e aproape (±2°). */
export function snapAngle(a: number) {
  const step = Math.PI / 12, near = Math.round(a / step) * step;
  return Math.abs(a - near) < Math.PI / 90 ? near : a;
}

/** Cerc de raportor + raze pentru preview. */
export function protractorLines(c: Vector3, n: Vector3, r: number) {
  const { u, v } = frame(n);
  return Array.from({ length: 49 }, (_, i) => {
    const t = (i / 48) * Math.PI * 2;
    return c.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(v, Math.sin(t) * r);
  });
}

export const degrees = (a: number) => `${+((a * 180) / Math.PI).toFixed(2)}°`;

export const inRect = (p: Pt, r: ScreenRect) =>
  p.x >= Math.min(r.x0, r.x1) && p.x <= Math.max(r.x0, r.x1) && p.y >= Math.min(r.y0, r.y1) && p.y <= Math.max(r.y0, r.y1);

/** Segmentul AB (pe ecran) atinge dreptunghiul? (eșantionare suficientă pentru selecție) */
export function segmentTouchesRect(a: Pt, b: Pt, r: ScreenRect) {
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    if (inRect({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, r)) return true;
  }
  return false;
}

export const edgeLines = (m: Model, ids: Iterable<number>, color = BLUE) =>
  [...ids].filter((id) => m.edges[id]).map((id) => ({ pts: [pos(m, m.edges[id].a), pos(m, m.edges[id].b)], color }));

import type { Vector3 } from 'three';
import { arcPoints } from '../geometry/shapes';
import { formatLength, parseVcb } from '../geometry/vcb';
import { COLORS } from '../inference/infer';
import { drawPolyline } from '../model/ops';
import { TOL } from '../model/types';
import { DIRECTIONAL, drawingPlane, type DrawingPlane } from './plane';
import type { ToolCtx, ToolModule } from './types';

/** Arc din 2 puncte: început, sfârșit, apoi săgeata (bulge). „Ns” = segmente. */
export function createArc(): ToolModule {
  let dp: DrawingPlane | null = null, p0: Vector3 | null = null, p1: Vector3 | null = null;
  let cur: Vector3 | null = null, curColor = COLORS.ink, h = 0, segs = 12;

  const perp = () => dp!.n.clone().cross(p1!.clone().sub(p0!)).normalize();
  function update(ctx: ToolCtx) {
    if (!p0) { ctx.infer(); return; }
    const r = ctx.infer(p1 ? { plane: dp!.plane, planeOnly: true } : { from: p0, plane: dp!.plane, planeOnly: true });
    if (!r) return;
    if (p1) h = r.p.clone().sub(p0.clone().add(p1).multiplyScalar(0.5)).dot(perp());
    else { cur = r.p.clone(); curColor = DIRECTIONAL.has(r.kind) ? r.color : COLORS.ink; }
  }
  function finish(ctx: ToolCtx) {
    const pts = arcPoints(p0!, p1!, h, dp!.n, segs);
    ctx.commit((m) => drawPolyline(m, pts));
    reset();
  }
  function setEnd(p: Vector3) { if (p.distanceTo(p0!) > TOL) { p1 = p.clone(); h = 0; } }
  function reset() { dp = p0 = p1 = cur = null; h = 0; }

  return {
    vcbLabel: 'Lungime',
    onPointerDown(ctx) {
      if (!p0) { const r = ctx.infer(); if (r) { dp = drawingPlane(r); p0 = r.p.clone(); } return; }
      update(ctx);
      if (!p1) { if (cur) setEnd(cur); return; }
      finish(ctx);
    },
    onPointerMove: update,
    onVcb(ctx, text) {
      const v = parseVcb(text, 1);
      if (!v) return;
      if (v.kind === 'segments') { segs = v.n; return; }
      if (!p0) return;
      if (!p1) {
        const d = cur ? cur.clone().sub(p0) : dp!.u.clone();
        if (d.lengthSq() < 1e-12) d.copy(dp!.u);
        return setEnd(p0.clone().addScaledVector(d.normalize(), Math.abs(v.values[0])));
      }
      h = Math.abs(v.values[0]) * (Math.sign(h) || 1);
      finish(ctx);
    },
    preview() {
      if (!p0) return { lines: [] };
      if (!p1) return cur ? { lines: [{ pts: [p0, cur], color: curColor }], measure: formatLength(p0.distanceTo(cur)) } : { lines: [] };
      return { lines: [{ pts: arcPoints(p0, p1, h, dp!.n, segs), color: COLORS.ink }], label: 'Săgeată', measure: formatLength(h) };
    },
    reset,
  };
}

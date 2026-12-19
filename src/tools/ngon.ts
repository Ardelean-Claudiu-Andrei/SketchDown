import type { Vector3 } from 'three';
import { ngon } from '../geometry/shapes';
import { formatLength, parseVcb } from '../geometry/vcb';
import { COLORS } from '../inference/infer';
import { drawPolyline } from '../model/ops';
import { TOL } from '../model/types';
import { drawingPlane, type DrawingPlane } from './plane';
import type { ToolCtx, ToolModule } from './types';

/** Cerc (24 laturi) și Poligon (6 laturi): centru, apoi rază. „Ns” schimbă numărul de laturi. */
export function createNgon(defaultSides: number): ToolModule {
  let dp: DrawingPlane | null = null, c: Vector3 | null = null, edge: Vector3 | null = null, sides = defaultSides;

  function update(ctx: ToolCtx) {
    const r = ctx.infer({ plane: dp!.plane, planeOnly: true });
    if (r) edge = r.p.clone();
  }
  function finish(ctx: ToolCtx) {
    if (!c || !edge || edge.distanceTo(c) < TOL) return;
    const pts = ngon(c, edge, dp!.n, sides);
    ctx.commit((m) => drawPolyline(m, pts, true));
    reset();
  }
  function reset() { dp = c = edge = null; }

  return {
    vcbLabel: 'Laturi',
    onPointerDown(ctx) {
      if (c) { update(ctx); return finish(ctx); }
      const r = ctx.infer();
      if (r) { dp = drawingPlane(r); c = r.p.clone(); }
    },
    onPointerMove(ctx) { if (c) update(ctx); else ctx.infer(); },
    onPointerUp(ctx) { if (ctx.dragged && c) { update(ctx); finish(ctx); } },
    onVcb(ctx, text) {
      const v = parseVcb(text, 1);
      if (!v) return;
      if (v.kind === 'segments') { sides = v.n; return; }
      if (!c || !dp) return;
      const d = edge ? edge.clone().sub(c) : dp.u.clone();
      if (d.lengthSq() < 1e-12) d.copy(dp.u);
      edge = c.clone().addScaledVector(d.normalize(), Math.abs(v.values[0]));
      finish(ctx);
    },
    preview() {
      if (!c || !edge) return { lines: [], label: 'Laturi', measure: `${sides}` };
      const pts = ngon(c, edge, dp!.n, sides);
      return { lines: [{ pts: [...pts, pts[0]], color: COLORS.ink }], label: 'Rază', measure: formatLength(edge.distanceTo(c)) };
    },
    reset,
  };
}

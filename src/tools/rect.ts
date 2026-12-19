import type { Vector3 } from 'three';
import { rectCorners } from '../geometry/shapes';
import { formatLength, parseVcb } from '../geometry/vcb';
import { COLORS } from '../inference/infer';
import { drawPolyline } from '../model/ops';
import { TOL } from '../model/types';
import { drawingPlane, type DrawingPlane } from './plane';
import type { ToolCtx, ToolModule } from './types';

export function createRect(): ToolModule {
  let dp: DrawingPlane | null = null, o: Vector3 | null = null, a = 0, b = 0;

  const corners = () => rectCorners(o!, dp!.u, dp!.v, a, b);
  function update(ctx: ToolCtx) {
    const r = ctx.infer({ plane: dp!.plane, planeOnly: true });
    if (!r) return;
    const d = r.p.clone().sub(o!);
    a = d.dot(dp!.u);
    b = d.dot(dp!.v);
  }
  function finish(ctx: ToolCtx) {
    if (Math.abs(a) < TOL || Math.abs(b) < TOL) return;
    const pts = corners();
    ctx.commit((m) => drawPolyline(m, pts, true));
    reset();
  }
  function reset() { dp = o = null; a = b = 0; }

  return {
    vcbLabel: 'Dimensiuni',
    onPointerDown(ctx) {
      if (o) { update(ctx); return finish(ctx); }
      const r = ctx.infer();
      if (r) { dp = drawingPlane(r); o = r.p.clone(); }
    },
    onPointerMove(ctx) { if (o) update(ctx); else ctx.infer(); },
    onPointerUp(ctx) { if (ctx.dragged && o) { update(ctx); finish(ctx); } },
    onVcb(ctx, text) {
      const v = parseVcb(text, 2);
      if (!o || v?.kind !== 'values') return;
      a = Math.abs(v.values[0]) * (Math.sign(a) || 1);
      b = Math.abs(v.values[1]) * (Math.sign(b) || 1);
      finish(ctx);
    },
    preview() {
      if (!o) return { lines: [] };
      const c = corners();
      return { lines: [{ pts: [...c, c[0]], color: COLORS.ink }], measure: `${formatLength(a)}; ${formatLength(b)}` };
    },
    reset,
  };
}

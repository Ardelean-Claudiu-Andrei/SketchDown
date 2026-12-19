import { formatLength, parseVcb } from '../geometry/vcb';
import { frame, to2D, type P2 } from '../geometry/plane';
import { Plane, Vector3 } from 'three';
import { faceOutline, offsetFace, offsetPolygon, signedDistance, validOffset } from '../model/offset';
import type { Id } from '../model/types';
import { BLUE } from './shared';
import type { ToolCtx, ToolModule } from './types';

/** Offset: click pe față, mișcă spre interior / exterior, click. Tastează distanța. */
export function createOffset(): ToolModule {
  let face: Id | null = null, P: P2[] = [], to3: ((p: P2) => Vector3) | null = null, plane: Plane | null = null;
  let fr: ReturnType<typeof frame> | null = null, d = 0;

  function finish(ctx: ToolCtx, dist: number) {
    const id = face;
    if (id !== null && validOffset(P, offsetPolygon(P, dist))) ctx.commit((m) => offsetFace(m, id, dist));
    reset();
  }
  function reset() { face = to3 = plane = fr = null; P = []; d = 0; }

  return {
    vcbLabel: 'Distanță',
    onPointerDown(ctx) {
      if (face !== null) return finish(ctx, d);
      const h = ctx.pick();
      const sel = ctx.selection().faces;
      const id = h?.kind === 'face' ? h.id : sel.length === 1 ? sel[0] : null;
      if (id === null) return;
      const o = faceOutline(ctx.model(), id);
      face = id; P = o.P; to3 = o.to3; fr = o.fr;
      plane = new Plane(o.n, -o.h);
    },
    onPointerMove(ctx) {
      if (face === null) { ctx.pick(); return; }
      const r = ctx.infer({ plane: plane!, planeOnly: true });
      if (r) d = signedDistance(to2D(r.p, fr!), P);
    },
    onPointerUp(ctx) { if (ctx.dragged && face !== null) finish(ctx, d); },
    onVcb(ctx, text) {
      const v = parseVcb(text, 1);
      if (face !== null && v?.kind === 'values') finish(ctx, Math.abs(v.values[0]) * (Math.sign(d) || 1));
    },
    preview() {
      if (face === null || !to3) return { lines: [] };
      const Q = offsetPolygon(P, d);
      if (!validOffset(P, Q)) return { lines: [], measure: formatLength(d) };
      const pts = Q.map(to3);
      return { lines: [{ pts: [...pts, pts[0]], color: BLUE }], measure: formatLength(d) };
    },
    reset,
  };
}

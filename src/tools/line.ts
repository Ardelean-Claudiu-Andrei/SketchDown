import { Plane, Vector3 } from 'three';
import { formatLength, parseVcb } from '../geometry/vcb';
import { V } from '../geometry/vec';
import { COLORS, type Inference } from '../inference/infer';
import { drawSegments } from '../model/ops';
import { TOL, type Id } from '../model/types';
import { DIRECTIONAL, drawingPlane } from './plane';
import type { ToolCtx, ToolModule } from './types';

export function createLine(): ToolModule {
  let start: Vector3 | null = null, first: Vector3 | null = null, plane: Plane | null = null, cur: Inference | null = null;

  // muchiile care pleacă din punctul curent → referințe pentru paralel / perpendicular
  const refs = (ctx: ToolCtx): Id[] => {
    const m = ctx.model(), v = Object.values(m.vertices).find((x) => start && V(x.p).distanceTo(start) < TOL);
    return v ? Object.values(m.edges).filter((e) => e.a === v.id || e.b === v.id).map((e) => e.id) : [];
  };
  const pick = (ctx: ToolCtx) => (start ? ctx.infer({ from: start, plane: plane!, refEdges: refs(ctx) }) : ctx.infer());

  function place(ctx: ToolCtx, p: Vector3) {
    if (!start || p.distanceTo(start) < TOL) return;
    const s = start, before = Object.keys(ctx.model().faces).length;
    ctx.commit((m) => drawSegments(m, [[s, p]]));
    // ne oprim când s-a închis o față sau ne-am întors în primul punct
    if (Object.keys(ctx.model().faces).length > before || (first && p.distanceTo(first) < TOL)) return reset();
    start = p.clone();
    plane = new Plane().setFromNormalAndCoplanarPoint(plane!.normal, p);
  }
  function reset() { start = first = plane = cur = null; }

  return {
    vcbLabel: 'Lungime',
    onPointerDown(ctx) {
      const r = pick(ctx);
      if (!r) return;
      if (!start) { start = r.p.clone(); first = start.clone(); plane = drawingPlane(r).plane; return; }
      place(ctx, r.p);
    },
    onPointerMove(ctx) { cur = pick(ctx); },
    onPointerUp(ctx) { if (ctx.dragged && start && cur) place(ctx, cur.p); },
    onVcb(ctx, text) {
      const v = parseVcb(text, 1);
      if (!start || !cur || v?.kind !== 'values') return;
      const d = cur.p.clone().sub(start);
      if (d.lengthSq() > 1e-12) place(ctx, start.clone().addScaledVector(d.normalize(), v.values[0]));
    },
    preview() {
      if (!start || !cur) return { lines: [] };
      return {
        lines: [{ pts: [start, cur.p], color: DIRECTIONAL.has(cur.kind) ? cur.color : COLORS.ink }],
        measure: formatLength(start.distanceTo(cur.p)),
      };
    },
    reset,
  };
}

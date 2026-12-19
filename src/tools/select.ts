import { pos } from '../model/edges';
import { combine, connected, expandEdge, expandFace } from '../model/selection';
import { faceVertexIds, type Selection } from '../model/topology';
import type { ScreenRect } from '../store/app';
import { inRect, segmentTouchesRect } from './shared';
import type { Pt, ToolCtx, ToolModule } from './types';

/** Selecție: click, dublu click (+vecini), triplu click (tot ce e conectat), fereastră / crossing. */
export function createSelect(): ToolModule {
  let start: Pt | null = null, rect: ScreenRect | null = null;

  function windowSelect(ctx: ToolCtx, r: ScreenRect): Selection {
    const m = ctx.model(), scr = (id: number) => ctx.toScreen(pos(m, id));
    const edges = Object.values(m.edges).filter((e) => {
      const a = scr(e.a), b = scr(e.b);
      return r.crossing ? segmentTouchesRect(a, b, r) : inRect(a, r) && inRect(b, r);
    }).map((e) => e.id);
    const eset = new Set(edges.map((id) => `${m.edges[id].a}_${m.edges[id].b}`));
    const faces = Object.values(m.faces).filter((f) => {
      const vs = faceVertexIds(f);
      return r.crossing ? vs.some((v) => inRect(scr(v), r)) || f.outer.some((a, i) => eset.has(`${a}_${f.outer[(i + 1) % f.outer.length]}`)) : vs.every((v) => inRect(scr(v), r));
    }).map((f) => f.id);
    return { edges, faces };
  }

  return {
    vcbLabel: '',
    onPointerDown(ctx, e) {
      start = ctx.mouse;
      const h = ctx.pick(), m = ctx.model();
      let s: Selection = { edges: [], faces: [] };
      if (h?.kind === 'face') s = ctx.clicks >= 2 ? expandFace(m, h.id) : { edges: [], faces: [h.id] };
      if (h?.kind === 'edge') s = ctx.clicks >= 2 ? expandEdge(m, h.id) : { edges: [h.id], faces: [] };
      if (h && h.kind !== 'guide' && ctx.clicks === 3) s = connected(m, s);
      ctx.setSelection(combine(ctx.selection(), s, e));
    },
    onPointerMove(ctx) {
      if (!start || !ctx.dragged) return;
      rect = { x0: start.x, y0: start.y, x1: ctx.mouse.x, y1: ctx.mouse.y, crossing: ctx.mouse.x < start.x };
    },
    onPointerUp(ctx, e) {
      if (rect) ctx.setSelection(combine(ctx.selection(), windowSelect(ctx, rect), e));
      start = rect = null;
    },
    preview: () => ({ lines: [], rect: rect ?? undefined }),
    reset() { start = rect = null; },
  };
}

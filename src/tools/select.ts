import { boxCorners, hiddenTags, instanceBox } from '../model/doc';
import { pos } from '../model/edges';
import { combine, connected, expandEdge, expandFace } from '../model/selection';
import { faceVertexIds, sel, type Selection } from '../model/topology';
import type { ScreenRect } from '../store/app';
import { useModel } from '../store/model';
import { inRect, segmentTouchesRect } from './shared';
import type { Pt, ToolCtx, ToolModule } from './types';

/** Selecție: click, dublu click (+vecini / intră în grup), triplu click (tot ce e conectat), fereastră / crossing.
 *  Click în gol cât editezi un grup = ieși din el. */
export function createSelect(): ToolModule {
  let start: Pt | null = null, rect: ScreenRect | null = null, hitAtDown = false;

  function windowSelect(ctx: ToolCtx, r: ScreenRect): Selection {
    const m = ctx.model(), scr = (id: number) => ctx.toScreen(pos(m, id)), doc = useModel.getState().doc, hidden = hiddenTags(doc);
    const edges = Object.values(m.edges).filter((e) => {
      const a = scr(e.a), b = scr(e.b);
      return r.crossing ? segmentTouchesRect(a, b, r) : inRect(a, r) && inRect(b, r);
    }).map((e) => e.id);
    const eset = new Set(edges.map((id) => `${m.edges[id].a}_${m.edges[id].b}`));
    const faces = Object.values(m.faces).filter((f) => {
      const vs = faceVertexIds(f);
      return r.crossing ? vs.some((v) => inRect(scr(v), r)) || f.outer.some((a, i) => eset.has(`${a}_${f.outer[(i + 1) % f.outer.length]}`)) : vs.every((v) => inRect(scr(v), r));
    }).map((f) => f.id);
    const instances = Object.values(m.instances).filter((i) => {
      const cs = boxCorners(instanceBox(doc, i, hidden)).map((c) => ctx.toScreen(c));
      if (!cs.length) return false;
      if (!r.crossing) return cs.every((c) => inRect(c, r));
      const xs = cs.map((c) => c.x), ys = cs.map((c) => c.y); // crossing: dreptunghiurile de pe ecran se intersectează
      return Math.min(...xs) <= Math.max(r.x0, r.x1) && Math.max(...xs) >= Math.min(r.x0, r.x1) && Math.min(...ys) <= Math.max(r.y0, r.y1) && Math.max(...ys) >= Math.min(r.y0, r.y1);
    }).map((i) => i.id);
    return { edges, faces, instances };
  }

  return {
    vcbLabel: '',
    onPointerDown(ctx, e) {
      start = ctx.mouse;
      const h = ctx.pick(), m = ctx.model();
      hitAtDown = !!h && h.kind !== 'guide';
      if (h?.kind === 'instance' && ctx.clicks >= 2) {
        const { path, setPath } = useModel.getState();
        return setPath([...path, h.id]);
      }
      let s = sel({});
      if (h?.kind === 'instance') s = sel({ instances: [h.id] });
      if (h?.kind === 'face') s = ctx.clicks >= 2 ? expandFace(m, h.id) : sel({ faces: [h.id] });
      if (h?.kind === 'edge') s = ctx.clicks >= 2 ? expandEdge(m, h.id) : sel({ edges: [h.id] });
      if (h && h.kind !== 'guide' && h.kind !== 'instance' && ctx.clicks === 3) s = connected(m, s);
      ctx.setSelection(combine(ctx.selection(), s, e));
    },
    onPointerMove(ctx) {
      if (!start || !ctx.dragged) return;
      rect = { x0: start.x, y0: start.y, x1: ctx.mouse.x, y1: ctx.mouse.y, crossing: ctx.mouse.x < start.x };
    },
    onPointerUp(ctx, e) {
      if (rect) ctx.setSelection(combine(ctx.selection(), windowSelect(ctx, rect), e));
      else if (!hitAtDown && !e.shiftKey && !e.ctrlKey && !e.altKey) {
        const { path, setPath } = useModel.getState();
        if (path.length) setPath(path.slice(0, -1));
      }
      start = rect = null;
    },
    preview: () => ({ lines: [], rect: rect ?? undefined }),
    reset() { start = rect = null; },
  };
}

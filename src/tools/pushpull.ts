import type { Vector3 } from 'three';
import { formatLength, parseVcb } from '../geometry/vcb';
import { closestOnLineToRay } from '../geometry/vec';
import { pos } from '../model/edges';
import { pushPull } from '../model/pushpull';
import { loopPairs, loops } from '../model/topology';
import { TOL, type Id } from '../model/types';
import { BLUE } from './shared';
import type { ToolCtx, ToolModule, ToolView } from './types';

/** Push/Pull: click pe față, mișcă, click (sau trage). Dublu click repetă ultima distanță. */
export function createPushPull(): ToolModule {
  let face: Id | null = null, start: Vector3 | null = null, n: Vector3 | null = null, d = 0, lastD = 0;
  let hover: ToolView = { lines: [] };

  function finish(ctx: ToolCtx, dist: number, id = face) {
    if (id !== null && Math.abs(dist) > TOL) { ctx.commit((m) => pushPull(m, id, dist)); lastD = dist; }
    reset(ctx);
  }
  function reset(ctx?: ToolCtx) { face = start = n = null; d = 0; ctx?.preview(null); }

  return {
    vcbLabel: 'Distanță',
    onPointerDown(ctx) {
      if (face !== null) {
        if (ctx.clicks === 2 && Math.abs(d) < TOL && lastD) return finish(ctx, lastD);
        return finish(ctx, d);
      }
      const h = ctx.pick();
      if (h?.kind !== 'face' || !h.normal) return;
      face = h.id; start = h.point.clone(); n = h.normal.clone(); d = 0;
    },
    onPointerMove(ctx) {
      if (face === null) {
        const h = ctx.pick(), m = ctx.model(), f = h?.kind === 'face' ? m.faces[h.id] : null;
        hover = { lines: f ? loops(f).flatMap(loopPairs).map(([a, b]) => ({ pts: [pos(m, a), pos(m, b)], color: BLUE })) : [] };
        return;
      }
      const r = ctx.infer();
      d = r && (r.kind === 'endpoint' || r.kind === 'midpoint' || r.kind === 'onEdge')
        ? r.p.clone().sub(start!).dot(n!) // aliniere la înălțimea altui punct
        : closestOnLineToRay(start!, n!, ctx.ray);
      const id = face, dist = d;
      ctx.preview((m) => pushPull(m, id, dist));
    },
    onPointerUp(ctx) { if (ctx.dragged && face !== null) finish(ctx, d); },
    onVcb(ctx, text) {
      const v = parseVcb(text, 1);
      if (v?.kind !== 'values') return;
      if (face !== null) finish(ctx, v.values[0] * (Math.sign(d) || 1));
    },
    preview: () => (face === null ? hover : { lines: [], measure: formatLength(d) }),
    reset: () => reset(),
  };
}

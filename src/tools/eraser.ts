import { deleteSelection, sel } from '../model/topology';
import type { Id } from '../model/types';
import { edgeLines } from './shared';
import type { ToolCtx, ToolModule } from './types';

/** Radieră: click sau tragere peste muchii / ghidaje; ștergerea se face la eliberare. */
export function createEraser(): ToolModule {
  let down = false, edges = new Set<Id>(), guides = new Set<Id>(), insts = new Set<Id>(), hover: Id | null = null;
  let lastCtx: ToolCtx | null = null;

  const mark = (ctx: ToolCtx) => {
    const h = ctx.pick();
    hover = h?.kind === 'edge' ? h.id : null;
    if (!down || !h) return;
    if (h.kind === 'edge') edges.add(h.id);
    if (h.kind === 'guide') guides.add(h.id);
    if (h.kind === 'instance') insts.add(h.id);
  };
  function reset() { down = false; edges = new Set(); guides = new Set(); insts = new Set(); hover = null; }

  return {
    vcbLabel: '',
    onPointerDown(ctx) { down = true; lastCtx = ctx; mark(ctx); },
    onPointerMove(ctx) { lastCtx = ctx; mark(ctx); },
    onPointerUp(ctx) {
      const s = sel({ edges: [...edges], instances: [...insts] }), g = [...guides];
      if (s.edges.length || s.instances.length || g.length) ctx.commit((m) => { g.forEach((id) => delete m.guides[id]); deleteSelection(m, s); });
      reset();
    },
    preview() {
      if (!lastCtx) return { lines: [] };
      const m = lastCtx.model();
      return { lines: edgeLines(m, hover !== null ? [...edges, hover] : edges) };
    },
    reset,
  };
}

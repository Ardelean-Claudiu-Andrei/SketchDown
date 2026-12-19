import { Box3, Matrix4, Vector3 } from 'three';
import { parseNumber } from '../geometry/vcb';
import { closestOnLineToRay } from '../geometry/vec';
import { pos } from '../model/edges';
import { isEmpty } from '../model/selection';
import { hiddenTags, instanceBox } from '../model/doc';
import { selectionVertices, transformSelection, type Selection } from '../model/topology';
import { useModel } from '../store/model';
import { BLUE, translation } from './shared';
import type { Model } from '../model/types';
import type { ToolCtx, ToolModule } from './types';

interface Grip { p: Vector3; anchor: Vector3; center: Vector3; axes: [boolean, boolean, boolean] }

/** Mânerele cutiei de încadrare: colț = uniform, mijloc de muchie = 2 axe, centru de față = 1 axă. */
function grips(box: Box3): Grip[] {
  const size = box.getSize(new Vector3()), center = box.getCenter(new Vector3()), out: Grip[] = [];
  const at = (t: number[]) => new Vector3(...t.map((k, i) => box.min.getComponent(i) + size.getComponent(i) * k));
  for (const i of [0, 0.5, 1]) for (const j of [0, 0.5, 1]) for (const k of [0, 0.5, 1]) {
    const t = [i, j, k];
    const axes = t.map((x, a) => x !== 0.5 && size.getComponent(a) > 1e-9) as [boolean, boolean, boolean];
    if (!axes.some(Boolean)) continue;
    const p = at(t);
    if (out.some((g) => g.p.distanceTo(p) < 1e-9)) continue; // selecție plată → mânere suprapuse
    out.push({ p, anchor: at(t.map((x) => 1 - x)), center, axes });
  }
  return out;
}

const scaleMatrix = (g: Grip, f: number, fromCenter: boolean) => {
  const o = fromCenter ? g.center : g.anchor;
  const s = g.axes.map((on) => (on ? f : 1));
  return translation(o).multiply(new Matrix4().makeScale(s[0], s[1], s[2])).multiply(translation(o.clone().negate()));
};

/** Scalare cu mânere. Ctrl/Alt = față de centru. Tastează factorul (ex. 2, 0,5, -1 = oglindire). */
export function createScale(): ToolModule {
  let sel: Selection | null = null, gs: Grip[] = [], active: Grip | null = null, hover: Grip | null = null;
  let f = 1, fromCenter = false;

  function refresh(ctx: ToolCtx) {
    sel = ctx.selection();
    if (isEmpty(sel)) { gs = []; return; }
    const m = ctx.model(), box = new Box3();
    selectionVertices(m, sel).forEach((id) => box.expandByPoint(pos(m, id)));
    const doc = useModel.getState().doc, hidden = hiddenTags(doc);
    sel.instances.forEach((id) => m.instances[id] && box.union(instanceBox(doc, m.instances[id], hidden)));
    if (box.isEmpty()) { gs = []; return; }
    gs = grips(box);
  }
  const apply = (s: Selection, g: Grip, k: number, c: boolean) => (m: Model) => { transformSelection(m, s, scaleMatrix(g, k, c)); };
  function finish(ctx: ToolCtx, k: number) {
    if (active && sel && Math.abs(k) > 1e-9) ctx.commit(apply(sel, active, k, fromCenter));
    active = null; f = 1;
    ctx.preview(null);
    refresh(ctx);
  }

  return {
    vcbLabel: 'Scală',
    onPointerDown(ctx, e) {
      if (active) return finish(ctx, f);
      refresh(ctx);
      const g = gs.find((x) => { const s = ctx.toScreen(x.p); return Math.hypot(s.x - ctx.mouse.x, s.y - ctx.mouse.y) < 10; });
      if (!g) return;
      active = g; f = 1; fromCenter = e.ctrlKey || e.altKey;
    },
    onPointerMove(ctx) {
      if (!active) {
        refresh(ctx);
        hover = gs.find((x) => { const s = ctx.toScreen(x.p); return Math.hypot(s.x - ctx.mouse.x, s.y - ctx.mouse.y) < 10; }) ?? null;
        return;
      }
      const o = fromCenter ? active.center : active.anchor, dir = active.p.clone().sub(o), L = dir.length();
      if (L < 1e-9) return;
      f = closestOnLineToRay(o, dir.clone().divideScalar(L), ctx.ray) / L;
      ctx.preview(apply(sel!, active, f, fromCenter));
    },
    onPointerUp(ctx) { if (ctx.dragged && active) finish(ctx, f); },
    onVcb(ctx, text) { const k = parseNumber(text); if (k !== null && active) finish(ctx, k); },
    preview() {
      const points = gs.map((g) => ({ p: g.p, color: g === hover || g === active ? 0xd23b3b : 0x1f9d55 }));
      return { lines: active ? [{ pts: [fromCenter ? active.center : active.anchor, active.p], color: BLUE }] : [], points, measure: active ? `${+f.toFixed(3)}` : '' };
    },
    reset() { active = hover = null; gs = []; f = 1; },
  };
}

import { Matrix4, Vector3 } from 'three';
import { frame } from '../geometry/plane';
import { formatLength, parseVcb } from '../geometry/vcb';
import { closestOnLineToRay, T } from '../geometry/vec';
import { resolve } from '../model/doc';
import { useModel } from '../store/model';
import type { ToolCtx, ToolModule } from './types';

const ORANGE = 0xd9622b;

/** Plan de secțiune: click pe o față (sau pe sol), mișcă pentru a deplasa planul, click. Tastează distanța.
 *  Partea din fața feței e cea tăiată; noul plan devine activ. */
export function createSection(): ToolModule {
  let p0: Vector3 | null = null, n: Vector3 | null = null, d = 0, hover: { p: Vector3; n: Vector3 } | null = null;

  const where = (ctx: ToolCtx) => {
    const h = ctx.pick(), r = h?.kind === 'face' || h?.kind === 'instance' ? h : null;
    const local = r ? { p: r.point.clone(), n: r.normal!.clone() } : (() => {
      const g = ctx.infer();
      return g ? { p: g.p.clone(), n: new Vector3(0, 0, 1) } : null;
    })();
    if (!local) return null;
    const { doc, path } = useModel.getState(), W = resolve(doc, path).matrix; // secțiunile sunt în coordonatele lumii
    return { p: local.p.applyMatrix4(W), n: local.n.transformDirection(W) };
  };
  function finish(dist: number) {
    const p = p0!.clone().addScaledVector(n!, dist), keep = n!.clone().negate();
    useModel.getState().commitDoc((doc) => {
      const id = doc.nextId++;
      doc.sections.push({ id, p: T(p), n: T(keep) });
      doc.activeSection = id;
    });
    reset();
  }
  function reset() { p0 = n = null; d = 0; }

  return {
    vcbLabel: 'Distanță',
    onPointerDown(ctx) {
      if (p0) return finish(d);
      const w = where(ctx);
      if (w) { p0 = w.p; n = w.n; d = 0; }
    },
    onPointerMove(ctx) {
      if (!p0) { hover = where(ctx); return; }
      const { doc, path } = useModel.getState(), W = resolve(doc, path).matrix;
      d = closestOnLineToRay(p0, n!, ctx.ray.clone().applyMatrix4(W));
    },
    onPointerUp(ctx) { if (ctx.dragged && p0) finish(d); },
    onVcb(_ctx, text) {
      const v = parseVcb(text, 1);
      if (p0 && v?.kind === 'values') finish(v.values[0] * (Math.sign(d) || 1));
    },
    preview() {
      const at = p0 ? { p: p0.clone().addScaledVector(n!, d), n: n! } : hover;
      if (!at) return { lines: [] };
      // previzualizarea e desenată în coordonatele contextului activ
      const { doc, path } = useModel.getState(), inv = new Matrix4().copy(resolve(doc, path).matrix).invert();
      const { u, v } = frame(at.n), s = 1.5;
      const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => at.p.clone().addScaledVector(u, a * s).addScaledVector(v, b * s).applyMatrix4(inv));
      return { lines: [{ pts, color: ORANGE }], measure: p0 ? formatLength(d) : '' };
    },
    reset() { reset(); hover = null; },
  };
}

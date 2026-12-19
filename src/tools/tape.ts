import { Matrix4, Vector3 } from 'three';
import { formatLength, parseVcb } from '../geometry/vcb';
import { T, V } from '../geometry/vec';
import { pos } from '../model/edges';
import { transformVertices } from '../model/topology';
import { TOL } from '../model/types';
import { BLUE } from './shared';
import type { ToolCtx, ToolModule } from './types';

const LONG = 200;

/** Ruletă: măsoară; din muchie → ghidaj paralel, din punct → punct ghid. Ctrl/Alt = doar măsurare.
 *  După o măsurătoare, tastarea unei lungimi redimensionează tot modelul. */
export function createTape(): ToolModule {
  let a: Vector3 | null = null, edgeDir: Vector3 | null = null, cur: Vector3 | null = null, noGuide = false;
  let measured = 0, lastMeasure = 0;

  const offset = () => { const v = cur!.clone().sub(a!); return v.addScaledVector(edgeDir!, -v.dot(edgeDir!)); };
  function finish(ctx: ToolCtx) {
    if (!a || !cur) return;
    const g = edgeDir ? { kind: 'line' as const, p: T(a.clone().add(offset())), d: T(edgeDir) } : { kind: 'point' as const, p: T(cur) };
    if (!noGuide && measured > TOL) ctx.commit((m) => { const id = m.nextId++; m.guides[id] = { id, ...g }; });
    lastMeasure = measured;
    reset();
  }
  function reset() { a = edgeDir = cur = null; noGuide = false; measured = 0; }

  return {
    vcbLabel: 'Lungime',
    onPointerDown(ctx, e) {
      if (a) return finish(ctx);
      const r = ctx.infer();
      if (!r) return;
      a = r.p.clone();
      noGuide = e.ctrlKey || e.altKey;
      const edge = r.kind === 'onEdge' && r.edgeId !== undefined ? ctx.model().edges[r.edgeId] : undefined;
      edgeDir = edge ? pos(ctx.model(), edge.b).sub(pos(ctx.model(), edge.a)).normalize() : null;
    },
    onPointerMove(ctx) {
      const r = a && !edgeDir ? ctx.infer({ from: a }) : ctx.infer();
      if (!a || !r) return;
      cur = r.p.clone();
      measured = edgeDir ? offset().length() : cur.distanceTo(a);
    },
    onVcb(ctx, text) {
      const v = parseVcb(text, 1);
      if (v?.kind !== 'values') return;
      if (a && cur && edgeDir) { // ghidaj paralel la distanță exactă
        const o = offset();
        if (o.lengthSq() < 1e-12) return;
        cur = a.clone().add(o.normalize().multiplyScalar(Math.abs(v.values[0])));
        measured = Math.abs(v.values[0]);
        return finish(ctx);
      }
      const ref = a ? measured : lastMeasure;
      if (ref < TOL || !window.confirm(`Redimensionezi tot modelul? ${formatLength(ref)} → ${formatLength(v.values[0])}`)) return;
      const k = Math.abs(v.values[0]) / ref, mat = new Matrix4().makeScale(k, k, k);
      ctx.commit((m) => {
        transformVertices(m, new Set(Object.keys(m.vertices).map(Number)), mat);
        for (const g of Object.values(m.guides)) g.p = T(V(g.p).multiplyScalar(k));
      });
      reset();
      lastMeasure = 0;
    },
    preview() {
      if (!a || !cur) return { lines: [] };
      if (!edgeDir) return { lines: [{ pts: [a, cur], color: BLUE }], measure: formatLength(measured) };
      const p = a.clone().add(offset());
      return {
        lines: [
          { pts: [a, p], color: BLUE },
          { pts: [p.clone().addScaledVector(edgeDir, -LONG), p.clone().addScaledVector(edgeDir, LONG)], color: 0x7a756b, dashed: true },
        ],
        measure: formatLength(measured),
      };
    },
    reset,
  };
}

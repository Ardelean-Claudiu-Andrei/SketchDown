import type { Plane, Vector3 } from 'three';
import { parseAngle } from '../geometry/vcb';
import { T } from '../geometry/vec';
import { COLORS } from '../inference/infer';
import { TOL } from '../model/types';
import { useApp } from '../store/app';
import { BLUE, degrees, protractorLines, protractorPlane, signedAngle, snapAngle } from './shared';
import type { ToolCtx, ToolModule } from './types';

/** Raportor: centru, linie de bază, unghi → ghidaj prin centru. Tastează unghiul. */
export function createProtractor(): ToolModule {
  let c: Vector3 | null = null, n: Vector3 | null = null, plane: Plane | null = null, s: Vector3 | null = null;
  let cur: Vector3 | null = null, angle = 0;

  function finish(ctx: ToolCtx, a: number) {
    const d = s!.clone().applyAxisAngle(n!, a).normalize(), p = c!.clone();
    ctx.commit((m) => { const id = m.nextId++; m.guides[id] = { id, kind: 'line', p: T(p), d: T(d) }; });
    reset();
  }
  function reset() { c = n = plane = s = cur = null; angle = 0; }

  return {
    vcbLabel: 'Unghi',
    onPointerDown(ctx) {
      if (!c) {
        const r = ctx.infer();
        if (!r) return;
        ({ n, plane } = protractorPlane(useApp.getState().lock, r.normal, r.p));
        c = r.p.clone();
        return;
      }
      if (!s) {
        const v = cur?.clone().sub(c);
        if (v && v.length() > TOL) s = v.normalize();
        return;
      }
      finish(ctx, angle);
    },
    onPointerMove(ctx) {
      if (!c) { ctx.infer(); return; }
      const r = ctx.infer({ plane: plane!, planeOnly: true, from: c, noLock: true });
      if (!r) return;
      cur = r.p.clone();
      if (s) angle = snapAngle(signedAngle(s, cur.clone().sub(c), n!));
    },
    onVcb(ctx, text) { const a = parseAngle(text); if (a !== null && s) finish(ctx, a); },
    preview() {
      if (!c) return { lines: [] };
      const r = Math.max(cur?.distanceTo(c) ?? 0, 0.5);
      const lines = [{ pts: protractorLines(c, n!, r), color: BLUE }];
      if (s) lines.push({ pts: [c, c.clone().addScaledVector(s, r)], color: COLORS.ink });
      if (cur) lines.push({ pts: [c, cur], color: COLORS.ink });
      return { lines, measure: degrees(angle) };
    },
    reset,
  };
}

import type { Plane, Vector3 } from 'three';
import { parseAngle, parseArray } from '../geometry/vcb';
import { COLORS } from '../inference/infer';
import type { Selection } from '../model/topology';
import { TOL } from '../model/types';
import { useApp } from '../store/app';
import { applyTransform, BLUE, degrees, protractorLines, protractorPlane, rotationAbout, signedAngle, snapAngle, targetSelection } from './shared';
import type { ToolCtx, ToolModule } from './types';

/** Rotire: centru (raportor pe fața de sub cursor / săgeată), direcție de start, unghi. Ctrl/Alt = copie. */
export function createRotate(): ToolModule {
  let sel: Selection | null = null, c: Vector3 | null = null, n: Vector3 | null = null, plane: Plane | null = null;
  let s: Vector3 | null = null, cur: Vector3 | null = null, angle = 0, copy = false;
  let last: { sel: Selection; c: Vector3; n: Vector3; a: number } | null = null;

  function finish(ctx: ToolCtx, a: number) {
    const ss = sel!, cc = c!, nn = n!, cp = copy;
    ctx.commit((m) => applyTransform(m, ss, () => rotationAbout(cc, nn, a), cp));
    last = cp ? { sel: ss, c: cc, n: nn, a } : null;
    reset(ctx);
  }
  function reset(ctx?: ToolCtx) { sel = c = n = plane = s = cur = null; angle = 0; copy = false; ctx?.preview(null); }

  return {
    vcbLabel: 'Unghi',
    onPointerDown(ctx, e) {
      if (!c) {
        sel = targetSelection(ctx);
        const r = sel && ctx.infer();
        if (!r) return reset();
        ({ n, plane } = protractorPlane(useApp.getState().lock, r.normal, r.p));
        c = r.p.clone();
        copy = e.ctrlKey || e.altKey;
        return;
      }
      if (!s) {
        const r = ctx.infer({ plane: plane!, planeOnly: true, from: c, noLock: true });
        const v = r?.p.clone().sub(c);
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
      if (!s) return;
      angle = snapAngle(signedAngle(s, cur.clone().sub(c), n!));
      const ss = sel!, cc = c, nn = n!, a = angle, cp = copy;
      ctx.preview((m) => applyTransform(m, ss, () => rotationAbout(cc, nn, a), cp));
    },
    onKeyDown(_ctx, e) {
      if (!c || (e.key !== 'Control' && e.key !== 'Alt')) return false;
      copy = !copy;
      return true;
    },
    onVcb(ctx, text) {
      const arr = parseArray(text);
      if (!c && last && arr) {
        const { sel: ss, c: cc, n: nn, a } = last, step = arr.mode === 'mul' ? a : a / arr.n;
        ctx.undo();
        ctx.commit((m) => applyTransform(m, ss, (i) => rotationAbout(cc, nn, step * i), true, arr.n));
        return;
      }
      const a = parseAngle(text);
      if (a !== null && s) finish(ctx, a);
    },
    preview() {
      if (!c) return { lines: [] };
      const r = Math.max(cur?.distanceTo(c) ?? 0, 0.5);
      const lines = [{ pts: protractorLines(c, n!, r), color: BLUE }];
      if (s) lines.push({ pts: [c, c.clone().addScaledVector(s, r)], color: COLORS.ink });
      if (cur) lines.push({ pts: [c, cur], color: COLORS.ink });
      return { lines, measure: degrees(angle) };
    },
    reset: () => reset(),
  };
}

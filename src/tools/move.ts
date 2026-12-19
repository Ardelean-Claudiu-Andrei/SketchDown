import type { Vector3 } from 'three';
import { formatLength, parseArray, parseVcb } from '../geometry/vcb';
import { COLORS } from '../inference/infer';
import type { Selection } from '../model/topology';
import { DIRECTIONAL } from './plane';
import { applyTransform, targetSelection, translation } from './shared';
import type { ToolCtx, ToolModule } from './types';

/** Mutare: punct de bază, destinație. Ctrl/Alt = copie; după copie: „5x” / „/5” = matrice. */
export function createMove(): ToolModule {
  let sel: Selection | null = null, base: Vector3 | null = null, cur: Vector3 | null = null, color = COLORS.ink, copy = false;
  let last: { sel: Selection; d: Vector3 } | null = null;

  const delta = () => cur!.clone().sub(base!);
  function finish(ctx: ToolCtx, d: Vector3) {
    const s = sel!, c = copy;
    ctx.commit((m) => applyTransform(m, s, () => translation(d), c));
    last = c ? { sel: s, d } : null;
    reset(ctx);
  }
  function reset(ctx?: ToolCtx) { sel = base = cur = null; copy = false; ctx?.preview(null); }

  return {
    vcbLabel: 'Distanță',
    onPointerDown(ctx, e) {
      if (base && cur) return finish(ctx, delta());
      sel = targetSelection(ctx);
      const r = sel && ctx.infer();
      if (!r) return reset();
      base = r.p.clone();
      copy = e.ctrlKey || e.altKey;
    },
    onPointerMove(ctx) {
      if (!base) { ctx.infer(); return; }
      const r = ctx.infer({ from: base });
      if (!r) return;
      cur = r.p.clone();
      color = DIRECTIONAL.has(r.kind) ? r.color : COLORS.ink;
      const s = sel!, d = delta(), c = copy;
      ctx.preview((m) => applyTransform(m, s, () => translation(d), c));
    },
    onPointerUp(ctx) { if (ctx.dragged && base && cur) finish(ctx, delta()); },
    onKeyDown(_ctx, e) {
      if (!base || (e.key !== 'Control' && e.key !== 'Alt')) return false;
      copy = !copy;
      return true;
    },
    onVcb(ctx, text) {
      const arr = parseArray(text);
      if (!base && last && arr) {
        const { sel: s, d } = last, step = arr.mode === 'mul' ? d : d.clone().divideScalar(arr.n);
        ctx.undo();
        ctx.commit((m) => applyTransform(m, s, (i) => translation(step.clone().multiplyScalar(i)), true, arr.n));
        return;
      }
      const v = parseVcb(text, 1);
      if (!base || !cur || v?.kind !== 'values') return;
      const d = delta();
      if (d.lengthSq() > 1e-12) finish(ctx, d.normalize().multiplyScalar(v.values[0]));
    },
    preview() {
      if (!base || !cur) return { lines: [] };
      return { lines: [{ pts: [base, cur], color }], measure: formatLength(cur.distanceTo(base)), label: copy ? 'Distanță (copie)' : 'Distanță' };
    },
    reset: () => reset(),
  };
}

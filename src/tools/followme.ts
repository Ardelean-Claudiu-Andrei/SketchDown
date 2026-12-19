import { followMe, orderPath } from '../model/followme';
import { expandFace } from '../model/selection';
import { EMPTY_SEL } from '../model/topology';
import type { Id, Model } from '../model/types';
import { edgeLines } from './shared';
import type { ToolCtx, ToolModule } from './types';

/** Follow Me: selectează întâi drumul (muchii sau o față), apoi click pe fața profil. */
export function createFollowMe(): ToolModule {
  let ctxRef: ToolCtx | null = null;

  const pathOf = (m: Model, profile: Id | null, sel = ctxRef?.selection() ?? EMPTY_SEL): Id[] => {
    if (sel.edges.length) {
      const face = sel.faces.find((f) => f !== profile);
      // dublu click pe o față selectează și muchiile ei → folosim doar conturul exterior
      return face !== undefined && !sel.edges.some((e) => !expandFace(m, face).edges.includes(e)) ? expandFace(m, face).edges : sel.edges;
    }
    const face = sel.faces.find((f) => f !== profile);
    return face !== undefined ? expandFace(m, face).edges : [];
  };

  return {
    vcbLabel: '',
    onPointerDown(ctx) {
      const h = ctx.pick();
      if (h?.kind !== 'face') return;
      const m = ctx.model(), path = pathOf(m, h.id, ctx.selection());
      if (!orderPath(m, path)) return;
      ctx.commit((mm) => followMe(mm, h.id, path));
      ctx.setSelection(EMPTY_SEL);
    },
    onPointerMove(ctx) { ctxRef = ctx; ctx.pick(); },
    preview() {
      if (!ctxRef) return { lines: [] };
      const m = ctxRef.model();
      return { lines: edgeLines(m, pathOf(m, null)) };
    },
    reset() {},
  };
}

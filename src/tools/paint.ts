import { FRONT } from '../model/mesh';
import { useApp } from '../store/app';
import type { ToolModule } from './types';

/** Găleata de vopsea: click pe față (sau pe selecție) aplică culoarea; Alt+click o preia (pipetă). */
export function createPaint(): ToolModule {
  return {
    vcbLabel: '',
    onPointerDown(ctx, e) {
      const h = ctx.pick();
      if (h?.kind !== 'face' && h?.kind !== 'instance') return;
      const app = useApp.getState(), m = ctx.model();
      if (h.kind === 'instance') { // instanța primește culoarea (fețele ei fără culoare o moștenesc)
        if (e.altKey) return app.setPaintColor(m.instances[h.id].color ?? FRONT);
        const si = ctx.selection().instances, ids = si.includes(h.id) ? si : [h.id];
        return ctx.commit((mm) => ids.forEach((id) => { if (mm.instances[id]) mm.instances[id].color = app.paintColor; }));
      }
      if (e.altKey) return app.setPaintColor(m.faces[h.id].color ?? FRONT);
      const sel = ctx.selection().faces, targets = sel.includes(h.id) ? sel : [h.id];
      ctx.commit((mm) => targets.forEach((id) => { if (mm.faces[id]) mm.faces[id].color = app.paintColor; }));
    },
    onPointerMove(ctx) { ctx.pick(); },
    preview: () => ({ lines: [] }),
    reset() {},
  };
}

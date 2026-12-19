import { useApp } from '../store/app';
import { useModel } from '../store/model';
import type { ToolModule } from './types';

/** Găleata de vopsea: click pe față / instanță (sau pe selecție) aplică materialul; Alt+click îl preia (pipetă).
 *  Fețele fără material ale unei instanțe moștenesc materialul instanței. */
export function createPaint(): ToolModule {
  return {
    vcbLabel: '',
    onPointerDown(ctx, e) {
      const h = ctx.pick();
      if (h?.kind !== 'face' && h?.kind !== 'instance') return;
      const app = useApp.getState(), m = ctx.model();
      const target = h.kind === 'face' ? m.faces[h.id] : m.instances[h.id];
      if (e.altKey) return app.setPaintMaterial(target.material ?? null);
      const id = app.paintMaterial !== null && useModel.getState().doc.materials[app.paintMaterial] ? app.paintMaterial : undefined;
      const s = ctx.selection(), list = h.kind === 'face' ? s.faces : s.instances, ids = list.includes(h.id) ? list : [h.id];
      ctx.commit((mm) => ids.forEach((i) => {
        const t = h.kind === 'face' ? mm.faces[i] : mm.instances[i];
        if (!t) return;
        if (id === undefined) delete t.material;
        else t.material = id;
      }));
    },
    onPointerMove(ctx) { ctx.pick(); },
    preview: () => ({ lines: [] }),
    reset() {},
  };
}

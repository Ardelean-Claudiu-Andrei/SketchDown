// Comenzi de organizare apelate din bară și din tastatură.
import { explode, makeGroup } from '../model/doc';
import { combine, isEmpty } from '../model/selection';
import { EMPTY_SEL, sel, type Selection } from '../model/topology';
import type { Doc, Model } from '../model/types';
import { useApp } from '../store/app';
import { useModel } from '../store/model';

export const containers = (d: Doc): Model[] => [d.root, ...Object.values(d.defs).map((x) => x.ents)];

export function groupSelection(kind: 'group' | 'component') {
  const s = useApp.getState().selection;
  if (isEmpty(s)) return;
  const n = Object.values(useModel.getState().doc.defs).filter((d) => d.kind === 'component').length + 1;
  const name = kind === 'group' ? 'Grup' : window.prompt('Numele componentei', `Componentă ${n}`);
  if (!name) return;
  let id: number | null = null;
  useModel.getState().commitDoc((d, m) => { id = makeGroup(d, m, s, kind, name); });
  useApp.getState().setSelection(id === null ? EMPTY_SEL : sel({ instances: [id] }));
}

export function explodeSelection() {
  const ids = useApp.getState().selection.instances;
  if (!ids.length) return;
  let out: Selection = EMPTY_SEL;
  useModel.getState().commitDoc((d, m) => {
    for (const id of ids) {
      const r = explode(d, m, id);
      if (r) out = combine(out, r, { ctrlKey: true, shiftKey: false, altKey: false });
    }
  });
  useApp.getState().setSelection(out);
}

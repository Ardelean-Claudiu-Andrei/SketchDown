import { hiddenTags } from '../model/doc';
import type { Scene } from '../model/types';
import { useApp } from '../store/app';
import { useModel } from '../store/model';

/** Scene: salvează și restaurează camera + vizibilitatea tag-urilor. */
export function ScenesPanel() {
  const scenes = useModel((s) => s.doc.scenes);
  const commitDoc = useModel((s) => s.commitDoc);
  const view = useApp((s) => s.view);

  const snapshot = () => ({ cam: view!.getCamera(), hidden: [...hiddenTags(useModel.getState().doc)] });
  const add = () => commitDoc((d) => { d.scenes.push({ id: d.nextId++, name: `Scena ${d.scenes.length + 1}`, ...snapshot() }); });
  const edit = (id: number, fn: (s: Scene) => void) => commitDoc((d) => { const s = d.scenes.find((x) => x.id === id); if (s) fn(s); });
  const restore = (s: Scene) => {
    view?.setCamera(s.cam);
    const tags = useModel.getState().doc.tags;
    if (Object.values(tags).some((t) => t.visible === s.hidden.includes(t.id)))
      commitDoc((d) => Object.values(d.tags).forEach((t) => { t.visible = !s.hidden.includes(t.id); }));
  };

  return (
    <div className="p-1.5 flex flex-col gap-1">
      <button onClick={add} disabled={!view} className="self-start px-2 py-0.5 rounded border border-line hover:border-muted">+ Scenă</button>
      {scenes.map((s) => (
        <div key={s.id} className="group flex items-center gap-2 px-1.5 py-0.5 rounded hover:bg-line/50">
          <span className="flex-1 truncate cursor-default" onClick={() => restore(s)} title="Click: restaurează · Dublu click: redenumește"
            onDoubleClick={() => { const v = window.prompt('Nume scenă', s.name); if (v) edit(s.id, (x) => { x.name = v; }); }}>{s.name}</span>
          <button onClick={() => edit(s.id, (x) => Object.assign(x, snapshot()))} className="opacity-0 group-hover:opacity-100 text-muted hover:text-ink" title="Actualizează cu vederea curentă">↻</button>
          <button onClick={() => commitDoc((d) => { d.scenes = d.scenes.filter((x) => x.id !== s.id); })} className="opacity-0 group-hover:opacity-100 text-muted hover:text-ink" title="Șterge">×</button>
        </div>
      ))}
      {!scenes.length && <p className="py-2 text-muted">Nicio scenă. Aranjează vederea și apasă „+ Scenă”.</p>}
    </div>
  );
}

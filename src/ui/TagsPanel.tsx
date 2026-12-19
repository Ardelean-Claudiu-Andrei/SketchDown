import { useApp } from '../store/app';
import { useModel } from '../store/model';
import { containers } from './actions';

/** Tag-uri cu vizibilitate. Ca în SketchUp, tag-urile se pun pe grupuri / componente; geometria rămâne „Fără tag”. */
export function TagsPanel() {
  const tags = useModel((s) => s.doc.tags);
  const active = useModel((s) => s.model);
  const selIds = useApp((s) => s.selection.instances);
  const commitDoc = useModel((s) => s.commitDoc);
  const list = Object.values(tags);
  const current = new Set(selIds.map((id) => active.instances[id]?.tag ?? -1));

  const add = () => commitDoc((d) => { const id = d.nextId++; d.tags[id] = { id, name: `Tag ${list.length + 1}`, visible: true }; });
  const remove = (id: number) => commitDoc((d) => {
    delete d.tags[id];
    for (const m of containers(d)) for (const i of Object.values(m.instances)) if (i.tag === id) delete i.tag;
  });
  const assign = (v: string) => useModel.getState().commit((m) => selIds.forEach((id) => {
    if (!m.instances[id]) return;
    if (v === '') delete m.instances[id].tag;
    else m.instances[id].tag = Number(v);
  }));

  return (
    <div className="p-1.5 flex flex-col gap-1">
      <button onClick={add} className="self-start px-2 py-0.5 rounded border border-line hover:border-muted">+ Tag</button>
      <div className="flex items-center gap-2 px-1.5 py-0.5 text-muted"><input type="checkbox" checked disabled /> Fără tag</div>
      {list.map((t) => (
        <div key={t.id} className="group flex items-center gap-2 px-1.5 py-0.5 rounded hover:bg-line/50">
          <input type="checkbox" checked={t.visible} title="Vizibil"
            onChange={() => commitDoc((d) => { d.tags[t.id].visible = !t.visible; })} />
          <span className="flex-1 truncate" title="Dublu click: redenumește"
            onDoubleClick={() => { const v = window.prompt('Nume tag', t.name); if (v) commitDoc((d) => { d.tags[t.id].name = v; }); }}>{t.name}</span>
          <button onClick={() => remove(t.id)} className="opacity-0 group-hover:opacity-100 text-muted hover:text-ink" title="Șterge">×</button>
        </div>
      ))}
      {selIds.length > 0 && (
        <label className="mt-2 flex flex-col gap-1 border-t border-line pt-2">
          <span className="text-muted">Tag pentru selecție ({selIds.length})</span>
          <select className="border border-line rounded px-1 py-0.5 bg-white"
            value={current.size === 1 ? String([...current][0] === -1 ? '' : [...current][0]) : 'mix'} onChange={(e) => assign(e.target.value)}>
            {current.size > 1 && <option value="mix" disabled>— diferite —</option>}
            <option value="">Fără tag</option>
            {list.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}

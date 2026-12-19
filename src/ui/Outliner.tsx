import { hiddenTags, instanceName, resolve } from '../model/doc';
import { sel } from '../model/topology';
import type { Doc, Id, Instance } from '../model/types';
import { useApp } from '../store/app';
import { useModel } from '../store/model';

function Node({ doc, inst, parent, depth, hidden }: { doc: Doc; inst: Instance; parent: Id[]; depth: number; hidden: Set<Id> }) {
  const path = useModel((s) => s.path);
  const selected = useApp((s) => s.selection.instances.includes(inst.id) && path.join() === parent.join());
  const def = doc.defs[inst.def];
  if (!def) return null;
  const me = [...parent, inst.id], open = path.join().startsWith(me.join()) && path.length >= me.length;
  const isHidden = inst.tag !== undefined && hidden.has(inst.tag);
  const select = () => { useModel.getState().setPath(parent); useApp.getState().setSelection(sel({ instances: [inst.id] })); };
  const rename = () => {
    const v = window.prompt('Nume', instanceName(doc, inst));
    if (v) useModel.getState().commitDoc((d) => { resolve(d, parent).ents.instances[inst.id].name = v; });
  };
  return (
    <>
      <div onClick={select} onDoubleClick={rename} title="Click: selectează · Dublu click: redenumește"
        className={`flex items-center gap-1.5 py-0.5 pr-2 rounded cursor-default truncate ${selected ? 'bg-accent/15 text-accent' : 'hover:bg-line/50'} ${isHidden ? 'opacity-40' : ''} ${open ? 'font-semibold' : ''}`}
        style={{ paddingLeft: 6 + depth * 12 }}>
        <span className="text-muted">{def.kind === 'group' ? '▣' : '◈'}</span>
        <span className="truncate">{instanceName(doc, inst)}</span>
        {def.kind === 'component' && <span className="text-muted text-[10px]">‹{def.name}›</span>}
      </div>
      {Object.values(def.ents.instances).map((i) => <Node key={i.id} doc={doc} inst={i} parent={me} depth={depth + 1} hidden={hidden} />)}
    </>
  );
}

/** Arborele grupurilor și componentelor. Click selectează (deschide contextul părinte), dublu click redenumește. */
export function Outliner() {
  const doc = useModel((s) => s.doc);
  const path = useModel((s) => s.path);
  const hidden = hiddenTags(doc), top = Object.values(doc.root.instances);
  return (
    <div className="p-1.5">
      <div onClick={() => useModel.getState().setPath([])} className={`px-1.5 py-0.5 rounded cursor-default hover:bg-line/50 ${path.length ? '' : 'font-semibold'}`}>⌂ Model</div>
      {top.map((i) => <Node key={i.id} doc={doc} inst={i} parent={[]} depth={1} hidden={hidden} />)}
      {!top.length && <p className="px-1.5 py-2 text-muted">Niciun grup sau componentă. Selectează geometrie și apasă „Grupează” sau G.</p>}
    </div>
  );
}

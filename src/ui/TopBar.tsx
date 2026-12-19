import type { ViewName } from '../geometry/camera';
import { instanceName, resolve } from '../model/doc';
import { isEmpty } from '../model/selection';
import { useApp } from '../store/app';
import { useModel } from '../store/model';
import { explodeSelection, groupSelection } from './actions';

const VIEWS: [ViewName, string][] = [['top', 'Sus'], ['front', 'Față'], ['right', 'Dreapta'], ['iso', 'Izo']];
const btn = 'px-2.5 py-1 rounded-md border border-line bg-panel hover:border-muted disabled:opacity-40 disabled:hover:border-line';

export function TopBar() {
  const view = useApp((s) => s.view);
  const projection = useApp((s) => s.projection);
  const toggle = useApp((s) => s.toggleProjection);
  const selection = useApp((s) => s.selection);
  const doc = useModel((s) => s.doc);
  const path = useModel((s) => s.path);
  const setPath = useModel((s) => s.setPath);
  const crumbs = path.map((id, k) => instanceName(doc, resolve(doc, path.slice(0, k)).ents.instances[id]));
  return (
    <div className="h-10 flex items-center gap-1.5 px-3 bg-panel border-b border-line">
      <b className="text-accent tracking-wide mr-3">SketchDown</b>
      {VIEWS.map(([v, label]) => (
        <button key={v} className={btn} onClick={() => view?.setView(v)}>{label}</button>
      ))}
      <span className="w-px h-5 bg-line mx-1" />
      <button className={btn} onClick={toggle} title="Comută proiecția">
        {projection === 'perspective' ? 'Perspectivă' : 'Paralelă'}
      </button>
      <span className="w-px h-5 bg-line mx-1" />
      <button className={btn} disabled={isEmpty(selection)} onClick={() => groupSelection('group')}>Grupează</button>
      <button className={btn} disabled={isEmpty(selection)} onClick={() => groupSelection('component')} title="Fă componentă (G)">Componentă</button>
      <button className={btn} disabled={!selection.instances.length} onClick={explodeSelection}>Explodează</button>
      {path.length > 0 && (
        <span className="ml-3 flex items-center gap-1 px-2 py-0.5 rounded-md bg-accent/10 text-accent">
          Editezi:
          <button className="hover:underline" onClick={() => setPath([])}>Model</button>
          {crumbs.map((c, k) => (
            <span key={k}>› <button className="hover:underline" onClick={() => setPath(path.slice(0, k + 1))}>{c}</button></span>
          ))}
          <button className="ml-1 px-1.5 rounded border border-accent/40 hover:bg-accent/10" onClick={() => setPath(path.slice(0, -1))} title="Închide grupul">✕</button>
        </span>
      )}
    </div>
  );
}

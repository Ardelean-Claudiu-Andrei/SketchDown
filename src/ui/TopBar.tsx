import type { ViewName } from '../geometry/camera';
import { useApp } from '../store/app';

const VIEWS: [ViewName, string][] = [['top', 'Sus'], ['front', 'Față'], ['right', 'Dreapta'], ['iso', 'Izo']];
const btn = 'px-2.5 py-1 rounded-md border border-line bg-panel hover:border-muted';

export function TopBar() {
  const view = useApp((s) => s.view);
  const projection = useApp((s) => s.projection);
  const toggle = useApp((s) => s.toggleProjection);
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
    </div>
  );
}

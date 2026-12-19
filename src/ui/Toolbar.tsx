import { useApp } from '../store/app';
import { DRAW_TOOLS, NAV_TOOLS, type ToolInfo } from './tools';

const btn = 'w-11 h-11 flex flex-col items-center justify-center rounded-md border text-lg leading-none';

export function Toolbar() {
  const tool = useApp((s) => s.tool);
  const setTool = useApp((s) => s.setTool);
  const view = useApp((s) => s.view);
  const button = (t: ToolInfo) => (
    <button key={t.id} title={t.key ? `${t.label} (${t.key})` : t.label} onClick={() => setTool(t.id)}
      className={`${btn} ${tool === t.id ? 'bg-accent text-white border-accent' : 'bg-panel border-line hover:border-muted'}`}>
      {t.icon}
      <small className="text-[9px] mt-0.5 opacity-70">{t.key ?? ' '}</small>
    </button>
  );
  return (
    <div className="flex flex-col gap-1 p-2 bg-panel border-r border-line overflow-y-auto">
      {DRAW_TOOLS.map(button)}
      <span className="h-px bg-line my-1" />
      {NAV_TOOLS.map(button)}
      <button title="Zoom Extents (Shift+Z)" onClick={() => view?.zoomExtents()} className={`${btn} bg-panel border-line hover:border-muted`}>
        ⛶<small className="text-[9px] mt-0.5 opacity-70">⇧Z</small>
      </button>
    </div>
  );
}

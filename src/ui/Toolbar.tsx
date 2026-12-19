import { useApp } from '../store/app';
import { TOOL_GROUPS, type ToolInfo } from './tools';

const btn = 'w-10 h-10 flex flex-col items-center justify-center rounded-md border text-base leading-none';

export function Toolbar() {
  const tool = useApp((s) => s.tool);
  const setTool = useApp((s) => s.setTool);
  const view = useApp((s) => s.view);
  const button = (t: ToolInfo) => (
    <button key={t.id} title={t.key ? `${t.label.replace(/ \(.*\)/, '')} (${t.key === '␣' ? 'Spațiu' : t.key})` : t.label} onClick={() => setTool(t.id)}
      className={`${btn} ${tool === t.id ? 'bg-accent text-white border-accent' : 'bg-panel border-line hover:border-muted'}`}>
      {t.icon}
      <small className="text-[9px] mt-0.5 opacity-70">{t.key ?? ' '}</small>
    </button>
  );
  return (
    <div className="flex flex-col gap-1 p-1.5 bg-panel border-r border-line overflow-y-auto">
      {TOOL_GROUPS.map((g, i) => (
        <div key={i} className="grid grid-cols-2 gap-1 pb-1.5 mb-0.5 border-b border-line last:border-0">{g.map(button)}</div>
      ))}
      <button title="Zoom Extents (Shift+Z)" onClick={() => view?.zoomExtents()} className={`${btn} bg-panel border-line hover:border-muted`}>
        ⛶<small className="text-[9px] mt-0.5 opacity-70">⇧Z</small>
      </button>
    </div>
  );
}

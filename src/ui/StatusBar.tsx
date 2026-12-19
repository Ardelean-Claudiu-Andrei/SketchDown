import { useApp } from '../store/app';
import { ALL_TOOLS } from './tools';

const SWATCHES = ['#f2efe8', '#ffffff', '#c96f4a', '#8a9a5b', '#4f7cac', '#d9b44a', '#a3c4bc', '#7d5a44', '#6b6b6b', '#2f2f2f'];

export function StatusBar() {
  const tool = useApp((s) => s.tool);
  const vcb = useApp((s) => s.vcb);
  const typed = useApp((s) => s.typed);
  const lock = useApp((s) => s.lock);
  const color = useApp((s) => s.paintColor);
  const setColor = useApp((s) => s.setPaintColor);
  return (
    <div className="h-8 flex items-center gap-3 px-3 bg-panel border-t border-line text-muted">
      <span className="flex-1 truncate">{ALL_TOOLS.find((t) => t.id === tool)?.hint}</span>
      {tool === 'paint' && (
        <span className="flex items-center gap-1">
          {SWATCHES.map((c) => (
            <button key={c} title={c} onClick={() => setColor(c)} style={{ background: c }}
              className={`w-4 h-4 rounded border ${c === color ? 'border-ink ring-1 ring-ink' : 'border-line'}`} />
          ))}
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-6 h-5 p-0 border-0 bg-transparent" />
        </span>
      )}
      {lock && <span className="text-accent">axă blocată</span>}
      {vcb.label && <span>{vcb.label}</span>}
      <input readOnly value={typed || vcb.value} className="w-40 px-1.5 py-0.5 rounded border border-line bg-white text-ink text-right" />
    </div>
  );
}

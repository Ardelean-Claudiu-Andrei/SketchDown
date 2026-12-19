import { useApp } from '../store/app';
import { ALL_TOOLS } from './tools';

export function StatusBar() {
  const tool = useApp((s) => s.tool);
  const vcb = useApp((s) => s.vcb);
  const typed = useApp((s) => s.typed);
  const lock = useApp((s) => s.lock);
  return (
    <div className="h-8 flex items-center gap-3 px-3 bg-panel border-t border-line text-muted">
      <span className="flex-1 truncate">{ALL_TOOLS.find((t) => t.id === tool)?.hint}</span>
      {lock && <span className="text-accent">axă blocată</span>}
      <span>{vcb.label}</span>
      <input readOnly value={typed || vcb.value} className="w-40 px-1.5 py-0.5 rounded border border-line bg-white text-ink text-right" />
    </div>
  );
}

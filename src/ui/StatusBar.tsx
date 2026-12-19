import { useApp } from '../store/app';
import { TOOLS } from './tools';

export function StatusBar() {
  const tool = useApp((s) => s.tool);
  const projection = useApp((s) => s.projection);
  return (
    <div className="h-8 flex items-center gap-3 px-3 bg-panel border-t border-line text-muted">
      <span className="flex-1 truncate">{TOOLS.find((t) => t.id === tool)?.hint}</span>
      <span>{projection === 'perspective' ? 'Perspectivă' : 'Proiecție paralelă'}</span>
    </div>
  );
}

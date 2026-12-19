import { useState } from 'react';
import { LookPanel } from './LookPanel';
import { MaterialsPanel } from './MaterialsPanel';
import { Outliner } from './Outliner';
import { ScenesPanel } from './ScenesPanel';
import { TagsPanel } from './TagsPanel';

const TABS = [['outliner', 'Outliner', Outliner], ['tags', 'Tag-uri', TagsPanel], ['scenes', 'Scene', ScenesPanel], ['materials', 'Materiale', MaterialsPanel], ['look', 'Aspect', LookPanel]] as const;

export function SidePanel() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('outliner');
  const Body = TABS.find((t) => t[0] === tab)![2];
  return (
    <div className="w-72 flex flex-col bg-panel border-l border-line min-h-0">
      <div className="flex border-b border-line">
        {TABS.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex-1 py-1.5 text-[11px] border-b-2 ${tab === id ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink'}`}>{label}</button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto"><Body /></div>
    </div>
  );
}

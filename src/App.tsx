import { useEffect } from 'react';
import { useApp, type Tool } from './store/app';
import { Viewport } from './viewport/Viewport';
import { StatusBar } from './ui/StatusBar';
import { Toolbar } from './ui/Toolbar';
import { TopBar } from './ui/TopBar';

const KEYS: Record<string, Tool> = { o: 'orbit', h: 'pan', z: 'zoom' };

export default function App() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).tagName === 'INPUT') return;
      const s = useApp.getState();
      if (e.key === 'Z' && e.shiftKey) s.view?.zoomExtents();
      else if (!e.shiftKey && KEYS[e.key]) s.setTool(KEYS[e.key]);
      else return;
      e.preventDefault();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="h-full flex flex-col">
      <TopBar />
      <div className="flex-1 flex min-h-0">
        <Toolbar />
        <div className="flex-1 min-w-0"><Viewport /></div>
      </div>
      <StatusBar />
    </div>
  );
}

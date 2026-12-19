import { Viewport } from './viewport/Viewport';
import { SidePanel } from './ui/SidePanel';
import { StatusBar } from './ui/StatusBar';
import { Toolbar } from './ui/Toolbar';
import { TopBar } from './ui/TopBar';

export default function App() {
  return (
    <div className="h-full flex flex-col">
      <TopBar />
      <div className="flex-1 flex min-h-0">
        <Toolbar />
        <div className="flex-1 min-w-0"><Viewport /></div>
        <SidePanel />
      </div>
      <StatusBar />
    </div>
  );
}

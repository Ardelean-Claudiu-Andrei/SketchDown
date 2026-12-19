import { Canvas } from '@react-three/fiber';
import { isNav, useApp } from '../store/app';
import { CameraRig } from './CameraRig';
import { Helpers } from './Helpers';
import { ModelView } from './ModelView';
import { InferLabel, Preview } from './Preview';
import { ToolController } from './ToolController';

// frameloop="demand": randăm doar la schimbări → consum mic pe laptop.
export function Viewport() {
  const tool = useApp((s) => s.tool);
  return (
    <div className="relative w-full h-full" style={{ cursor: isNav(tool) ? 'grab' : 'crosshair' }}>
      <Canvas frameloop="demand" dpr={[1, 2]} gl={{ antialias: true }} onContextMenu={(e) => e.preventDefault()}>
        <color attach="background" args={['#e9eef2']} />
        <hemisphereLight args={['#ffffff', '#b9b2a5', 1.6]} />
        <directionalLight position={[12, -20, 30]} intensity={1.6} />
        <CameraRig />
        <ToolController />
        <Helpers />
        <ModelView />
        <Preview />
      </Canvas>
      <InferLabel />
    </div>
  );
}

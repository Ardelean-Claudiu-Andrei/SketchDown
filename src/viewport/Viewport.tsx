import { Canvas } from '@react-three/fiber';
import { CameraRig } from './CameraRig';
import { Helpers } from './Helpers';

// frameloop="demand": randăm doar la schimbări → consum mic pe laptop.
export function Viewport() {
  return (
    <Canvas frameloop="demand" dpr={[1, 2]} gl={{ antialias: true }} onContextMenu={(e) => e.preventDefault()}>
      <color attach="background" args={['#e9eef2']} />
      <hemisphereLight args={['#ffffff', '#b9b2a5', 1.6]} />
      <directionalLight position={[12, -20, 30]} intensity={1.6} />
      <CameraRig />
      <Helpers />
      <group name="model" />
    </Canvas>
  );
}

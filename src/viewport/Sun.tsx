import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { Box3, DirectionalLight, Mesh, PlaneGeometry, ShadowMaterial, Sphere, Vector3 } from 'three';
import { sunDirection } from '../geometry/sun';
import { useModel } from '../store/model';

// ponytail: obiecte la nivel de modul — există un singur viewport
const sun = new DirectionalLight(0xffffff, 1.8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.02;
const ground = new Mesh(new PlaneGeometry(2000, 2000), new ShadowMaterial({ opacity: 0.28 }));
ground.receiveShadow = true;
ground.position.z = -0.002;

// Lumini: fără umbre — lumini fixe; cu umbre — soarele după dată/oră/locație, cu umbră pe sol.
export function Sun() {
  const shadows = useModel((s) => s.doc.shadows);
  const doc = useModel((s) => s.doc);
  const { scene, invalidate } = useThree();

  useEffect(() => {
    const dir = sunDirection(shadows), up = dir.z > 0.01;
    const model = scene.getObjectByName('model'), box = model ? new Box3().setFromObject(model) : new Box3();
    const { center, radius } = (box.isEmpty() ? new Box3(new Vector3(-5, -5, 0), new Vector3(5, 5, 3)) : box).getBoundingSphere(new Sphere());
    const r = Math.max(radius, 1) * 1.2;
    sun.visible = shadows.on && up;
    sun.position.copy(center).addScaledVector(dir, r * 3);
    sun.target.position.copy(center);
    sun.target.updateMatrixWorld();
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.1, far: r * 6 });
    sun.shadow.camera.updateProjectionMatrix();
    ground.visible = shadows.on && up;
    invalidate();
  }, [shadows, doc, scene, invalidate]);

  return (
    <>
      <hemisphereLight args={['#ffffff', '#b9b2a5', shadows.on ? 1.1 : 1.6]} />
      {!shadows.on && <directionalLight position={[12, -20, 30]} intensity={1.6} />}
      <primitive object={sun} />
      <primitive object={sun.target} />
      <primitive object={ground} />
    </>
  );
}

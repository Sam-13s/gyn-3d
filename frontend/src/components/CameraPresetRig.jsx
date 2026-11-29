import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export default function CameraPresetRig({ preset, presets, controlsRef, autoRotate }) {
  const camera = useThree((state) => state.camera);
  const destination = useRef({
    position: new THREE.Vector3(),
    target: new THREE.Vector3(),
  });
  const transitioning = useRef(false);
  const restoreAutoRotate = useRef(false);
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  useEffect(() => {
    const nextPreset = presets[preset];
    if (!nextPreset) return;

    if (controlsRef.current) {
      restoreAutoRotate.current = controlsRef.current.autoRotate;
      controlsRef.current.autoRotate = false;
    }
    destination.current.position.fromArray(nextPreset.position);
    destination.current.target.fromArray(nextPreset.target);
    transitioning.current = true;
  }, [preset, presets]);

  useFrame((_, delta) => {
    if (!transitioning.current || !controlsRef.current) return;

    const amount = 1 - Math.exp(-5 * delta);
    camera.position.lerp(destination.current.position, amount);
    controlsRef.current.target.lerp(destination.current.target, amount);
    controlsRef.current.update();

    if (
      camera.position.distanceToSquared(destination.current.position) < 0.0004
      && controlsRef.current.target.distanceToSquared(destination.current.target) < 0.0004
    ) {
      camera.position.copy(destination.current.position);
      controlsRef.current.target.copy(destination.current.target);
      transitioning.current = false;
      controlsRef.current.autoRotate = autoRotateRef.current ?? restoreAutoRotate.current;
    }
  });

  return null;
}

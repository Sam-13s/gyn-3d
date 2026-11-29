import { clone } from 'three/addons/utils/SkeletonUtils.js';
import * as THREE from 'three';

export function cloneAnatomyModel(source, bumpMap) {
  const model = clone(source);
  model.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
    object.material = Array.isArray(object.material)
      ? object.material.map((material) => material.clone())
      : object.material.clone();

    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (!material?.isMeshStandardMaterial && !material?.isMeshPhysicalMaterial) continue;
      const metal = material.metalness >= 0.7;
      material.roughness = metal
        ? THREE.MathUtils.clamp(material.roughness ?? 0.28, 0.2, 0.35)
        : THREE.MathUtils.clamp(material.roughness ?? 0.4, 0.28, 0.48);
      if (!material.bumpMap) {
        material.bumpMap = bumpMap;
        material.bumpScale = 0.008;
      }
      if (material.isMeshPhysicalMaterial) {
        material.clearcoat = THREE.MathUtils.clamp(material.clearcoat ?? 0.18, metal ? 0.08 : 0.12, metal ? 0.2 : 0.35);
        material.clearcoatRoughness = 0.4;
        if (!metal) material.sheen = THREE.MathUtils.clamp(material.sheen ?? 0.16, 0.12, 0.35);
      }
      material.needsUpdate = true;
    }
  });
  return model;
}

export function disposeAnatomyModelMaterials(model) {
  model.traverse((object) => {
    if (!object.isMesh) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((material) => material.dispose());
  });
}

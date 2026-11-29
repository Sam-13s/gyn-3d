import { createContext, useContext, useEffect, useMemo } from 'react';
import { DataTexture, RedFormat, RepeatWrapping, UnsignedByteType } from 'three';

const TissueBumpContext = createContext(null);
const TEXTURE_SIZE = 64;
let sharedBumpMap;
let activeProviders = 0;
let disposeTimer;

function createTissueBumpMap() {
  const pixels = new Uint8Array(TEXTURE_SIZE * TEXTURE_SIZE);
  for (let y = 0; y < TEXTURE_SIZE; y += 1) {
    for (let x = 0; x < TEXTURE_SIZE; x += 1) {
      const index = y * TEXTURE_SIZE + x;
      const grain = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      pixels[index] = 128 + Math.floor((grain - Math.floor(grain)) * 20 - 10);
    }
  }

  const texture = new DataTexture(pixels, TEXTURE_SIZE, TEXTURE_SIZE, RedFormat, UnsignedByteType);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.needsUpdate = true;
  return texture;
}

function getTissueBumpMap() {
  if (!sharedBumpMap) sharedBumpMap = createTissueBumpMap();
  return sharedBumpMap;
}

export function TissueMaterialProvider({ children }) {
  const bumpMap = useMemo(getTissueBumpMap, []);
  useEffect(() => {
    if (disposeTimer) {
      clearTimeout(disposeTimer);
      disposeTimer = undefined;
    }
    activeProviders += 1;

    return () => {
      activeProviders -= 1;
      if (activeProviders === 0) {
        disposeTimer = setTimeout(() => {
          if (activeProviders === 0 && sharedBumpMap === bumpMap) {
            bumpMap.dispose();
            sharedBumpMap = undefined;
          }
          disposeTimer = undefined;
        }, 0);
      }
    };
  }, [bumpMap]);

  return <TissueBumpContext.Provider value={bumpMap}>{children}</TissueBumpContext.Provider>;
}

export function useTissueBumpMap() {
  return useContext(TissueBumpContext);
}

export default function TissueMaterial({ bumpScale = 0.01, ...props }) {
  const bumpMap = useTissueBumpMap();
  const metalness = props.metalness ?? 0;
  const authoredRoughness = props.roughness ?? 0.4;
  const roughness = metalness >= 0.7
    ? Math.max(0.2, Math.min(0.35, authoredRoughness))
    : Math.max(0.28, Math.min(0.48, authoredRoughness));
  const clearcoat = metalness >= 0.7
    ? Math.max(0.08, Math.min(0.2, props.clearcoat ?? 0.1))
    : Math.max(0.12, Math.min(0.35, props.clearcoat ?? 0.22));

  return (
    <meshPhysicalMaterial
      {...props}
      roughness={roughness}
      metalness={metalness}
      clearcoat={clearcoat}
      clearcoatRoughness={Math.max(0.25, Math.min(0.7, props.clearcoatRoughness ?? 0.38))}
      sheen={metalness >= 0.7 ? 0 : Math.max(0, Math.min(0.35, props.sheen ?? 0.2))}
      sheenRoughness={Math.max(0.4, Math.min(0.85, props.sheenRoughness ?? 0.72))}
      bumpMap={bumpMap ?? undefined}
      bumpScale={bumpMap ? bumpScale : 0}
    />
  );
}

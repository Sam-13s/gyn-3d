import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export default function FetalDevelopment3D({ week = 28, afi = 14, wireframe = false, isPlaying = true }) {
  const mountRef = useRef(null);
  const [error, setError] = React.useState(null);
  const [retryToken, setRetryToken] = React.useState(0);
  const stateRef = useRef({ week, afi, wireframe, isPlaying });

  useEffect(() => {
    stateRef.current = { week, afi, wireframe, isPlaying };
  }, [week, afi, wireframe, isPlaying]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040914);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 5.6);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch (rendererError) {
      setError('WebGL could not initialize. Enable hardware acceleration or use a browser with WebGL support.');
      console.error('Fetal development WebGL initialization failed.', rendererError);
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xdcecff, 0x392630, 0.72));
    scene.add(new THREE.AmbientLight(0xffffff, 0.32));
    const keyLight = new THREE.DirectionalLight(0xffe6dc, 2.1);
    keyLight.position.set(4, 6, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x83bdde, 0.82);
    fillLight.position.set(-4, 2, 3);
    scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(0xf2a0ba, 0.9);
    rimLight.position.set(-4, -3, 4);
    scene.add(rimLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const textureSize = 64;
    const bumpPixels = new Uint8Array(textureSize * textureSize);
    for (let index = 0; index < bumpPixels.length; index += 1) {
      const grain = Math.sin(index * 12.9898) * 43758.5453;
      bumpPixels[index] = 128 + Math.floor((grain - Math.floor(grain)) * 20 - 10);
    }
    const tissueBumpMap = new THREE.DataTexture(bumpPixels, textureSize, textureSize, THREE.RedFormat, THREE.UnsignedByteType);
    tissueBumpMap.wrapS = THREE.RepeatWrapping;
    tissueBumpMap.wrapT = THREE.RepeatWrapping;
    tissueBumpMap.repeat.set(3, 3);
    tissueBumpMap.needsUpdate = true;

    // 1. Translucent Uterus Wall
    const uterusGeo = new THREE.SphereGeometry(1.9, 36, 36);
    uterusGeo.scale(0.88, 1.18, 0.82);
    const uterusMat = new THREE.MeshPhysicalMaterial({
      color: 0xe11d48,
      transparent: true,
      opacity: 0.22,
      roughness: 0.4,
      metalness: 0,
      sheen: 0.2,
      sheenRoughness: 0.72,
      bumpMap: tissueBumpMap,
      bumpScale: 0.01,
      clearcoat: 0.22,
      clearcoatRoughness: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const uterusMesh = new THREE.Mesh(uterusGeo, uterusMat);
    uterusMesh.castShadow = true;
    uterusMesh.receiveShadow = true;
    rootGroup.add(uterusMesh);

    // 2. Amniotic Fluid Sac (scales with AFI)
    const sacGeo = new THREE.SphereGeometry(1.62, 32, 32);
    sacGeo.scale(0.85, 1.12, 0.8);
    const sacMat = new THREE.MeshPhysicalMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.26,
      roughness: 0.24,
      metalness: 0,
      transmission: 0.18,
      thickness: 0.2,
      bumpMap: tissueBumpMap,
      bumpScale: 0.004,
      clearcoat: 0.18,
      depthWrite: false
    });
    const sacMesh = new THREE.Mesh(sacGeo, sacMat);
    sacMesh.receiveShadow = true;
    rootGroup.add(sacMesh);

    // 3. Discoid Placenta (Fundal-Posterior Wall)
    const placentaGeo = new THREE.CylinderGeometry(0.68, 0.74, 0.2, 28);
    const placentaMat = new THREE.MeshPhysicalMaterial({ color: 0x9f1239, roughness: 0.42, metalness: 0, bumpMap: tissueBumpMap, bumpScale: 0.012, sheen: 0.2, clearcoat: 0.24 });
    const placentaMesh = new THREE.Mesh(placentaGeo, placentaMat);
    placentaMesh.position.set(0.65, 1.15, -0.45);
    placentaMesh.rotation.set(0.4, 0, -0.55);
    placentaMesh.castShadow = true;
    placentaMesh.receiveShadow = true;
    rootGroup.add(placentaMesh);

    // 4. Umbilical Cord (3-vessel helical curve)
    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.55, 1.05, -0.38),
      new THREE.Vector3(0.42, 0.5, 0.18),
      new THREE.Vector3(0.18, 0.05, 0.25),
      new THREE.Vector3(0.0, -0.15, 0.12)
    ]);
    const cordGeo = new THREE.TubeGeometry(cordCurve, 28, 0.045, 10, false);
    const cordMat = new THREE.MeshPhysicalMaterial({ color: 0xfda4af, roughness: 0.38, metalness: 0, bumpMap: tissueBumpMap, bumpScale: 0.008, clearcoat: 0.24 });
    const cordMesh = new THREE.Mesh(cordGeo, cordMat);
    rootGroup.add(cordMesh);

    // 5. Fetus Group (Head + Flexed Spine/Torso + Limbs)
    const fetusGroup = new THREE.Group();
    const skinMat = new THREE.MeshPhysicalMaterial({
      color: 0xfecdd3,
      roughness: 0.4,
      metalness: 0,
      sheen: 0.2,
      sheenRoughness: 0.72,
      bumpMap: tissueBumpMap,
      bumpScale: 0.012,
      clearcoat: 0.24,
      clearcoatRoughness: 0.42
    });

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 24), skinMat);
    head.position.set(0, -0.58, 0.08);
    fetusGroup.add(head);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.58, 12, 20), skinMat);
    torso.position.set(-0.08, 0.02, -0.04);
    torso.rotation.z = 0.22;
    fetusGroup.add(torso);

    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.34, 8, 12), skinMat);
    arm.position.set(0.16, -0.16, 0.18);
    arm.rotation.set(0.6, 0.3, -0.5);
    fetusGroup.add(arm);

    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.4, 8, 12), skinMat);
    leg.position.set(0.14, 0.36, 0.16);
    leg.rotation.set(-0.7, 0.2, -0.4);
    fetusGroup.add(leg);

    fetusGroup.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    rootGroup.add(fetusGroup);

    const dom = renderer.domElement;
    const controls = new OrbitControls(camera, dom);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 8.5;
    controls.autoRotateSpeed = 0.45;
    const handleContextLost = (event) => {
      event.preventDefault();
      setError('The browser lost the WebGL context. Retry the scene or reload the page.');
    };
    dom.addEventListener('webglcontextlost', handleContextLost);

    let frameId;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const t = clock.elapsedTime;
      const { week: w, afi: currentAfi, wireframe: wf, isPlaying: play } = stateRef.current;
      controls.autoRotate = play;
      controls.update(delta);

      // Normalize week (4..40 -> 0..1)
      const progress = THREE.MathUtils.clamp((w - 4) / 36, 0, 1);
      const fetusScale = 0.28 + progress * 0.85;
      fetusGroup.scale.setScalar(fetusScale);

      // Gentle intrauterine motion & auto-rotation
      fetusGroup.position.y = Math.sin(t * 1.6) * 0.04;
      // Dynamic AFI volume & color shift
      const afiScale = 0.72 + THREE.MathUtils.clamp((currentAfi - 2) / 26, 0, 1) * 0.42;
      sacMesh.scale.set(0.85 * afiScale, 1.12 * afiScale, 0.8 * afiScale);
      sacMat.color.setHex(currentAfi < 5 ? 0xf43f5e : currentAfi > 24 ? 0xa855f7 : 0x06b6d4);

      // Wireframe toggle
      uterusMat.wireframe = wf;
      sacMat.wireframe = wf;
      skinMat.wireframe = wf;

      try {
        renderer.render(scene, camera);
      } catch (renderError) {
        cancelAnimationFrame(frameId);
        setError('The WebGL renderer stopped unexpectedly. Retry the 3D view.');
        console.error('Fetal development rendering failed.', renderError);
      }
    };
    animate();

    const handleResize = () => {
      const w = container.clientWidth || width;
      const h = container.clientHeight || height;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(handleResize);
    resizeObserver?.observe(container);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
      dom.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();
      const geometries = new Set();
      const materials = new Set();
      const textures = new Set();
      scene.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          if (!material) continue;
          materials.add(material);
          for (const value of Object.values(material)) {
            if (value?.isTexture) textures.add(value);
          }
        }
      });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      textures.forEach((texture) => texture.dispose());
      renderer.renderLists.dispose();
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    };
  }, [retryToken]);

  if (error) {
    return <div className="scene-canvas-fallback" role="alert">
      <strong>3D view unavailable</strong>
      <p>{error}</p>
      <button type="button" onClick={() => { setError(null); setRetryToken((token) => token + 1); }}>Retry 3D view</button>
    </div>;
  }

  return <div ref={mountRef} className="w-full h-full min-h-[380px] rounded-xl overflow-hidden cursor-grab active:cursor-grabbing" />;
}
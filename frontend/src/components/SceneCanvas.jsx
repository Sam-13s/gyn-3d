import { Component } from 'react';
import { Canvas } from '@react-three/fiber';
import { TissueMaterialProvider } from './TissueMaterial.jsx';
import './SceneCanvas.css';

export class SceneErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('3D scene failed to render.', error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="scene-canvas-fallback" role="alert">
        <strong>3D view unavailable</strong>
        <p>The rest of the lesson is still available. Try loading the scene again.</p>
        <button type="button" onClick={() => this.setState({ error: null })}>Retry 3D view</button>
      </div>
    );
  }
}

export default function SceneCanvas({ children, fallback, ...canvasProps }) {
  const webGlFallback = fallback ?? (
    <div className="scene-canvas-fallback" role="alert">
      <strong>WebGL is unavailable</strong>
      <p>Enable hardware acceleration or use a browser with WebGL support to view this model.</p>
    </div>
  );

  return (
    <SceneErrorBoundary>
      <Canvas {...canvasProps} fallback={webGlFallback}>
        <TissueMaterialProvider>{children}</TissueMaterialProvider>
      </Canvas>
    </SceneErrorBoundary>
  );
}

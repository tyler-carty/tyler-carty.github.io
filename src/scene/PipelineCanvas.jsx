import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { COLORS } from '../pipeline/stages.js';
import { BUDGET } from './layout.js';
import { SHOTS } from './cameraShots.js';
import CameraRig from './CameraRig.jsx';
import Environment from './Environment.jsx';
import Particles from './Particles.jsx';
import Stations from './Stations.jsx';
import Labels from './Labels.jsx';

// Post-processing is only downloaded on the 'high' tier.
const Effects = lazy(() => import('./Effects.jsx'));

const MAX_DPR = { high: 2, low: 1.5 };

/** Calls onReady once a few frames have actually been drawn. */
function ReadySignal({ onReady }) {
  const frames = useRef(0);
  useFrame(() => {
    if (frames.current >= 0 && ++frames.current > 3) {
      frames.current = -1;
      onReady();
    }
  });
  return null;
}

export default function PipelineCanvas({ tier = 'low' }) {
  const high = tier === 'high';
  const wrap = useRef(null);
  const maxDpr = MAX_DPR[high ? 'high' : 'low'];
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio || 1, maxDpr));
  const [visible, setVisible] = useState(() => !document.hidden);

  // Stop rendering entirely while the tab is hidden.
  useEffect(() => {
    const onVis = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const onReady = useCallback(() => {
    if (wrap.current) wrap.current.style.opacity = '1';
  }, []);
  // Fallback in case the frame loop is throttled (background tab on load).
  useEffect(() => {
    const id = setTimeout(onReady, 4000);
    return () => clearTimeout(id);
  }, [onReady]);

  // Adaptive resolution: step down when the device can't hold frame rate and
  // back up (never past the tier cap) once it comfortably can.
  const onDecline = useCallback(() => setDpr((d) => Math.max(1, d - 0.5)), []);
  const onIncline = useCallback(
    () => setDpr((d) => Math.min(window.devicePixelRatio || 1, maxDpr, d + 0.5)),
    [maxDpr]
  );

  return (
    <div
      ref={wrap}
      style={{
        position: 'absolute',
        inset: 0,
        opacity: 0,
        transition: 'opacity 1.4s ease-out',
        background: COLORS.bg,
      }}
    >
      <Canvas
        flat
        style={{ pointerEvents: 'none' }}
        dpr={dpr}
        frameloop={visible ? 'always' : 'never'}
        gl={{
          antialias: !high, // the composer does its own MSAA on 'high'
          alpha: false,
          stencil: false,
          powerPreference: 'high-performance',
        }}
        camera={{ fov: SHOTS[0].fov, near: 0.1, far: 420, position: SHOTS[0].pos }}
      >
        <PerformanceMonitor onDecline={onDecline} onIncline={onIncline} />
        <CameraRig />
        <Environment />
        <Stations subs={BUDGET[tier]?.subs ?? BUDGET.low.subs} />
        <Particles tier={tier} />
        <Suspense fallback={null}>
          <Labels />
        </Suspense>
        {high && (
          <Suspense fallback={null}>
            <Effects />
          </Suspense>
        )}
        <ReadySignal onReady={onReady} />
      </Canvas>
    </div>
  );
}

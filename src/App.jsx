import React, { Suspense, lazy, useEffect, useMemo } from 'react';
import Overlay from './content/Overlay.jsx';
import { getGraphicsTier } from './lib/capabilities.js';
import { initScrollTracker } from './lib/scrollState.js';

// The 3D scene is code-split so the text is readable before three.js arrives.
const PipelineCanvas = lazy(() => import('./scene/PipelineCanvas.jsx'));

export default function App() {
  const tier = useMemo(getGraphicsTier, []);

  useEffect(() => {
    document.documentElement.dataset.gfx = tier;
    return initScrollTracker();
  }, [tier]);

  return (
    <>
      {tier !== 'none' && (
        <div className="scene-layer" aria-hidden="true">
          <Suspense fallback={null}>
            <PipelineCanvas tier={tier} />
          </Suspense>
        </div>
      )}
      <Overlay tier={tier} />
    </>
  );
}

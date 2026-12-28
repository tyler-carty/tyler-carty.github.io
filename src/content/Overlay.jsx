import { useMemo } from 'react';
import { STAGES } from '../pipeline/stages.js';
import Hud from './Hud.jsx';
import Hero from './sections/Hero.jsx';
import Station from './sections/Station.jsx';
import Branches from './sections/Branches.jsx';
import Output from './sections/Output.jsx';
import Footer from './Footer.jsx';
import '../styles/overlay.css';
import '../styles/hud.css';
import '../styles/fallback.css';
import '../styles/print.css';

const SECTION = { hero: Hero, station: Station, branches: Branches, output: Output };

/**
 * Everything the visitor reads. Sits above the fixed WebGL canvas.
 * tier: 'high' | 'low' — panels scroll over the 3D scene
 *       'none'         — no canvas; the page stands alone as a static document
 */
export default function Overlay({ tier = 'high' }) {
  const isStatic = tier === 'none';
  const animated = useMemo(
    () => !isStatic && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    [isStatic]
  );

  return (
    <div id="top" className="overlay" data-tier={tier} data-animated={animated ? 'true' : 'false'}>
      <a className="skip-link" href="#content">Skip to content</a>
      {isStatic && <div className="backdrop" aria-hidden="true" />}
      <Hud />
      <main id="content" className="overlay__main" tabIndex={-1}>
        {STAGES.map((stage) => {
          const Section = SECTION[stage.kind];
          return <Section key={stage.id} stage={stage} animated={animated} pinned={!isStatic} />;
        })}
      </main>
      <Footer />
    </div>
  );
}

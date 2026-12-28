import { useEffect, useRef, useState } from 'react';
import { Mail } from 'lucide-react';
import { portfolioData } from '../data/portfolioData.js';
import { STAGES } from '../pipeline/stages.js';
import { scrollToStage, useStageIndex } from '../lib/scrollState.js';
import ResumeButton from './ResumeButton.jsx';

export default function Hud() {
  const index = useStageIndex();
  const current = STAGES[index] ?? STAGES[0];
  const [open, setOpen] = useState(false);
  const barRef = useRef(null);
  const { name, email } = portfolioData.personalInfo;

  // Overall progress: written straight to a CSS transform, no re-renders.
  useEffect(() => {
    let raf = 0;
    const paint = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const go = (id) => {
    setOpen(false);
    scrollToStage(id);
  };

  return (
    <header className="hud" data-at-top={index === 0 ? 'true' : 'false'}>
      <div className="hud__progress" aria-hidden="true">
        <span ref={barRef} />
      </div>

      <div className="hud__bar">
        <a
          className="hud__mark"
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            go(STAGES[0].id);
          }}
        >
          <span className="hud__mark-box" aria-hidden="true">TC</span>
          <span className="hud__mark-name">{name}</span>
        </a>

        <button
          type="button"
          className="hud__chip"
          aria-expanded={open}
          aria-controls="stage-nav"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="visually-hidden">Stage navigation, current stage: </span>
          <span className="hud__chip-code">{current.code}</span>
          <span aria-hidden="true"> / </span>
          <span>{current.name}</span>
          <span className="hud__chip-caret" aria-hidden="true">{open ? '−' : '+'}</span>
        </button>

        <div className="hud__actions">
          <ResumeButton className="btn btn--ghost btn--small" label="Résumé" compact />
          <a className="btn btn--ghost btn--small" href={`mailto:${email}`} aria-label={`Email ${name}`}>
            <Mail aria-hidden="true" size={16} strokeWidth={1.75} />
            <span className="btn__label btn__label--compact">Contact</span>
          </a>
        </div>
      </div>

      <nav id="stage-nav" className="rail" aria-label="Pipeline stages" data-open={open ? 'true' : 'false'}>
        <ol>
          {STAGES.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                className="rail__item"
                aria-current={i === index ? 'step' : undefined}
                data-passed={i < index ? 'true' : undefined}
                onClick={() => go(s.id)}
              >
                <span className="rail__name">{s.name}</span>
                <span className="rail__code">{s.code}</span>
                <span className="rail__tick" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </header>
  );
}

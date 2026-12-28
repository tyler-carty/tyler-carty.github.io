import { ArrowDown } from 'lucide-react';
import { portfolioData } from '../../data/portfolioData.js';
import { STAGES } from '../../pipeline/stages.js';
import { scrollToStage } from '../../lib/scrollState.js';
import ResumeButton from '../ResumeButton.jsx';
import ExternalLink from '../ExternalLink.jsx';

export default function Hero({ stage }) {
  const { name, title, tagline, email, links } = portfolioData.personalInfo;
  const [first, ...rest] = name.split(' ');
  const stations = STAGES.filter((s) => s.kind === 'station');
  const next = STAGES[1];

  return (
    <section data-stage={stage.id} className="stage stage--hero" aria-labelledby="hero-title">
      <div className="hero">
        <div className="hero__top">
          <p className="eyebrow">
            <span className="eyebrow__code">{stage.code}</span> / {stage.name} — {title}
          </p>
          <h1 id="hero-title" className="hero__name">
            <span>{first}</span> <span>{rest.join(' ')}</span>
          </h1>
        </div>

        <div className="hero__bottom">
          <div className="hero__copy">
            <p className="hero__tagline">{tagline}</p>
            <p className="hero__route" aria-label={`Career route: ${stations.map((s) => s.name).join(', then ')}`}>
              {stations.map((s, i) => (
                <span key={s.id} aria-hidden="true">
                  {i > 0 && <span className="hero__arrow">→</span>}
                  {s.name}
                </span>
              ))}
            </p>
            <p className="hero__frame">
              This page is a pipeline, built in the order the career was. Scroll to follow a transaction through it.
            </p>
          </div>

          <div className="hero__actions">
            <ResumeButton className="btn btn--primary" />
            <ul className="linkrow">
              <li><ExternalLink href={links.github}>GitHub</ExternalLink></li>
              <li><ExternalLink href={links.linkedin}>LinkedIn</ExternalLink></li>
              <li><a className="link" href={`mailto:${email}`}>Email</a></li>
            </ul>
          </div>
        </div>

        <button type="button" className="scrollcue" onClick={() => scrollToStage(next.id)}>
          <span>Next — {next.code} {next.name}</span>
          <ArrowDown aria-hidden="true" size={14} strokeWidth={1.75} />
        </button>
      </div>
    </section>
  );
}

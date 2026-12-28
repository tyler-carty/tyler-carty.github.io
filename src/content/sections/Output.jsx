import { useRef } from 'react';
import { portfolioData } from '../../data/portfolioData.js';
import { useReveal } from '../hooks.js';
import ResumeButton from '../ResumeButton.jsx';
import ExternalLink from '../ExternalLink.jsx';

const SKILL_LABELS = {
  languages: 'Languages',
  cloud: 'Cloud',
  dataScience: 'Modelling',
  dataEngineering: 'Data',
  webDevelopment: 'Web',
  tools: 'Tooling',
};

export default function Output({ stage, animated }) {
  const panelRef = useRef(null);
  useReveal(panelRef, animated);
  const { email, links, location } = portfolioData.personalInfo;
  const headingId = `stage-${stage.id}-title`;

  return (
    <section data-stage={stage.id} className="stage stage--output" aria-labelledby={headingId}>
      <article ref={panelRef} className="panel panel--output">
        <p className="eyebrow">
          <span className="eyebrow__code">{stage.code}</span> / {stage.name}
        </p>
        <h2 id={headingId} className="output__title">End of the line. Start a conversation.</h2>

        <p className="output__email">
          <a href={`mailto:${email}`}>{email}</a>
        </p>
        <div className="output__actions">
          <ResumeButton className="btn btn--primary" />
          <ul className="linkrow">
            <li><ExternalLink href={links.github}>GitHub</ExternalLink></li>
            <li><ExternalLink href={links.linkedin}>LinkedIn</ExternalLink></li>
          </ul>
          <p className="output__loc">{location}</p>
        </div>

        <h3 className="readout__title">Toolchain</h3>
        <dl className="readout">
          {Object.entries(portfolioData.skills).map(([key, items]) => (
            <div key={key} className="readout__row">
              <dt>{SKILL_LABELS[key] ?? key}</dt>
              <dd>{items.join(' · ')}</dd>
            </div>
          ))}
        </dl>
      </article>
    </section>
  );
}

import { useRef } from 'react';
import { portfolioData } from '../../data/portfolioData.js';
import { useFitsViewport, useReveal } from '../hooks.js';
import { formatPeriod } from '../format.js';

export default function Station({ stage, animated, pinned }) {
  const sectionRef = useRef(null);
  const panelRef = useRef(null);
  useReveal(panelRef, animated);
  useFitsViewport(sectionRef, panelRef, pinned);

  const role = portfolioData.experience.find((e) => e.id === stage.experienceId);
  if (!role) return <section data-stage={stage.id} className="stage" />;
  const headingId = `stage-${stage.id}-title`;

  return (
    <section
      ref={sectionRef}
      data-stage={stage.id}
      data-fits="true"
      className={`stage stage--station stage--${stage.panelSide}`}
      aria-labelledby={headingId}
    >
      <div className="stage__pin">
        <article ref={panelRef} className="panel">
          <p className="eyebrow">
            <span className="eyebrow__code">{stage.code}</span> / {stage.name}
            <span className="eyebrow__verb"> — {stage.verb}</span>
          </p>
          <h2 id={headingId} className="panel__title">{role.role}</h2>
          <p className="panel__meta">
            <span>{role.company}</span>
            <span>{role.team}</span>
            <span>{formatPeriod(role.period)}</span>
          </p>

          <ul className="metrics" aria-label="Headline results">
            {stage.metrics.map((m, i) => (
              <li key={m.label} className="metric" style={{ '--i': i }}>
                <strong className="metric__value">{m.value}</strong>
                <span className="metric__label">{m.label}</span>
              </li>
            ))}
          </ul>

          <p className="panel__desc">{role.description}</p>
          <ul className="ticks">
            {role.achievements.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          <ul className="tags" aria-label="Technologies">
            {role.technologies.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </article>
      </div>
    </section>
  );
}

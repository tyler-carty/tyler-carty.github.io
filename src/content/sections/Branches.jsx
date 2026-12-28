import { useRef } from 'react';
import { portfolioData } from '../../data/portfolioData.js';
import { useFitsViewport, useReveal } from '../hooks.js';
import { formatPeriod } from '../format.js';
import ExternalLink from '../ExternalLink.jsx';

export default function Branches({ stage, animated, pinned }) {
  const sectionRef = useRef(null);
  const panelRef = useRef(null);
  useReveal(panelRef, animated);
  useFitsViewport(sectionRef, panelRef, pinned);

  const freelance = portfolioData.freelanceExperience[0];
  const wanikani = portfolioData.projects.find((p) => p.title === 'WaniKani Statistics Tracker');
  const edu = portfolioData.education[0];
  const headingId = `stage-${stage.id}-title`;

  return (
    <section
      ref={sectionRef}
      data-stage={stage.id}
      data-fits="true"
      className={`stage stage--station stage--branches stage--${stage.panelSide}`}
      aria-labelledby={headingId}
    >
      <div className="stage__pin">
        <article ref={panelRef} className="panel panel--wide">
          <p className="eyebrow">
            <span className="eyebrow__code">{stage.code}</span> / {stage.name}
          </p>
          <h2 id={headingId} className="panel__title">Off the main line</h2>

          <ol className="branches">
            {freelance && (
              <li className="branch">
                <p className="branch__kind">Freelance · {formatPeriod(freelance.period)}</p>
                <div className="branch__head">
                  <div>
                    <h3 className="branch__title">{freelance.project}</h3>
                    <p className="branch__sub">{freelance.client}</p>
                  </div>
                  {freelance.metric && (
                    <p className="metric metric--inline" style={{ '--i': 0 }}>
                      <strong className="metric__value">{freelance.metric.value}</strong>
                      <span className="metric__label">{freelance.metric.label}</span>
                    </p>
                  )}
                </div>
                <p className="branch__body">
                  Full-stack web application for two event venues: shift tracking, payroll management,
                  role-based access control and automated reporting.
                </p>
                <ul className="tags" aria-label="Technologies">
                  {freelance.technologies.map((t) => <li key={t}>{t}</li>)}
                </ul>
              </li>
            )}

            {wanikani && (
              <li className="branch">
                <p className="branch__kind">Personal · open source</p>
                <h3 className="branch__title">{wanikani.title}</h3>
                <p className="branch__body">{wanikani.description}</p>
                <div className="branch__foot">
                  <ul className="tags" aria-label="Technologies">
                    {wanikani.technologies.map((t) => <li key={t}>{t === 'Github Actions' ? 'GitHub Actions' : t}</li>)}
                  </ul>
                  <ul className="linkrow">
                    <li><ExternalLink href={wanikani.github}>Source</ExternalLink></li>
                    <li><ExternalLink href={wanikani.demo}>Live demo</ExternalLink></li>
                  </ul>
                </div>
              </li>
            )}

            {edu && (
              <li className="branch">
                <p className="branch__kind">Education · {formatPeriod(edu.period)}</p>
                <h3 className="branch__title">{edu.degree}, {edu.grade}</h3>
                <p className="branch__sub">{edu.institution}</p>
                <ul className="ticks">
                  {edu.achievements.map((a) => <li key={a}>{a}</li>)}
                </ul>
              </li>
            )}
          </ol>
        </article>
      </div>
    </section>
  );
}

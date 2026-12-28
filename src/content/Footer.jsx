import { portfolioData } from '../data/portfolioData.js';
import ExternalLink from './ExternalLink.jsx';

export default function Footer() {
  const site = portfolioData.projects.find((p) => p.title === 'Portfolio Website');
  const { name } = portfolioData.personalInfo;
  return (
    <footer className="colophon">
      <p>© {new Date().getFullYear()} {name}</p>
      {site && (
        <p>
          Built with {site.technologies.join(', ')}.{' '}
          <ExternalLink href={site.github}>Source</ExternalLink>
        </p>
      )}
    </footer>
  );
}

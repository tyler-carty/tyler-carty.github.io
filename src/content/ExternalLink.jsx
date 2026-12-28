import { ArrowUpRight } from 'lucide-react';

export default function ExternalLink({ href, children, className = 'link' }) {
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      <span>{children}</span>
      <ArrowUpRight aria-hidden="true" size={14} strokeWidth={1.75} />
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}

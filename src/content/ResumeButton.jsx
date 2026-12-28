import { useState } from 'react';
import { Download } from 'lucide-react';
import { portfolioData } from '../data/portfolioData.js';

/** Generates the PDF résumé on demand (jsPDF is loaded only when clicked). */
export default function ResumeButton({ className = 'btn', label = 'Download résumé', compact = false }) {
  const [state, setState] = useState('idle'); // idle | busy | error

  const onClick = async () => {
    if (state === 'busy') return;
    setState('busy');
    try {
      const { generateResume } = await import('../utils/resumeGenerator');
      await generateResume(portfolioData);
      setState('idle');
    } catch (err) {
      console.error('Résumé generation failed', err);
      setState('error');
    }
  };

  const text = state === 'busy' ? 'Preparing PDF…' : state === 'error' ? 'Failed — retry' : label;

  return (
    <button
      type="button"
      className={className}
      onClick={onClick}
      aria-busy={state === 'busy'}
      aria-label={compact ? 'Download résumé (PDF)' : undefined}
    >
      <Download aria-hidden="true" size={16} strokeWidth={1.75} />
      <span className={compact ? 'btn__label btn__label--compact' : 'btn__label'} aria-live="polite">
        {text}
      </span>
    </button>
  );
}

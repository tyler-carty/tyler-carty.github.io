// Decides how much 3D this device gets.
//   'high' — full scene with post-processing
//   'low'  — reduced particle count, no post-processing (phones, weak GPUs)
//   'none' — no canvas at all; the overlay shows a static backdrop
// Override for testing with ?gfx=high|low|none
export function getGraphicsTier() {
  if (typeof window === 'undefined') return 'none';

  const forced = new URLSearchParams(window.location.search).get('gfx');
  if (forced === 'high' || forced === 'low' || forced === 'none') return forced;

  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'none';

  try {
    const canvas = document.createElement('canvas');
    if (!canvas.getContext('webgl2')) return 'none';
  } catch {
    return 'none';
  }

  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const lowMemory = navigator.deviceMemory !== undefined && navigator.deviceMemory <= 4;
  const fewCores = navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 4;
  if (coarse || small || lowMemory || fewCores) return 'low';

  return 'high';
}

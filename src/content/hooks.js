import { useEffect } from 'react';

/**
 * Adds `is-in` to the element the first time it enters the viewport.
 * When `enabled` is false the class is added immediately (static / reduced motion).
 */
export function useReveal(ref, enabled = true) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!enabled || typeof IntersectionObserver === 'undefined') {
      el.classList.add('is-in');
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.classList.add('is-in');
          io.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: '0px 0px -8% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, enabled]);
}

/**
 * Sticky panels only make sense when the panel fits in the viewport. This
 * measures the panel and writes data-fits="true|false" on the section so CSS
 * can fall back to normal scrolling for panels taller than the screen.
 */
export function useFitsViewport(sectionRef, panelRef, enabled = true) {
  useEffect(() => {
    const section = sectionRef.current;
    const panel = panelRef.current;
    if (!section || !panel || !enabled) return undefined;

    const measure = () => {
      const hud = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hud-h')) || 56;
      // On phones a pinned panel should leave the upper part of the screen to
      // the scene; anything taller scrolls through normally instead.
      const narrow = window.innerWidth <= 768;
      const available = narrow ? window.innerHeight * 0.72 : window.innerHeight - hud - 24;
      const fits = panel.offsetHeight <= available;
      const next = fits ? 'true' : 'false';
      if (section.dataset.fits !== next) section.dataset.fits = next;
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(panel);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [sectionRef, panelRef, enabled]);
}

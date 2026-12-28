import { useSyncExternalStore } from 'react';

// Shared, mutable scroll state. The 3D scene reads this every frame (no React
// re-renders); the HUD subscribes to the whole-number stage index.
//
//   t — continuous stage position. 0 = first [data-stage] section centred in
//       the viewport, 1 = second centred, and so on. Fractions are the travel
//       between two sections. Clamped to [0, STAGES.length - 1].
//   pointer — cursor position in [-1, 1] on both axes (0,0 = centre), for parallax.
export const scrollState = {
  t: 0,
  stageIndex: 0,
  pointer: { x: 0, y: 0 },
};

const listeners = new Set();
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** React hook: index of the stage nearest the viewport centre. */
export function useStageIndex() {
  return useSyncExternalStore(subscribe, () => scrollState.stageIndex, () => 0);
}

/** Smooth-scrolls to the section whose data-stage attribute equals `id`. */
export function scrollToStage(id) {
  const el = document.querySelector(`[data-stage="${id}"]`);
  if (!el) return;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const top = el.getBoundingClientRect().top + window.scrollY + el.offsetHeight / 2 - window.innerHeight / 2;
  window.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
}

/** Starts tracking. Call once after the sections have mounted; returns a cleanup. */
export function initScrollTracker() {
  let anchors = [];

  const measure = () => {
    const els = Array.from(document.querySelectorAll('[data-stage]'));
    const vh = window.innerHeight;
    anchors = els.map((el) => {
      const r = el.getBoundingClientRect();
      return r.top + window.scrollY + r.height / 2;
    });
    if (anchors.length > 1) {
      // Pin the ends so t is exactly 0 at the top of the page and max at the bottom.
      anchors[0] = vh / 2;
      anchors[anchors.length - 1] = Math.max(
        anchors[anchors.length - 2] + 1,
        document.documentElement.scrollHeight - vh / 2
      );
    }
    update();
  };

  const update = () => {
    if (anchors.length < 2) return;
    const c = window.scrollY + window.innerHeight / 2;
    let t = anchors.length - 1;
    if (c <= anchors[0]) t = 0;
    else {
      for (let i = 0; i < anchors.length - 1; i++) {
        if (c < anchors[i + 1]) {
          t = i + (c - anchors[i]) / (anchors[i + 1] - anchors[i]);
          break;
        }
      }
    }
    scrollState.t = t;
    const idx = Math.round(t);
    if (idx !== scrollState.stageIndex) {
      scrollState.stageIndex = idx;
      listeners.forEach((fn) => fn());
    }
  };

  const onPointer = (e) => {
    scrollState.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    scrollState.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };

  measure();
  const ro = new ResizeObserver(measure);
  ro.observe(document.body);
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('pointermove', onPointer, { passive: true });
  document.fonts?.ready.then(measure);

  return () => {
    ro.disconnect();
    window.removeEventListener('scroll', update);
    window.removeEventListener('resize', measure);
    window.removeEventListener('pointermove', onPointer);
  };
}

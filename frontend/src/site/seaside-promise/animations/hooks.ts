import { useEffect, useRef, useState, type RefObject } from 'react';

/** Live countdown to an ISO date; null when there is no valid date. */
export function useCountdown(iso: string | null | undefined) {
  const target = iso ? new Date(iso).getTime() : NaN;
  const calc = () => {
    if (Number.isNaN(target)) return null;
    const ms = Math.max(0, target - Date.now());
    return {
      days: Math.floor(ms / 86400000),
      hours: Math.floor((ms / 3600000) % 24),
      minutes: Math.floor((ms / 60000) % 60),
      seconds: Math.floor((ms / 1000) % 60),
      done: ms === 0,
    };
  };
  const [t, setT] = useState(calc);
  useEffect(() => {
    setT(calc());
    if (Number.isNaN(target)) return;
    const id = setInterval(() => setT(calc()), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  return t;
}

let webglSupport: boolean | null = null;
/** WebGL available? (Checked once per page.) */
export function hasWebGL() {
  if (webglSupport !== null) return webglSupport;
  try {
    const c = document.createElement('canvas');
    webglSupport = !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    webglSupport = false;
  }
  return webglSupport;
}

/**
 * Tracks how far the hero has scrolled away (0 → 1) without re-rendering,
 * plus whether it is on screen at all (so the 3D scene can pause).
 */
export function useHeroScroll(hero: RefObject<HTMLElement | null>, scrollRoot: RefObject<HTMLElement | null> | null) {
  const progress = useRef(0);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = hero.current;
    if (!el) return;
    const root = scrollRoot?.current ?? null;
    const update = () => {
      const top = el.getBoundingClientRect().top - (root ? root.getBoundingClientRect().top : 0);
      progress.current = Math.min(1, Math.max(0, -top / Math.max(1, el.offsetHeight)));
    };
    const target: HTMLElement | Window = root ?? window;
    target.addEventListener('scroll', update, { passive: true });
    update();
    let io: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { root, threshold: 0 });
      io.observe(el);
    }
    return () => { target.removeEventListener('scroll', update); io?.disconnect(); };
  }, [hero, scrollRoot]);
  return { progress, visible };
}

/** Pixel height of an element (the preview frame), kept up to date. */
export function useHeight(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  const [h, setH] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    setH(el.clientHeight);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setH(el.clientHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, enabled]);
  return h;
}

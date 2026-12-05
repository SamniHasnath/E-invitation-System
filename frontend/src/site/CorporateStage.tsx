import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';

const StageCanvas = lazy(() => import('./CorporateStageCanvas').then((module) => ({ default: module.CorporateStageCanvas })));

function supportsWebGL() {
  if (typeof window === 'undefined' || /jsdom/i.test(window.navigator.userAgent) || !('WebGLRenderingContext' in window)) return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch { return false; }
}

class StageErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function CSSStage() {
  return <div className="ce-stage-fallback"><i /><i /><i /><b /></div>;
}

/** Lazy WebGL stage with a CSS sculpture behind it for unsupported or failed canvases. */
export function CorporateStage({ calm = false }: { calm?: boolean }) {
  const [enabled, setEnabled] = useState(false);
  const [compact, setCompact] = useState(false);
  const [active, setActive] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setEnabled(supportsWebGL());
    const query = typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 700px), (prefers-reduced-motion: reduce)')
      : { matches: false, addEventListener: undefined, removeEventListener: undefined };
    const update = () => setCompact(query.matches);
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);
  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { rootMargin: '100px' });
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={root} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true" data-calm={calm ? 'true' : 'false'}>
      <CSSStage />
      {enabled && <StageErrorBoundary fallback={<CSSStage />}><Suspense fallback={null}><StageCanvas calm={calm} compact={compact} active={active} /></Suspense></StageErrorBoundary>}
      <div className="ce-stage-beam" />
    </div>
  );
}

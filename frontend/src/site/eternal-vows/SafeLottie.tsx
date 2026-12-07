import { useEffect, useState, type ComponentType } from 'react';

type LottieComp = ComponentType<{ src: string | object; loop?: boolean | number; autoplay?: boolean }>;

export function SafeLottie({
  src,
  loop = true,
  autoplay = true,
  fallback,
}: {
  src: string | object;
  loop?: boolean | number;
  autoplay?: boolean;
  fallback?: React.ReactNode;
}) {
  const [Comp, setComp] = useState<LottieComp | null>(null);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    // Skip lottie-web in environments without Canvas 2D (e.g. jsdom unit tests)
    try {
      const ctx = document.createElement('canvas').getContext('2d');
      if (!ctx) return;
    } catch {
      return;
    }
    let mounted = true;
    import('lottie-react').then((mod) => {
      if (mounted) setComp(() => mod.Lottie as LottieComp);
    });
    return () => { mounted = false; };
  }, []);

  if (!Comp) return <>{fallback ?? null}</>;
  return <Comp src={src} loop={loop} autoplay={autoplay} />;
}

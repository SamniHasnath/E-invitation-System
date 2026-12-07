import { useMemo } from 'react';
import Particles, { ParticlesProvider } from '@tsparticles/react';
import { loadSlim } from '@tsparticles/slim';
import type { ISourceOptions } from '@tsparticles/engine';

export function ParticlesLayer({ calm = false }: { calm?: boolean }) {
  const options = useMemo<ISourceOptions>(() => ({
    fullScreen: { enable: false },
    fpsLimit: 60,
    detectRetina: true,
    particles: {
      number: { value: 36, density: { enable: true, width: 1000, height: 800 } },
      color: { value: ['#F5E6CC', '#E5A9B4', '#FFD9E2', '#FFF8EC'] },
      shape: { type: ['circle'] },
      opacity: {
        value: { min: 0.15, max: 0.65 },
        animation: { enable: true, speed: 0.6, sync: false },
      },
      size: {
        value: { min: 1.5, max: 4.5 },
        animation: { enable: true, speed: 1.2, sync: false },
      },
      move: {
        enable: true,
        speed: { min: 0.35, max: 1.1 },
        direction: 'top-right',
        random: true,
        straight: false,
        outModes: { default: 'out' },
      },
    },
    interactivity: {
      events: {
        onHover: { enable: true, mode: 'bubble' },
      },
      modes: {
        bubble: { distance: 120, size: 6, duration: 1.5, opacity: 0.85 },
      },
    },
  }), []);

  if (calm) return null;

  return (
    <ParticlesProvider init={async (engine) => { await loadSlim(engine); }}>
      <Particles
        id="ev-tsparticles"
        options={options}
        className="pointer-events-none fixed inset-0 z-10 h-full w-full"
      />
    </ParticlesProvider>
  );
}

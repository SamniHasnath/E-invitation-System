import { useState, type ReactNode } from 'react';
import { SiteRenderer } from './SiteRenderer';
import type { SitePayload } from './types';

export type Device = 'desktop' | 'tablet' | 'mobile';
const WIDTH: Record<Device, string> = { desktop: '100%', tablet: '768px', mobile: '390px' };

const DeviceIcon = ({ d }: { d: Device }) => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
    {d === 'desktop' && <><rect x="3" y="4" width="18" height="12" rx="1.5" /><path d="M8 20h8M12 16v4" /></>}
    {d === 'tablet' && <rect x="5" y="3" width="14" height="18" rx="2" />}
    {d === 'mobile' && <rect x="7" y="3" width="10" height="18" rx="2" />}
  </svg>
);

/**
 * Interactive preview of a full invitation website inside a device frame.
 * The renderer uses container queries, so "mobile" really lays out as mobile.
 */
export function DevicePreview({ payload, height = '78vh', toolbar, initialDevice = 'desktop', showOpening = true }: { payload: SitePayload; height?: string; toolbar?: ReactNode; initialDevice?: Device; showOpening?: boolean }) {
  const [device, setDevice] = useState<Device>(initialDevice);
  const [replay, setReplay] = useState(0);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label="Preview device" className="inline-flex rounded-full border border-beige bg-surface p-1">
          {(['desktop', 'tablet', 'mobile'] as Device[]).map((d) => (
            <button key={d} role="tab" aria-selected={device === d} type="button" onClick={() => setDevice(d)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium capitalize transition-colors ${device === d ? 'bg-brand text-on-brand' : 'text-cocoa-light hover:bg-ivory'}`}>
              <DeviceIcon d={d} /> {d}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {showOpening && payload.sections.some((s) => s.type === 'OPENING') && payload.theme.opening !== 'none' && (
            <button type="button" onClick={() => setReplay((r) => r + 1)} className="rounded-full border border-beige bg-surface px-3 py-1.5 text-xs font-medium text-cocoa-light hover:border-gold">↺ Replay opening</button>
          )}
          {toolbar}
        </div>
      </div>
      <div className="flex justify-center rounded-2xl border border-beige/80 bg-[repeating-linear-gradient(45deg,transparent_0_10px,rgb(0_0_0/0.02)_10px_20px)] p-3">
        <div
          className="force-light overflow-hidden bg-white shadow-lift transition-[width] duration-300"
          style={{ width: WIDTH[device], maxWidth: '100%', height, borderRadius: device === 'desktop' ? 12 : 28, border: device === 'desktop' ? '1px solid rgb(0 0 0 / 0.08)' : '8px solid #1f1a1b' }}
        >
          <SiteRenderer key={replay} payload={payload} embedded showOpening={showOpening} />
        </div>
      </div>
    </div>
  );
}

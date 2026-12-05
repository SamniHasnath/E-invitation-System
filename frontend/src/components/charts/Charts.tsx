import { useId, useState, type ReactNode } from 'react';
import type { RsvpStatus } from '../../types/domain';

/**
 * Small, dependency-free charts for the dashboards.
 * Colours come from validated tokens (--color-viz-*). Marks follow the house spec:
 * bars ≤ 24px with 4px rounded data-ends, 2px surface gaps between stacked
 * segments, a legend for multi-series, hover tooltips, and a table view.
 */

export const RSVP_SERIES: { key: Exclude<RsvpStatus, never>; label: string; color: string }[] = [
  { key: 'ACCEPTED', label: 'Attending', color: 'var(--color-viz-accepted)' },
  { key: 'MAYBE', label: 'Maybe', color: 'var(--color-viz-maybe)' },
  { key: 'DECLINED', label: 'Declined', color: 'var(--color-viz-declined)' },
  { key: 'PENDING', label: 'Awaiting reply', color: 'var(--color-viz-pending)' },
];

const pct = (v: number, total: number) => (total ? Math.round((v / total) * 100) : 0);

export function Legend({ items }: { items: { label: string; color: string; value?: ReactNode }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-cocoa-light">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: i.color }} aria-hidden="true" />
          {i.label}
          {i.value !== undefined && <span className="font-medium text-cocoa">{i.value}</span>}
        </li>
      ))}
    </ul>
  );
}

function TableToggle({ children, caption }: { children: ReactNode; caption: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-3">
      <button type="button" onClick={() => setOpen((o) => !o)} className="text-xs font-medium text-gold-dark underline-offset-4 hover:underline" aria-expanded={open}>
        {open ? 'Hide table' : 'View as table'}
      </button>
      <table className={open ? 'mt-2 w-full text-left text-xs' : 'sr-only'}>
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

function Tooltip({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-beige bg-surface px-3 py-2 text-xs text-cocoa shadow-lift" style={{ left: x, top: y - 8 }}>
      {children}
    </div>
  );
}

// ----------------------------------------------------------------------- donut

/** RSVP distribution: donut with total in the centre, legend with direct values + %. */
export function RsvpDonut({ byStatus, size = 168, label = 'guests' }: { byStatus: Record<RsvpStatus, number>; size?: number; label?: string }) {
  const total = RSVP_SERIES.reduce((a, s) => a + (byStatus[s.key] ?? 0), 0);
  const [hover, setHover] = useState<number | null>(null);
  const r = 15.9155; // circumference 100
  const gap = total > 0 && RSVP_SERIES.filter((s) => byStatus[s.key]).length > 1 ? 0.8 : 0;
  let offset = 25;
  const arcs = RSVP_SERIES.map((s, i) => {
    const v = byStatus[s.key] ?? 0;
    const len = total ? (v / total) * 100 : 0;
    const arc = { ...s, i, v, len: Math.max(0, len - gap), offset };
    offset -= len;
    return arc;
  });

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 42 42" width={size} height={size} role="img" aria-label={`RSVP distribution of ${total} ${label}`}>
          <circle cx="21" cy="21" r={r} fill="none" stroke="var(--color-beige)" strokeWidth="5" />
          {total > 0 && arcs.filter((a) => a.v > 0).map((a) => (
            <circle
              key={a.key} cx="21" cy="21" r={r} fill="none" stroke={a.color} strokeWidth={hover === a.i ? 6 : 5}
              strokeDasharray={`${a.len} ${100 - a.len}`} strokeDashoffset={a.offset}
              onPointerEnter={() => setHover(a.i)} onPointerLeave={() => setHover(null)} className="cursor-pointer transition-[stroke-width]"
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          {hover !== null ? (
            <>
              <span className="font-heading font-semibold text-2xl text-cocoa">{arcs[hover].v}</span>
              <span className="text-[11px] text-muted">{arcs[hover].label} · {pct(arcs[hover].v, total)}%</span>
            </>
          ) : (
            <>
              <span className="font-heading font-semibold text-2xl text-cocoa">{total}</span>
              <span className="text-[11px] text-muted">{label}</span>
            </>
          )}
        </div>
      </div>
      <ul className="w-full space-y-2 text-sm">
        {arcs.map((a) => (
          <li key={a.key} className={`flex items-center justify-between gap-3 rounded-lg px-2 py-1 ${hover === a.i ? 'bg-ivory' : ''}`} onPointerEnter={() => setHover(a.i)} onPointerLeave={() => setHover(null)}>
            <span className="flex items-center gap-2 text-cocoa-light"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: a.color }} aria-hidden="true" />{a.label}</span>
            <span className="tabular-nums text-cocoa"><strong className="font-medium">{a.v}</strong> <span className="text-xs text-muted">{pct(a.v, total)}%</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// -------------------------------------------------------------- stacked bars

export interface DailyRow { date: string; ACCEPTED: number; MAYBE: number; DECLINED: number }

/** Daily RSVP submissions, stacked by answer. */
export function DailyStackedBars({ rows, height = 180 }: { rows: DailyRow[]; height?: number }) {
  const id = useId();
  const keys = RSVP_SERIES.filter((s) => s.key !== 'PENDING');
  const max = Math.max(1, ...rows.map((r) => r.ACCEPTED + r.MAYBE + r.DECLINED));
  const [hover, setHover] = useState<{ i: number; x: number; y: number } | null>(null);
  const total = rows.reduce((a, r) => a + r.ACCEPTED + r.MAYBE + r.DECLINED, 0);
  const ticks = [0, Math.ceil(max / 2), max];
  const fmt = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

  return (
    <div>
      <div className="mb-3"><Legend items={keys.map((k) => ({ label: k.label, color: k.color }))} /></div>
      {total === 0 ? (
        <p className="flex items-center justify-center rounded-xl bg-ivory/60 text-sm text-muted" style={{ height }}>No responses in the last 30 days yet.</p>
      ) : (
        <div className="relative" onPointerLeave={() => setHover(null)}>
          <div className="relative ml-7" style={{ height }}>
            {ticks.map((t) => (
              <div key={t} className="absolute inset-x-0 border-t border-beige/70" style={{ bottom: `${(t / max) * 100}%` }}>
                <span className="absolute -left-7 -translate-y-1/2 text-[10px] tabular-nums text-muted">{t}</span>
              </div>
            ))}
            <div className="absolute inset-0 flex items-end gap-[3px]" aria-labelledby={id} role="img">
              {rows.map((r, i) => {
                const sum = r.ACCEPTED + r.MAYBE + r.DECLINED;
                return (
                  <div
                    key={r.date}
                    className="flex h-full flex-1 cursor-default flex-col justify-end"
                    onPointerEnter={(e) => {
                      const host = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
                      const me = e.currentTarget.getBoundingClientRect();
                      setHover({ i, x: me.left - host.left + me.width / 2 + 28, y: host.height - (sum / max) * host.height });
                    }}
                  >
                    <div className="mx-auto flex w-full max-w-[24px] flex-col-reverse gap-[2px]" style={{ height: `${(sum / max) * 100}%`, opacity: hover && hover.i !== i ? 0.45 : 1 }}>
                      {keys.map((k, ki) => {
                        const v = r[k.key as keyof DailyRow] as number;
                        if (!v) return null;
                        const isTop = keys.slice(ki + 1).every((kk) => !(r[kk.key as keyof DailyRow] as number));
                        return <div key={k.key} style={{ flexGrow: v, background: k.color, borderRadius: isTop ? '4px 4px 0 0' : 0, minHeight: 2 }} />;
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="ml-7 mt-1.5 flex justify-between text-[10px] text-muted">
            {rows.filter((_, i) => i % 7 === 0 || i === rows.length - 1).map((r) => <span key={r.date}>{fmt(r.date)}</span>)}
          </div>
          {hover && (
            <Tooltip x={hover.x} y={hover.y}>
              <p className="mb-1 font-medium">{fmt(rows[hover.i].date)}</p>
              {keys.map((k) => <p key={k.key} className="flex items-center gap-2"><span className="h-2 w-2 rounded-sm" style={{ background: k.color }} />{k.label}: <strong>{rows[hover.i][k.key as keyof DailyRow]}</strong></p>)}
            </Tooltip>
          )}
        </div>
      )}
      <span id={id} className="sr-only">Daily RSVP responses over the last 30 days</span>
      <TableToggle caption="Daily RSVP responses">
        <thead className="text-muted"><tr><th className="py-1 pr-3 font-medium">Date</th>{keys.map((k) => <th key={k.key} className="py-1 pr-3 font-medium">{k.label}</th>)}</tr></thead>
        <tbody>{rows.filter((r) => r.ACCEPTED + r.MAYBE + r.DECLINED > 0).map((r) => <tr key={r.date} className="border-t border-beige/50"><td className="py-1 pr-3">{fmt(r.date)}</td><td>{r.ACCEPTED}</td><td>{r.MAYBE}</td><td>{r.DECLINED}</td></tr>)}</tbody>
      </TableToggle>
    </div>
  );
}

/** Single-series daily columns (e.g. new template requests). */
export function DailyColumns({ rows, label, height = 120 }: { rows: { date: string; value: number }[]; label: string; height?: number }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const [hover, setHover] = useState<number | null>(null);
  const total = rows.reduce((a, r) => a + r.value, 0);
  const fmt = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return (
    <div>
      <p className="mb-2 text-xs text-muted">{label} · <strong className="font-medium text-cocoa">{total}</strong> in 30 days{hover !== null && <> · {fmt(rows[hover].date)}: <strong className="text-cocoa">{rows[hover].value}</strong></>}</p>
      <div className="flex items-end gap-[3px] border-b border-beige/70" style={{ height }} onPointerLeave={() => setHover(null)} role="img" aria-label={`${label}: ${total} in the last 30 days`}>
        {rows.map((r, i) => (
          <div key={r.date} className="flex h-full flex-1 items-end" onPointerEnter={() => setHover(i)} title={`${fmt(r.date)}: ${r.value}`}>
            <div className="mx-auto w-full max-w-[24px]" style={{ height: r.value ? `${(r.value / max) * 100}%` : 0, minHeight: r.value ? 3 : 0, background: 'var(--color-viz-series)', borderRadius: '4px 4px 0 0', opacity: hover !== null && hover !== i ? 0.45 : 1 }} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ bar list

/** Horizontal single-series bars with direct labels (categories, events…). */
export function BarList({ rows, format = (v: number) => String(v), max: maxIn }: { rows: { label: string; value: number; hint?: string }[]; format?: (v: number) => string; max?: number }) {
  const max = maxIn ?? Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="text-sm text-muted">Nothing to show yet.</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} title={r.hint}>
          <div className="mb-1 flex justify-between gap-3 text-sm"><span className="truncate text-cocoa-light">{r.label}</span><span className="tabular-nums font-medium text-cocoa">{format(r.value)}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-beige/60"><div className="h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: 'var(--color-viz-series)' }} /></div>
        </li>
      ))}
    </ul>
  );
}

/** One horizontal stacked bar per row (RSVP composition per event / group). */
export function StackedRows({ rows }: { rows: { label: string; byStatus: Record<RsvpStatus, number> }[] }) {
  const [hover, setHover] = useState<string | null>(null);
  if (!rows.length) return <p className="text-sm text-muted">Nothing to show yet.</p>;
  return (
    <div>
      <div className="mb-3"><Legend items={RSVP_SERIES.map((s) => ({ label: s.label, color: s.color }))} /></div>
      <ul className="space-y-3">
        {rows.map((r) => {
          const total = RSVP_SERIES.reduce((a, s) => a + r.byStatus[s.key], 0);
          return (
            <li key={r.label}>
              <div className="mb-1 flex justify-between text-sm"><span className="truncate text-cocoa-light">{r.label}</span><span className="text-xs text-muted">{total} guests · {pct(total - r.byStatus.PENDING, total)}% replied</span></div>
              <div className="flex h-3 gap-[2px] overflow-hidden rounded-full bg-beige/50">
                {RSVP_SERIES.map((s) => r.byStatus[s.key] ? (
                  <div key={s.key} style={{ flexGrow: r.byStatus[s.key], background: s.color, opacity: hover && hover !== `${r.label}${s.key}` ? 0.5 : 1 }}
                    onPointerEnter={() => setHover(`${r.label}${s.key}`)} onPointerLeave={() => setHover(null)} title={`${s.label}: ${r.byStatus[s.key]}`} />
                ) : null)}
              </div>
            </li>
          );
        })}
      </ul>
      <TableToggle caption="RSVP composition">
        <thead className="text-muted"><tr><th className="py-1 pr-3 font-medium">Name</th>{RSVP_SERIES.map((s) => <th key={s.key} className="py-1 pr-3 font-medium">{s.label}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.label} className="border-t border-beige/50"><td className="py-1 pr-3">{r.label}</td>{RSVP_SERIES.map((s) => <td key={s.key}>{r.byStatus[s.key]}</td>)}</tr>)}</tbody>
      </TableToggle>
    </div>
  );
}

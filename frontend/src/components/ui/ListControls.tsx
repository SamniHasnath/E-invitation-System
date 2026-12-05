import { useEffect, useState, type ReactNode } from 'react';
import { MoreIcons } from './Icons';

/** Debounced search box. */
export function SearchInput({ value, onChange, placeholder = 'Search', label = 'Search', className = '' }: { value: string; onChange: (v: string) => void; placeholder?: string; label?: string; className?: string }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  useEffect(() => {
    if (text === value) return;
    const t = setTimeout(() => onChange(text), 300);
    return () => clearTimeout(t);
  }, [text, value, onChange]);
  return (
    <label className={`relative block flex-1 sm:max-w-sm ${className}`}>
      <span className="sr-only">{label}</span>
      <MoreIcons.Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className="h-11 w-full rounded-full border border-beige bg-surface pl-9 pr-4 text-sm text-cocoa outline-none focus:border-gold" />
    </label>
  );
}

export function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-11 rounded-full border border-beige bg-surface px-4 text-sm text-cocoa outline-none focus:border-gold">
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

export function Pagination({ page, pageSize, total, onPage, noun = 'items' }: { page: number; pageSize: number; total: number; onPage: (p: number) => void; noun?: string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  return (
    <div className="flex items-center justify-between border-t border-beige/60 px-6 py-3 text-sm text-muted">
      <span>Page {page} of {pages} · {total} {noun}</span>
      <div className="flex gap-2">
        <button disabled={page <= 1} onClick={() => onPage(page - 1)} className="rounded-full border border-beige px-3 py-1 disabled:opacity-40">Previous</button>
        <button disabled={page >= pages} onClick={() => onPage(page + 1)} className="rounded-full border border-beige px-3 py-1 disabled:opacity-40">Next</button>
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-beige-dark bg-surface/60 px-6 py-14 text-center">
      {icon && <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-ivory text-gold-dark">{icon}</span>}
      <p className="font-heading font-semibold text-xl text-cocoa">{title}</p>
      {children && <div className="mt-2 max-w-md text-sm text-muted">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function TableShell({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-beige/80 bg-surface shadow-soft">
      <div className="overflow-x-auto">{children}</div>
      {footer}
    </div>
  );
}

export const thClass = 'px-5 py-3 font-medium';
export const theadClass = 'border-b border-beige/70 bg-ivory/60 text-xs uppercase tracking-wider text-muted';

export function SkeletonRows({ cols, rows = 3 }: { cols: number; rows?: number }) {
  return <>{Array.from({ length: rows }).map((_, i) => <tr key={i}><td colSpan={cols} className="px-5 py-4"><div className="h-5 animate-pulse rounded bg-beige/40" /></td></tr>)}</>;
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto rounded-full border border-beige bg-surface p-1">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors ${value === t.id ? 'bg-brand text-on-brand' : 'text-cocoa-light hover:bg-ivory'}`}
        >
          {t.label}
          {t.count !== undefined && <span className={`rounded-full px-1.5 text-xs ${value === t.id ? 'bg-on-brand/20' : 'bg-beige/70'}`}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

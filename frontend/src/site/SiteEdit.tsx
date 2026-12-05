import { createContext, useContext } from 'react';

/**
 * Link from the invitation preview back to the editor. The customer editor provides a
 * way to open a content field (e.g. the photo picker for `storyImage`) and says which
 * fields the template has; public and live websites provide nothing, so edit
 * affordances never show to guests.
 */
export interface SiteEdit {
  open: (fieldKey: string) => void;
  has: (fieldKey: string) => boolean;
}
export const SiteEditContext = createContext<SiteEdit | null>(null);
export const useSiteEdit = () => useContext(SiteEditContext);

/** True inside the editor when the template has this field — use it to show empty photo frames. */
export const useCanAdd = (field: string) => {
  const edit = useSiteEdit();
  return !!edit && edit.has(field);
};

/** "Add photo" button laid over an empty photo frame — only rendered inside the editor. */
export function AddPhotoButton({ field, label = 'Add photo', className = '' }: { field: string; label?: string; className?: string }) {
  const edit = useSiteEdit();
  if (!edit || !edit.has(field)) return null;
  const go = () => edit.open(field);
  return (
    // A span with role="button" so it can sit inside designs whose photo frames are buttons themselves.
    <span
      role="button"
      tabIndex={0}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      onClick={(e) => { e.stopPropagation(); e.preventDefault(); go(); }}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); go(); } }}
      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/90 px-4 py-2 text-[13px] font-semibold text-[#7b2d0e] shadow-lg ring-1 ring-black/5 backdrop-blur transition hover:scale-105 hover:bg-white ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /><path d="M19 3v4M17 5h4" />
      </svg>
      {label}
    </span>
  );
}

/** Empty photo frame shown only in the editor, for designs that otherwise hide missing photos. */
export function EmptyPhotoFrame({ field, label, className = '', style }: { field: string; label: string; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`flex items-center justify-center border-2 border-dashed ${className}`} style={{ borderColor: 'color-mix(in srgb, var(--s-accent, #b8894d) 55%, transparent)', background: 'color-mix(in srgb, var(--s-accent, #b8894d) 8%, transparent)', ...style }}>
      <AddPhotoButton field={field} label={label} />
    </div>
  );
}

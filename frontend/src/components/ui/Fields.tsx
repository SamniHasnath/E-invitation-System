import { forwardRef, useId, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

const base =
  'w-full rounded-xl border bg-surface px-4 text-[15px] text-cocoa outline-none transition-colors placeholder:text-muted/60 focus:border-gold focus:ring-4 focus:ring-gold/15';
const border = (error?: string) => (error ? 'border-danger/70' : 'border-beige');

function FieldShell({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-cocoa">{label}</label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-[13px] text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[13px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string; hint?: string }>(
  function Select({ label, error, hint, id, className = '', children, ...rest }, ref) {
    const auto = useId();
    const fid = id ?? auto;
    return (
      <FieldShell id={fid} label={label} error={error} hint={hint}>
        <select ref={ref} id={fid} aria-invalid={error ? true : undefined} className={`${base} h-12 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 20 20%22><path fill=%22none%22 stroke=%22%238a7768%22 stroke-width=%221.5%22 d=%22m6 8 4 4 4-4%22/></svg>')] bg-[length:20px] bg-[right_12px_center] bg-no-repeat pr-10 ${border(error)} ${className}`} {...rest}>
          {children}
        </select>
      </FieldShell>
    );
  },
);

export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; error?: string; hint?: string }>(
  function TextArea({ label, error, hint, id, className = '', ...rest }, ref) {
    const auto = useId();
    const fid = id ?? auto;
    return (
      <FieldShell id={fid} label={label} error={error} hint={hint}>
        <textarea ref={ref} id={fid} aria-invalid={error ? true : undefined} className={`${base} min-h-[110px] py-3 leading-relaxed ${border(error)} ${className}`} {...rest} />
      </FieldShell>
    );
  },
);

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-cocoa">{label}</label>
      <div className="flex h-12 items-center gap-2 rounded-xl border border-beige bg-surface px-2 focus-within:border-gold focus-within:ring-4 focus-within:ring-gold/15">
        <input id={id} type="color" value={value} onChange={(e) => onChange(e.target.value.toUpperCase())} className="h-8 w-10 cursor-pointer rounded-lg border-0 bg-transparent p-0" />
        <input
          aria-label={`${label} hex value`}
          value={value}
          maxLength={7}
          onChange={(e) => /^#[0-9a-fA-F]{0,6}$/.test(e.target.value) && onChange(e.target.value.toUpperCase())}
          className="w-full bg-transparent font-mono text-sm text-cocoa outline-none"
        />
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${checked ? 'bg-success' : 'bg-beige-dark'}`}
    >
      <span className={`inline-block h-5 w-5 rounded-full bg-surface shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
    </button>
  );
}

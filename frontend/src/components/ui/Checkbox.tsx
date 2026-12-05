import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
  error?: string;
}

export function Checkbox({ label, error, id, ...rest }: CheckboxProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <div>
      <label htmlFor={inputId} className="flex cursor-pointer items-start gap-3 text-sm text-cocoa-light">
        <input
          id={inputId}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-beige-dark accent-cocoa"
          {...rest}
        />
        <span>{label}</span>
      </label>
      {error && (
        <p id={`${inputId}-error`} role="alert" className="mt-1.5 pl-7 text-[13px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

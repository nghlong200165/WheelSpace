"use client";

import { useState, type InputHTMLAttributes } from "react";
import { FieldShell, control, type FieldProps } from "./fields";

// Password input with an eye button so people can check what they typed.
export function PasswordField({
  label,
  name,
  error,
  hint,
  ...props
}: FieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "type">) {
  const [shown, setShown] = useState(false);
  return (
    <FieldShell label={label} name={name} error={error} hint={hint}>
      <div className="relative">
        <input
          id={name}
          name={name}
          type={shown ? "text" : "password"}
          aria-invalid={!!error}
          aria-describedby={error ? `${name}-error` : undefined}
          className={`${control} h-11 pr-11`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          aria-pressed={shown}
          aria-controls={name}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted transition-colors hover:text-ink"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {shown && <path d="M3 3l18 18" />}
          </svg>
        </button>
      </div>
    </FieldShell>
  );
}

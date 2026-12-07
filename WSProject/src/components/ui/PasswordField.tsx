"use client";

import { useEffect, useRef, useState, type InputHTMLAttributes } from "react";
import { STRENGTH_LABELS, passwordStrength, type StrengthLevel } from "@/lib/password-strength";
import { FieldShell, control, type FieldProps } from "./fields";

const BAR: Record<StrengthLevel, string> = { 0: "bg-accent", 1: "bg-warning", 2: "bg-success", 3: "bg-success" };
const TEXT: Record<StrengthLevel, string> = { 0: "text-accent", 1: "text-warning", 2: "text-success", 3: "text-success" };

type StrengthProps = {
  // Show the strength meter (fields where a new password is chosen).
  strength?: boolean;
  // The account's own name/phone/email, refused inside the password.
  personal?: (string | null | undefined)[];
  // Other fields of the same form holding personal info (e.g. on the register form).
  personalFields?: string[];
};

// Password input with an eye button so people can check what they typed, and an optional strength meter.
export function PasswordField({
  label,
  name,
  error,
  hint,
  strength,
  personal = [],
  personalFields = [],
  onChange,
  ...props
}: FieldProps & StrengthProps & Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "type">) {
  const [shown, setShown] = useState(false);
  const [meter, setMeter] = useState<ReturnType<typeof passwordStrength> | null>(null);
  const input = useRef<HTMLInputElement>(null);

  // Forms clear the passwords after a submit; the meter goes with them.
  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    const clear = () => setMeter(null);
    form.addEventListener("reset", clear);
    return () => form.removeEventListener("reset", clear);
  }, []);

  return (
    <FieldShell label={label} name={name} error={error} hint={hint}>
      <div className="relative">
        <input
          ref={input}
          id={name}
          name={name}
          type={shown ? "text" : "password"}
          aria-invalid={!!error}
          aria-describedby={error ? `${name}-error` : strength ? `${name}-strength` : undefined}
          className={`${control} h-11 pr-11`}
          onChange={(e) => {
            onChange?.(e);
            if (!strength) return;
            const form = e.currentTarget.form;
            const fromForm = personalFields.map((f) => {
              const el = form?.elements.namedItem(f);
              return el instanceof HTMLInputElement ? el.value : "";
            });
            const value = e.currentTarget.value;
            setMeter(value ? passwordStrength(value, [...personal, ...fromForm]) : null);
          }}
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
      {strength && meter && (
        <div id={`${name}-strength`} className="flex flex-col gap-1.5" aria-live="polite">
          <div className="flex items-center gap-3">
            <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={`h-1 transition-colors ${i <= meter.level ? BAR[meter.level] : "bg-line"}`} />
              ))}
            </div>
            <span className={`w-24 text-right text-[11px] whitespace-nowrap font-medium tracking-[0.12em] ${TEXT[meter.level]}`}>
              {STRENGTH_LABELS[meter.level]}
            </span>
          </div>
          <span className="text-xs text-muted">{meter.tip}</span>
        </div>
      )}
    </FieldShell>
  );
}

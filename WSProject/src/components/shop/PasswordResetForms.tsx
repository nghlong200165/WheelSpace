"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { requestPasswordResetAction, resetPasswordAction } from "@/server/actions/account";
import { INITIAL_FORM_STATE } from "@/lib/form-state";
import { MIN_PASSWORD_LENGTH } from "@/lib/schemas/user";
import { FormMessage, TextField, buttonPrimary } from "@/components/ui/fields";
import { PasswordField } from "@/components/ui/PasswordField";

// Submit through a transition so React does not reset the form when validation fails.
function submitWith(action: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };
}

export function ForgotPasswordForm({ defaultEmail }: { defaultEmail: string }) {
  const [state, formAction, pending] = useActionState(requestPasswordResetAction, INITIAL_FORM_STATE);
  return (
    <form onSubmit={submitWith(formAction)} className="flex flex-col gap-5">
      <TextField
        label="Email đăng ký"
        name="email"
        type="email"
        autoComplete="email"
        autoFocus
        defaultValue={defaultEmail}
        error={state.fieldErrors?.email}
      />
      <FormMessage ok={state.ok} message={state.message} />
      <button type="submit" disabled={pending} className={`${buttonPrimary} min-h-13 tracking-[0.12em]`}>
        {pending ? "ĐANG GỬI…" : state.ok ? "GỬI LẠI LINK" : "GỬI LINK ĐẶT LẠI"}
      </button>
    </form>
  );
}

export function ResetPasswordForm({ token, email, personal }: { token: string; email: string; personal: (string | null)[] }) {
  const [state, formAction, pending] = useActionState(resetPasswordAction, INITIAL_FORM_STATE);
  const errors = state.fieldErrors ?? {};
  return (
    <form onSubmit={submitWith(formAction)} className="flex flex-col gap-5">
      <input type="hidden" name="token" value={token} />
      {/* Lets password managers save the new password under the right account. */}
      <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
      <PasswordField
        label="Mật khẩu mới"
        name="newPassword"
        autoComplete="new-password"
        strength
        personal={personal}
        autoFocus
        error={errors.newPassword}
        hint={`Tối thiểu ${MIN_PASSWORD_LENGTH} ký tự. Các thiết bị khác sẽ bị đăng xuất.`}
      />
      <PasswordField label="Nhập lại mật khẩu mới" name="confirmPassword" autoComplete="new-password" error={errors.confirmPassword} />
      <FormMessage ok={state.ok} message={state.message} />
      <button type="submit" disabled={pending} className={`${buttonPrimary} min-h-13 tracking-[0.12em]`}>
        {pending ? "ĐANG LƯU…" : "ĐẶT MẬT KHẨU MỚI"}
      </button>
    </form>
  );
}

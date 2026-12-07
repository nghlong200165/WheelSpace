"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { changeOwnPasswordAction, renameSelfAction } from "@/server/actions/admins";
import { FormMessage, TextField, buttonPrimary } from "@/components/ui/fields";
import { PasswordField } from "@/components/ui/PasswordField";
import { INITIAL_FORM_STATE } from "@/lib/form-state";

// Submit through a transition so React does not reset the form when validation fails.
function submitWith(action: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };
}

export function AdminNameForm({ name }: { name: string }) {
  const [state, formAction, pending] = useActionState(renameSelfAction, INITIAL_FORM_STATE);
  return (
    <form onSubmit={submitWith(formAction)} className="flex flex-col gap-5">
      <TextField label="Họ tên" name="name" defaultValue={name} autoComplete="name" error={state.fieldErrors?.name} />
      <FormMessage ok={state.ok} message={state.message} />
      <button type="submit" disabled={pending} className={`${buttonPrimary} self-start`}>
        {pending ? "Đang lưu…" : "Lưu tên"}
      </button>
    </form>
  );
}

export function AdminPasswordForm({ email, name }: { email: string; name: string }) {
  const [state, formAction, pending] = useActionState(changeOwnPasswordAction, INITIAL_FORM_STATE);
  const errors = state.fieldErrors ?? {};
  return (
    <form onSubmit={submitWith(formAction)} className="flex flex-col gap-5">
      {/* Lets password managers save the new password under the right account. */}
      <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
      <PasswordField
        label="Mật khẩu hiện tại"
        name="currentPassword"
        autoComplete="current-password"
        error={errors.currentPassword}
      />
      <PasswordField
        label="Mật khẩu mới"
        name="newPassword"
        autoComplete="new-password"
        strength
        personal={[name, email]}
        hint="Tối thiểu 8 ký tự"
        error={errors.newPassword}
      />
      <PasswordField
        label="Nhập lại mật khẩu mới"
        name="confirmPassword"
        autoComplete="new-password"
        error={errors.confirmPassword}
      />
      <FormMessage ok={state.ok} message={state.message} />
      <button type="submit" disabled={pending} className={`${buttonPrimary} self-start`}>
        {pending ? "Đang đổi…" : "Đổi mật khẩu"}
      </button>
    </form>
  );
}

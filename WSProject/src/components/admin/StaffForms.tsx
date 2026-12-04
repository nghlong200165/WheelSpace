"use client";

import { startTransition, useActionState, useState, useTransition, type FormEvent } from "react";
import {
  createStaffAction,
  resetStaffPasswordAction,
  resetStaffTwoFactorAction,
  setStaffActiveAction,
  setStaffRoleAction,
  type TempPasswordState,
} from "@/server/actions/admins";
import { FormMessage, SelectField, TextField, buttonPrimary } from "@/components/ui/fields";
import { ADMIN_ROLES, ADMIN_ROLE_LABELS, type AdminDTO } from "@/lib/schemas/admin";

const ROLE_OPTIONS = ADMIN_ROLES.map((r) => ({ value: r, label: ADMIN_ROLE_LABELS[r] }));
const INITIAL: TempPasswordState = {};

// Shown once after creating an account or resetting a password: the owner passes it on.
function TempPassword({ password, email }: { password: string; email?: string }) {
  return (
    <div role="status" className="flex flex-col gap-2 border border-success bg-surface px-4 py-3 text-sm">
      <span>
        Mật khẩu tạm{email ? ` cho ${email}` : ""} (chỉ hiện 1 lần, gửi riêng cho nhân viên; lần đầu đăng nhập sẽ phải đổi):
      </span>
      <code className="self-start bg-ground px-2.5 py-1 text-base font-medium tracking-wider select-all">{password}</code>
    </div>
  );
}

export function CreateStaffForm() {
  const [state, formAction, pending] = useActionState(createStaffAction, INITIAL);
  const errors = state.fieldErrors ?? {};
  // Remount the inputs after a successful create so they start empty.
  const [formKey, setFormKey] = useState(0);

  // Submit through a transition so React does not reset the form when validation fails.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form key={formKey} onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-[1fr_1fr_180px]">
        <TextField label="Họ tên" name="name" autoComplete="off" error={errors.name} />
        <TextField label="Email đăng nhập" name="email" type="email" autoComplete="off" error={errors.email} />
        <SelectField label="Cấp" name="role" options={ROLE_OPTIONS} defaultValue="staff" error={errors.role} />
      </div>
      {state.tempPassword ? (
        <TempPassword password={state.tempPassword} email={state.email} />
      ) : (
        <FormMessage ok={state.ok} message={state.message} />
      )}
      <div className="flex gap-3">
        <button type="submit" disabled={pending} className={buttonPrimary}>
          {pending ? "Đang tạo…" : "Tạo tài khoản"}
        </button>
        {state.tempPassword && (
          <button type="button" onClick={() => setFormKey((k) => k + 1)} className="text-[13px] underline">
            Thêm người khác
          </button>
        )}
      </div>
    </form>
  );
}

// Per-row controls for another admin account. The owner can't change their own row (the server
// refuses too), so `isSelf` just hides the controls.
export function StaffRowActions({ admin, isSelf }: { admin: AdminDTO; isSelf: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [temp, setTemp] = useState<string | null>(null);

  if (isSelf) return <span className="text-xs text-muted">(bạn)</span>;

  const run = (fn: () => Promise<TempPasswordState>) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (!res.ok) setError(res.message ?? "Có lỗi xảy ra.");
      if (res.tempPassword) setTemp(res.tempPassword);
    });

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2 text-[13px]">
        <label className="flex items-center gap-2">
          <span className="sr-only">Cấp của {admin.name}</span>
          <select
            defaultValue={admin.role}
            disabled={pending}
            onChange={(e) => run(() => setStaffRoleAction(admin.id, e.target.value))}
            className="h-9 border border-line bg-surface px-2 text-[13px]"
          >
            {ROLE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (!admin.isActive || confirm(`Khóa tài khoản "${admin.name}"? Người này sẽ bị đăng xuất ngay.`)) {
              run(() => setStaffActiveAction(admin.id, !admin.isActive));
            }
          }}
          className="cursor-pointer underline disabled:opacity-50"
        >
          {admin.isActive ? "Khóa" : "Mở khóa"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (confirm(`Cấp mật khẩu tạm mới cho "${admin.name}"? Mật khẩu cũ hết hiệu lực và người này bị đăng xuất.`)) {
              run(() => resetStaffPasswordAction(admin.id));
            }
          }}
          className="cursor-pointer underline disabled:opacity-50"
        >
          Cấp mật khẩu tạm
        </button>
        {admin.twoFactorEnabled && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (
                confirm(
                  `Đặt lại bảo mật 2 lớp cho "${admin.name}"? Dùng khi người này mất điện thoại và hết mã dự phòng. Người này bị đăng xuất và lần đăng nhập tới phải quét mã QR mới.`,
                )
              ) {
                run(() => resetStaffTwoFactorAction(admin.id));
              }
            }}
            className="cursor-pointer underline disabled:opacity-50"
          >
            Đặt lại 2 lớp
          </button>
        )}
      </div>
      {error && <span className="text-xs text-accent">{error}</span>}
      {temp && (
        <span className="flex items-center gap-2 text-xs text-muted">
          Mật khẩu tạm (chỉ hiện 1 lần):
          <code className="bg-ground px-2 py-1 text-sm font-medium tracking-wider text-ink select-all">{temp}</code>
        </span>
      )}
    </div>
  );
}

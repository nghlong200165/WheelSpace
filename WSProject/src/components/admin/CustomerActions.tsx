"use client";

import { useState, useTransition } from "react";
import { deleteCustomerAction, setCustomerBlockedAction } from "@/server/actions/customers";
import type { FormState } from "@/lib/form-state";

// Block/unblock and delete for one customer row (owner only).
export function CustomerActions({ id, name, blocked }: { id: string; name: string; blocked: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (fn: () => Promise<FormState>) =>
    startTransition(async () => {
      setError(null);
      const res = await fn();
      if (!res.ok) setError(res.message ?? "Có lỗi xảy ra.");
    });

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-4 text-[13px]">
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (
              blocked ||
              confirm(`Khóa tài khoản "${name}"?\nKhách bị đăng xuất ngay và không đăng nhập được nữa (vẫn mua hàng không cần tài khoản được).`)
            ) {
              run(() => setCustomerBlockedAction(id, !blocked));
            }
          }}
          className="cursor-pointer underline disabled:opacity-50"
        >
          {blocked ? "Mở khóa" : "Khóa"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (
              confirm(
                `XÓA VĨNH VIỄN tài khoản "${name}"?\nXóa tên, SĐT, email, địa chỉ, danh sách yêu thích. Đơn hàng cũ vẫn giữ nhưng không còn gắn với tài khoản.\nKhông hoàn tác được.`,
              )
            ) {
              run(() => deleteCustomerAction(id));
            }
          }}
          className="cursor-pointer text-accent underline disabled:opacity-50"
        >
          Xóa
        </button>
      </div>
      {error && <span className="text-xs text-accent">{error}</span>}
    </div>
  );
}

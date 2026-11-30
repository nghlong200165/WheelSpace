"use client";

import { startTransition, useActionState, useState, useTransition, type FormEvent } from "react";
import {
  advanceOrderAction,
  cancelOrderAction,
  saveOrderNoteAction,
  setOrderPaidAction,
  undoOrderAction,
} from "@/server/actions/adminOrders";
import { FormMessage, TextAreaField, buttonPrimary, buttonSecondary } from "@/components/ui/fields";
import { INITIAL_FORM_STATE, type FormState } from "@/lib/form-state";
import { ORDER_NEXT_ACTION, ORDER_STATUS_LABELS, type OrderStatus, type PaymentStatus } from "@/lib/schemas/order";

// Submit through a transition so React does not reset the form when validation fails.
function submitWith(action: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };
}

// Step buttons for one order: next step, undo one step, cancel (with a reason), paid toggle.
// Every call carries the status shown on screen; the server refuses it if the order moved since.
export function OrderActions({
  code,
  status,
  paymentStatus,
  canUndo,
}: {
  code: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  canUndo: boolean;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelState, cancelAction, cancelPending] = useActionState(cancelOrderAction, INITIAL_FORM_STATE);

  const run = (fn: () => Promise<FormState>) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (!res.ok) setError(res.message ?? "Có lỗi xảy ra.");
    });

  const next = ORDER_NEXT_ACTION[status];
  const canCancel = status !== "completed" && status !== "cancelled";
  const paid = paymentStatus === "paid";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-3">
        {next && (
          <button type="button" disabled={pending} onClick={() => run(() => advanceOrderAction(code, status))} className={buttonPrimary}>
            {pending ? "Đang lưu…" : `${next} →`}
          </button>
        )}
        {canUndo && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (confirm(`Hoàn tác bước "${ORDER_STATUS_LABELS[status]}"? Đơn quay về bước trước.`)) {
                run(() => undoOrderAction(code, status));
              }
            }}
            className={buttonSecondary}
          >
            ↶ Hoàn tác
          </button>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => setOrderPaidAction(code, !paid))}
          className={buttonSecondary}
        >
          {paid ? "Bỏ đánh dấu đã thu tiền" : "Đánh dấu đã thu tiền"}
        </button>
      </div>
      {error && <FormMessage message={error} />}

      {canCancel &&
        (cancelling ? (
          <form onSubmit={submitWith(cancelAction)} className="flex flex-col gap-4 border border-accent/40 p-5">
            <input type="hidden" name="code" value={code} />
            <input type="hidden" name="from" value={status} />
            <TextAreaField
              label="Lý do hủy (khách không thấy; ghi vào lịch sử đơn)"
              name="reason"
              rows={2}
              placeholder="VD: Khách đổi ý, hết hàng, không liên lạc được…"
              error={cancelState.fieldErrors?.reason}
            />
            <FormMessage ok={cancelState.ok} message={cancelState.message} />
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={cancelPending}
                className="inline-flex min-h-11 items-center justify-center bg-accent px-5 text-[13px] tracking-wider text-white hover:text-white disabled:opacity-50"
              >
                {cancelPending ? "Đang hủy…" : "Xác nhận hủy đơn"}
              </button>
              <button type="button" onClick={() => setCancelling(false)} className={buttonSecondary}>
                Không hủy
              </button>
            </div>
          </form>
        ) : (
          <button type="button" onClick={() => setCancelling(true)} className="self-start text-[13px] text-accent underline">
            Hủy đơn…
          </button>
        ))}
    </div>
  );
}

export function OrderNoteForm({ code, note }: { code: string; note: string }) {
  const [state, formAction, pending] = useActionState(saveOrderNoteAction, INITIAL_FORM_STATE);
  return (
    <form onSubmit={submitWith(formAction)} className="flex flex-col gap-4">
      <input type="hidden" name="code" value={code} />
      <TextAreaField label="Ghi chú nội bộ (khách không thấy)" name="note" rows={3} defaultValue={note} />
      <FormMessage ok={state.ok} message={state.message} />
      <button type="submit" disabled={pending} className={`${buttonSecondary} self-start`}>
        {pending ? "Đang lưu…" : "Lưu ghi chú"}
      </button>
    </form>
  );
}

export function CopyButton({ text, label = "Sao chép" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="cursor-pointer text-[13px] underline"
    >
      {copied ? "Đã sao chép ✓" : label}
    </button>
  );
}

"use client";

import { useState, useTransition } from "react";
import { setShippingFeeAction } from "@/server/actions/settings";
import { buttonPrimary, buttonSecondary } from "@/components/ui/fields";
import { formatVnd } from "@/lib/format";
import { PROVINCES } from "@/lib/provinces";
import type { ShippingFees } from "@/lib/shipping";

// Pick a province to see its fee; "Sửa" opens an input, and nothing is saved until "Xác nhận".
// Lives inside the settings <form> but saves on its own (buttons, not a nested form).
export function ShippingFeesEditor({ fees }: { fees: ShippingFees }) {
  const [province, setProvince] = useState<string>(PROVINCES[0]);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const current = fees[province];

  function pick(next: string) {
    setProvince(next);
    setEditing(false);
    setMessage(null);
  }

  function confirm() {
    start(async () => {
      const res = await setShippingFeeAction(province, draft);
      setMessage({ ok: !!res.ok, text: res.message ?? "" });
      if (res.ok) setEditing(false);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex min-w-60 flex-col gap-2">
          <label htmlFor="shipProvince" className="text-[13px]">
            Tỉnh / Thành phố
          </label>
          <select
            id="shipProvince"
            value={province}
            onChange={(e) => pick(e.target.value)}
            className="h-11 w-full border border-line bg-surface px-3 text-sm outline-none focus:border-ink"
          >
            {PROVINCES.map((p) => (
              <option key={p} value={p}>
                {p} · {formatVnd(fees[p])}
              </option>
            ))}
          </select>
        </div>

        {editing ? (
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-2">
              <label htmlFor="shipFee" className="text-[13px]">
                Phí mới (₫)
              </label>
              <input
                id="shipFee"
                inputMode="numeric"
                autoFocus
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  // Enter would submit the surrounding settings form.
                  if (e.key === "Enter") {
                    e.preventDefault();
                    confirm();
                  }
                }}
                className="h-11 w-40 border border-line bg-surface px-3.5 text-sm tabular-nums outline-none focus:border-ink"
              />
            </div>
            <button type="button" disabled={pending} onClick={confirm} className={buttonPrimary}>
              {pending ? "Đang lưu…" : "Xác nhận"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setEditing(false);
                setMessage(null);
              }}
              className={buttonSecondary}
            >
              Hủy
            </button>
          </div>
        ) : (
          <div className="flex items-end gap-4">
            <div className="flex flex-col gap-2">
              <span className="text-[13px] text-muted">Phí hiện tại</span>
              <span className="flex h-11 items-center text-lg tabular-nums">{formatVnd(current)}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setDraft(String(current));
                setEditing(true);
                setMessage(null);
              }}
              className={buttonSecondary}
            >
              Sửa
            </button>
          </div>
        )}
      </div>
      {message?.text && (
        <p role={message.ok ? "status" : "alert"} className={`text-[13px] ${message.ok ? "text-success" : "text-accent"}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}

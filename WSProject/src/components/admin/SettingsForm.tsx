"use client";

import Image from "next/image";
import { startTransition, useActionState, type FormEvent } from "react";
import { saveSettingsAction } from "@/server/actions/settings";
import { INITIAL_FORM_STATE } from "@/lib/form-state";
import type { SettingsDTO } from "@/lib/schemas/settings";
import { CheckboxField, FormMessage, Panel, TextField, buttonPrimary } from "@/components/ui/fields";
import { ShippingFeesEditor } from "./ShippingFeesEditor";

export function SettingsForm({ settings }: { settings: SettingsDTO }) {
  const [state, formAction, pending] = useActionState(saveSettingsAction, INITIAL_FORM_STATE);
  const errors = state.fieldErrors ?? {};

  // Submit through a transition so React does not reset the form when validation fails.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] font-normal">Cài đặt cửa hàng</h1>
        <button type="submit" disabled={pending} className={buttonPrimary}>
          {pending ? "Đang lưu…" : "Lưu cài đặt"}
        </button>
      </div>

      <FormMessage ok={state.ok} message={state.message} />

      <Panel title="VẬN CHUYỂN">
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Phí ship theo tỉnh / thành</span>
          <span className="text-xs text-muted">Chọn tỉnh để xem phí, bấm Sửa rồi Xác nhận để lưu (lưu ngay, không cần bấm Lưu cài đặt).</span>
        </div>
        <ShippingFeesEditor fees={settings.shippingFees} />
        <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5 border-t border-line-soft pt-5">
          <TextField
            label="Miễn phí ship cho đơn từ (₫)"
            name="freeShippingThreshold"
            inputMode="numeric"
            defaultValue={settings.freeShippingThreshold ?? ""}
            placeholder="Để trống nếu không áp dụng"
            error={errors.freeShippingThreshold}
          />
        </div>
      </Panel>

      <Panel title="LIÊN HỆ & NHẮN TIN">
        <TextField
          label="Link Messenger / Facebook page"
          name="messengerUrl"
          type="url"
          defaultValue={settings.messengerUrl}
          placeholder="https://m.me/ten-page"
          hint='Dùng cho nút chat nổi và nút "Nhắn tin để order".'
          error={errors.messengerUrl}
        />
        <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5">
          <TextField label="Số điện thoại" name="contactPhone" type="tel" defaultValue={settings.contactPhone} error={errors.contactPhone} />
          <TextField label="Email" name="contactEmail" type="email" defaultValue={settings.contactEmail} error={errors.contactEmail} />
          <TextField
            label="Số Zalo"
            name="zaloPhone"
            type="tel"
            defaultValue={settings.zaloPhone}
            placeholder="0981 313 142"
            hint='Hiện ở mục "Nhắn shop" cuối trang.'
            error={errors.zaloPhone}
          />
          <TextField
            label="Tài khoản Instagram"
            name="instagramUsername"
            defaultValue={settings.instagramUsername}
            placeholder="ten_tai_khoan"
            hint="Tên hoặc link trang Instagram, để khách bấm nhắn tin."
            error={errors.instagramUsername}
          />
        </div>
      </Panel>

      <Panel title="THANH TOÁN">
        <div className="flex flex-col gap-1 border-b border-line-soft pb-4">
          <CheckboxField label="COD: thanh toán khi nhận hàng" name="codEnabled" defaultChecked={settings.codEnabled} />
        </div>
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <CheckboxField label="Chuyển khoản qua mã QR" name="transferEnabled" defaultChecked={settings.transferEnabled} />
            <span className="text-xs text-muted">
              Khách quét mã QR để chuyển khoản, nội dung là mã đơn. Nhân viên kiểm tra tài khoản rồi bấm &quot;Đánh dấu đã thu
              tiền&quot; trong đơn hàng.
            </span>
          </div>
          <div className="flex flex-wrap items-start gap-6">
            <div className="flex w-40 flex-col gap-2">
              <span className="text-[13px]">Ảnh QR ngân hàng</span>
              <div className="relative aspect-square w-40 overflow-hidden border border-line bg-ground">
                {settings.bankQrImage ? (
                  <Image src={settings.bankQrImage} alt="QR ngân hàng hiện tại" fill sizes="160px" className="object-contain" />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center px-3 text-center text-xs text-muted">
                    Chưa có ảnh QR
                  </span>
                )}
              </div>
            </div>
            <div className="flex min-w-60 flex-1 flex-col gap-4">
              <div className="flex flex-col gap-2">
                <label htmlFor="bankQr" className="text-[13px]">
                  {settings.bankQrImage ? "Thay ảnh QR" : "Tải ảnh QR lên"}
                </label>
                <input
                  id="bankQr"
                  name="bankQr"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-invalid={!!errors.bankQr}
                  className="text-sm file:mr-3 file:cursor-pointer file:border file:border-line file:bg-surface file:px-3 file:py-2 file:text-[13px]"
                />
                {errors.bankQr ? (
                  <span className="text-xs text-accent">{errors.bankQr}</span>
                ) : (
                  <span className="text-xs text-muted">Ảnh QR tải từ app ngân hàng (JPG, PNG, WEBP, tối đa 8MB).</span>
                )}
              </div>
              {settings.bankQrImage && <CheckboxField label="Xóa ảnh QR hiện tại" name="removeBankQr" />}
            </div>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-5">
            <TextField label="Ngân hàng" name="bankName" defaultValue={settings.bankName} placeholder="VD: Vietcombank" error={errors.bankName} />
            <TextField
              label="Số tài khoản"
              name="bankAccountNumber"
              inputMode="numeric"
              defaultValue={settings.bankAccountNumber}
              error={errors.bankAccountNumber}
            />
            <TextField
              label="Chủ tài khoản"
              name="bankAccountName"
              defaultValue={settings.bankAccountName}
              placeholder="VD: NGUYEN VAN A"
              error={errors.bankAccountName}
            />
          </div>
        </div>
      </Panel>
    </form>
  );
}

"use client";

import Link from "next/link";
import { startTransition, useActionState, type FormEvent } from "react";
import { saveAboutAction } from "@/server/actions/settings";
import { INITIAL_FORM_STATE } from "@/lib/form-state";
import { MAX_ABOUT_IMAGES, type AboutDTO } from "@/lib/schemas/about";
import { FormMessage, Panel, TextAreaField, TextField, buttonPrimary } from "@/components/ui/fields";
import { ImagePicker } from "./ImagePicker";

export function AboutForm({ about }: { about: AboutDTO }) {
  const [state, formAction, pending] = useActionState(saveAboutAction, INITIAL_FORM_STATE);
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
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[28px] font-normal">Giới thiệu shop</h1>
          <span className="text-[13px] text-muted">
            Trang{" "}
            <Link href="/about" target="_blank" className="underline">
              /about
            </Link>{" "}
            trên cửa hàng. Ô nào để trống sẽ không hiện.
          </span>
        </div>
        <button type="submit" disabled={pending} className={buttonPrimary}>
          {pending ? "Đang lưu…" : "Lưu"}
        </button>
      </div>

      <FormMessage ok={state.ok} message={state.message} />

      <Panel title="GIỚI THIỆU">
        <TextAreaField
          label="Đoạn giới thiệu"
          name="intro"
          rows={8}
          defaultValue={about.intro}
          placeholder="WheelSpace bắt đầu từ…"
          hint="Xuống dòng để sang đoạn mới."
          error={errors.intro}
        />
      </Panel>

      <Panel title="ẢNH SHOP">
        <ImagePicker initial={about.images} max={MAX_ABOUT_IMAGES} error={errors.images} />
      </Panel>

      <Panel title="CỬA HÀNG">
        <TextField
          label="Địa chỉ"
          name="address"
          defaultValue={about.address}
          placeholder="Số nhà, đường, phường/xã, tỉnh/thành"
          error={errors.address}
        />
        <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5">
          <TextField
            label="Giờ mở cửa"
            name="openingHours"
            defaultValue={about.openingHours}
            placeholder="9:00–21:00 mỗi ngày"
            error={errors.openingHours}
          />
          <TextField
            label="Link Google Maps"
            name="mapUrl"
            type="url"
            defaultValue={about.mapUrl}
            placeholder="https://maps.app.goo.gl/…"
            hint='Google Maps → Chia sẻ → Sao chép đường liên kết.'
            error={errors.mapUrl}
          />
        </div>
        <p className="text-xs text-muted">Số điện thoại, email và Messenger lấy từ trang Cài đặt.</p>
      </Panel>

      <Panel title="THÔNG TIN NGƯỜI BÁN">
        <p className="text-xs leading-relaxed text-muted">
          Hiện ở cuối mọi trang, cùng địa chỉ ở trên và điện thoại, email ở Cài đặt. Luật thương mại điện tử yêu cầu web
          bán hàng công khai người bán, mã số thuế, địa chỉ, điện thoại và email.
        </p>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5">
          <TextField
            label="Họ tên người bán / người đại diện"
            name="ownerName"
            defaultValue={about.ownerName}
            placeholder="Nguyễn Văn A"
            error={errors.ownerName}
          />
          <TextField
            label="Tên hộ kinh doanh / công ty (nếu có)"
            name="businessName"
            defaultValue={about.businessName}
            placeholder="Hộ kinh doanh WheelSpace"
            error={errors.businessName}
          />
          <TextField
            label="Mã số thuế cá nhân / hộ kinh doanh"
            name="taxCode"
            inputMode="numeric"
            defaultValue={about.taxCode}
            error={errors.taxCode}
          />
        </div>
      </Panel>
    </form>
  );
}

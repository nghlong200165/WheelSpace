"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { saveProductAction } from "@/server/actions/products";
import { BRANDS } from "@/lib/brands";
import { INITIAL_FORM_STATE } from "@/lib/form-state";
import {
  CONDITIONS,
  CONDITION_LABELS,
  MAX_PRODUCT_IMAGES,
  RARITIES,
  RARITY_LABELS,
  type Condition,
  type ProductDTO,
  type Rarity,
} from "@/lib/schemas/product";
import { guessMgtNumber, normalizeMgtNumber, productSku } from "@/lib/sku";
import {
  CheckboxField,
  FormMessage,
  Panel,
  SelectField,
  TextAreaField,
  TextField,
  buttonPrimary,
  buttonSecondary,
} from "@/components/ui/fields";
import { ImagePicker } from "./ImagePicker";

const BRAND_OPTIONS = [{ value: "", label: "Chọn hãng xe" }, ...BRANDS.map((b) => ({ value: b, label: b }))];

export function ProductForm({ product }: { product?: ProductDTO }) {
  const [state, formAction, pending] = useActionState(saveProductAction, INITIAL_FORM_STATE);
  const errors = state.fieldErrors ?? {};

  // Live SKU preview: Mini GT number + rarity + condition (src/lib/sku.ts).
  const [mgtInput, setMgtInput] = useState(product ? product.mgtNumber || guessMgtNumber(product.code) : "");
  const [rarity, setRarity] = useState<Rarity>(product?.rarity ?? "normal");
  const [condition, setCondition] = useState<Condition>(product?.condition ?? "new");
  const mgtNumber = normalizeMgtNumber(mgtInput);
  const sku = mgtNumber ? productSku(mgtNumber, rarity, condition) : null;
  const skuHint = sku ? (
    <>
      SKU: <strong className="font-medium text-ink">{sku}</strong>
      {product && product.code !== sku && <> (mã cũ {product.code}, link sản phẩm sẽ đổi)</>}
    </>
  ) : product && !product.mgtNumber && !mgtInput.trim() ? (
    `Để trống thì giữ mã cũ ${product.code}. Số in trên hộp, SKU tự tạo theo độ hiếm và tình trạng.`
  ) : (
    "Số in trên hộp. SKU tự tạo theo độ hiếm và tình trạng."
  );

  // Submit through a transition so React does not reset the form when validation fails.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {product && <input type="hidden" name="id" value={product.id} />}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <Link href="/admin/products" className="text-[13px] text-muted">
            ← Sản phẩm
          </Link>
          <h1 className="text-[28px] font-normal">{product ? "Sửa sản phẩm" : "Thêm sản phẩm"}</h1>
        </div>
        <div className="flex gap-3">
          <Link href="/admin/products" className={buttonSecondary}>
            Hủy
          </Link>
          <button type="submit" disabled={pending} className={buttonPrimary}>
            {pending ? "Đang lưu…" : "Lưu sản phẩm"}
          </button>
        </div>
      </div>

      <FormMessage ok={state.ok} message={state.message} />

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-6">
          <Panel title="THÔNG TIN">
            <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-5">
              <div className="flex flex-col gap-1.5">
                <TextField
                  label="Số Mini GT *"
                  name="mgtNumber"
                  value={mgtInput}
                  onChange={(e) => setMgtInput(e.target.value)}
                  placeholder="VD: 512 hoặc MGT00512-L"
                  autoComplete="off"
                  error={errors.mgtNumber}
                  hint={skuHint}
                />
                {errors.mgtNumber && sku && (
                  <Link href={`/admin/products?q=${encodeURIComponent(sku)}`} className="text-xs underline">
                    Xem sản phẩm {sku} →
                  </Link>
                )}
              </div>
              <TextField
                label="Giá (₫) *"
                name="price"
                inputMode="numeric"
                defaultValue={product?.price}
                placeholder="350000"
                error={errors.price}
              />
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-[2fr_1fr]">
              <TextField label="Tên sản phẩm *" name="name" defaultValue={product?.name} error={errors.name} />
              <SelectField
                label="Hãng xe *"
                name="brand"
                defaultValue={product?.brand ?? ""}
                options={BRAND_OPTIONS}
                error={errors.brand}
                hint="Thiếu hãng? Thêm vào src/lib/brands.ts"
              />
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-5">
              <SelectField
                label="Độ hiếm"
                name="rarity"
                value={rarity}
                onChange={(e) => setRarity(e.target.value as Rarity)}
                options={RARITIES.map((r) => ({ value: r, label: RARITY_LABELS[r] }))}
                error={errors.rarity}
              />
              <SelectField
                label="Tình trạng"
                name="condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value as Condition)}
                options={CONDITIONS.map((c) => ({ value: c, label: CONDITION_LABELS[c] }))}
                error={errors.condition}
              />
              <TextField
                label="Số lượng tồn *"
                name="stock"
                type="number"
                min={0}
                defaultValue={product?.stock ?? 1}
                error={errors.stock}
              />
            </div>
            <TextAreaField
              label="Ghi chú tình trạng"
              name="conditionNote"
              rows={3}
              defaultValue={product?.conditionNote}
              placeholder="Ví dụ: hộp móp nhẹ góc trái, blister nguyên"
              error={errors.conditionNote}
            />
            <TextAreaField label="Mô tả" name="description" rows={4} defaultValue={product?.description} error={errors.description} />
          </Panel>

          <Panel title="ẢNH SẢN PHẨM">
            <ImagePicker initial={product?.images ?? []} max={MAX_PRODUCT_IMAGES} error={errors.images} />
          </Panel>
        </div>

        <aside className="flex w-full flex-col gap-4 bg-surface p-7 md:max-w-80 md:flex-[1_1_260px]">
          <h2 className="text-xs font-medium tracking-eyebrow">HIỂN THỊ</h2>
          <CheckboxField label="Hiện trên cửa hàng" name="isVisible" defaultChecked={product?.isVisible ?? true} />
          <CheckboxField label='Hiện ở mục "Mới về"' name="isNewArrival" defaultChecked={product?.isNewArrival ?? false} />
          <CheckboxField label="Hiện trên banner trang chủ" name="isFeatured" defaultChecked={product?.isFeatured ?? false} />
          <p className="text-xs leading-relaxed text-muted">
            Banner dùng ảnh đại diện (ảnh đầu tiên) và chỉ hiện khi sản phẩm có ảnh. Chưa tick mẫu nào thì banner tự lấy các mẫu
            &quot;Mới về&quot;.
          </p>
          <p className="text-xs leading-relaxed text-muted">
            Khi tồn kho về 0, trang sản phẩm tự đổi nút &quot;Mua&quot; thành &quot;Nhắn tin để order&quot;.
          </p>
        </aside>
      </div>
    </form>
  );
}

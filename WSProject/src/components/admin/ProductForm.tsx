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
  PACKAGINGS,
  PACKAGING_HINTS,
  PACKAGING_LABELS,
  type Packaging,
  RARITIES,
  RARITY_LABELS,
  type Condition,
  type ProductDTO,
  type Rarity,
} from "@/lib/schemas/product";
import { etaLabel, joinEta, splitEta } from "@/lib/preorder";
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

const PERIOD_OPTIONS = [
  { value: "", label: "Chưa có lịch" },
  ...Array.from({ length: 12 }, (_, i) => ({ value: `M${i + 1}`, label: `Tháng ${i + 1}` })),
  ...[1, 2, 3, 4].map((q) => ({ value: `Q${q}`, label: `Quý ${q}` })),
];

// This year and the next two, plus the saved year if it is older.
function yearOptions(saved: string) {
  const now = new Date().getFullYear();
  const years = [now, now + 1, now + 2].map(String);
  if (saved && !years.includes(saved)) years.unshift(saved);
  return years.map((y) => ({ value: y, label: y }));
}

export function ProductForm({ product }: { product?: ProductDTO }) {
  const [state, formAction, pending] = useActionState(saveProductAction, INITIAL_FORM_STATE);
  const errors = state.fieldErrors ?? {};

  // Live SKU preview: Mini GT number + rarity + condition (src/lib/sku.ts).
  const [mgtInput, setMgtInput] = useState(product ? product.mgtNumber || guessMgtNumber(product.code) : "");
  const [rarity, setRarity] = useState<Rarity>(product?.rarity ?? "normal");
  const [condition, setCondition] = useState<Condition>(product?.condition ?? "new");
  // Pre-order section: the release date pickers only show while ticked.
  const [preorder, setPreorder] = useState(product?.isPreorder ?? false);
  const savedEta = splitEta(product?.preorderEta ?? "");
  const [etaYear, setEtaYear] = useState(savedEta.year || String(new Date().getFullYear()));
  const [etaPeriod, setEtaPeriod] = useState(savedEta.period);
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

          <Panel title="PHIÊN BẢN ĐÓNG GÓI">
            <VariantFields product={product} preorder={preorder} errors={errors} />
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

          <h2 className="mt-4 border-t border-line pt-6 text-xs font-medium tracking-eyebrow">PRE-ORDER</h2>
          <CheckboxField label="Hàng chưa về (nhận đặt trước)" name="isPreorder" defaultChecked={preorder} onChange={setPreorder} />
          {preorder && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <SelectField label="Năm về" name="etaYear" value={etaYear} onChange={(e) => setEtaYear(e.target.value)} options={yearOptions(savedEta.year)} />
                <SelectField
                  label="Tháng / quý"
                  name="etaPeriod"
                  value={etaPeriod}
                  onChange={(e) => setEtaPeriod(e.target.value)}
                  options={PERIOD_OPTIONS}
                  error={errors.preorderEta}
                />
              </div>
              <p className="text-xs leading-relaxed text-muted">
                Khách thấy: &quot;Dự kiến về: {etaLabel(joinEta(etaYear, etaPeriod))}&quot;. Đủ suất thì chọn &quot;Ngừng nhận&quot; ở
                ô bên trái. Hàng về thì bỏ tick ô này.
              </p>
            </>
          )}
        </aside>
      </div>
    </form>
  );
}

// Box and Card, each switched on with its own price and stock count (decision 2026-12-09). Orders take
// from the count of the version bought; cancelling gives it back. A Mini GT model usually comes in
// both, so a new product starts with Box and Card on; untick the one it does not have.
function VariantFields({
  product,
  preorder,
  errors,
}: {
  product?: ProductDTO;
  preorder: boolean;
  errors: Record<string, string>;
}) {
  const saved = (kind: Packaging) => product?.variants.find((v) => v.kind === kind);
  const [enabled, setEnabled] = useState<Record<Packaging, boolean>>({
    box: product ? !!saved("box") : true,
    card: product ? !!saved("card") : true,
  });
  // Errors come back as "variants.<index>.price", the index counting only the versions switched on.
  const index = (kind: Packaging) => PACKAGINGS.filter((k) => enabled[k]).indexOf(kind);
  const errorFor = (kind: Packaging) => errors[`variants.${index(kind)}.price`];
  const stockErrorFor = (kind: Packaging) => errors[`variants.${index(kind)}.stock`];

  return (
    <div className="flex flex-col gap-4">
      {PACKAGINGS.map((kind) => (
        <div key={kind} className="flex flex-col gap-4 border border-line-soft p-4 sm:flex-row sm:items-start">
          <label className="flex min-w-40 cursor-pointer items-center gap-3 pt-2 text-sm">
            <input
              type="checkbox"
              name={`${kind}Enabled`}
              checked={enabled[kind]}
              onChange={(e) => setEnabled((prev) => ({ ...prev, [kind]: e.target.checked }))}
              className="size-5 accent-ink"
            />
            <span className="flex flex-col">
              <span className="font-medium">{PACKAGING_LABELS[kind]}</span>
              <span className="text-xs text-muted">{PACKAGING_HINTS[kind]}</span>
            </span>
          </label>
          {enabled[kind] && (
            <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                label="Giá (₫) *"
                name={`${kind}Price`}
                inputMode="numeric"
                defaultValue={saved(kind)?.price ?? (kind === "box" ? undefined : product?.price)}
                placeholder="350000"
                error={errorFor(kind)}
              />
              <TextField
                label={preorder ? "Số suất pre-order *" : "Số lượng tồn *"}
                name={`${kind}Stock`}
                type="number"
                min={0}
                defaultValue={saved(kind)?.stock ?? (product ? 0 : 1)}
                error={stockErrorFor(kind)}
              />
            </div>
          )}
        </div>
      ))}
      {errors.variants && <span className="text-xs text-accent">{errors.variants}</span>}
      <p className="text-xs leading-relaxed text-muted">
        Có cả hai thì khách chọn Box / Card ở trang sản phẩm, thẻ sản phẩm ghi &quot;từ&quot; giá thấp hơn. Đặt hàng tự trừ số lượng
        của bản được mua, hủy đơn tự cộng lại. Bản nào về 0 thì trang sản phẩm đổi sang &quot;Nhắn tin để order&quot;.
      </p>
    </div>
  );
}

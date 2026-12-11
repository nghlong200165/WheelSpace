import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { RoadLoader } from "@/components/motion/MiniCar";
import { AdminEditProductLink } from "@/components/shop/AdminBar";
import { VariantBuy } from "@/components/shop/VariantBuy";
import { PreorderBadge, ProductCard, RarityBadge } from "@/components/shop/ProductCard";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { WishlistButton } from "@/components/shop/WishlistButton";
import { WishlistSlot } from "@/components/shop/WishlistSlot";
import { ChatIcon } from "@/components/shop/icons";
import { getProductBySlug, getRelatedProducts, getStoreSettings } from "@/server/queries/storefront";
import { formatVnd } from "@/lib/format";
import { etaLabel } from "@/lib/preorder";
import { productHref, productSlug } from "@/lib/slug";
import { CONDITION_LABELS, PACKAGING_HINTS, PACKAGING_LABELS, RARITY_LABELS, type ProductDTO } from "@/lib/schemas/product";

// Old ids and outdated slugs (product renamed) move permanently to the current slug.
async function loadProduct(params: PageProps<"/products/[slug]">["params"]) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (product && productSlug(product) !== slug) permanentRedirect(productHref(product));
  return product;
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const product = await loadProduct(params);
  if (!product) return { title: "Không tìm thấy sản phẩm" };
  const description = `${product.brand} · ${product.code} · ${CONDITION_LABELS[product.condition]} · ${formatVnd(product.price)}${
    product.isPreorder ? ` · Pre-order, dự kiến về ${etaLabel(product.preorderEta)}` : !product.inStock ? " · Nhận order" : ""
  }`;
  return {
    title: `${product.name} · ${product.code}`,
    description,
    alternates: { canonical: productHref(product) },
    openGraph: {
      title: product.name,
      description,
      type: "website",
      images: product.images[0] ? [{ url: product.images[0], alt: product.name }] : undefined,
    },
  };
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <div className="mx-auto flex w-full max-w-page flex-col px-4 pt-6 sm:px-8 sm:pt-8">
      {/* The slug comes from the URL, which is only known at request time. */}
      <Suspense fallback={<ProductSkeleton />}>
        <ProductDetail params={params} />
      </Suspense>
    </div>
  );
}

async function ProductDetail({ params }: { params: PageProps<"/products/[slug]">["params"] }) {
  const product = await loadProduct(params);
  if (!product) notFound();
  const href = productHref(product);
  const [related, settings] = await Promise.all([getRelatedProducts(product, 4), getStoreSettings()]);
  const eta = etaLabel(product.preorderEta);

  return (
    <>
      <nav aria-label="Breadcrumb" className="flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted">
        <Link href="/" className="hover:text-ink">
          Trang chủ
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/products" className="hover:text-ink">
          Sản phẩm
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={`/products?brand=${encodeURIComponent(product.brand)}`} className="hover:text-ink">
          {product.brand}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink" aria-current="page">
          {product.name}
        </span>
      </nav>
      <Suspense>
        <div className="flex pt-4 empty:hidden">
          <AdminEditProductLink productId={product.id} />
        </div>
      </Suspense>

      <section className="flex flex-col gap-10 pt-8 lg:flex-row lg:items-start lg:gap-16">
        {/* The gallery stays in view (below the sticky header) while the details scroll past. */}
        <div className="min-w-0 lg:sticky lg:top-28 lg:flex-[1.15]">
          <ProductGallery images={product.images} name={product.name} />
        </div>

        <div className="flex min-w-0 flex-col gap-7 lg:flex-1">
          <div className="flex flex-col gap-3.5">
            <div className="flex flex-wrap gap-2">
              <RarityBadge rarity={product.rarity} />
              {product.isPreorder && <PreorderBadge product={product} />}
              <span className="border border-ink px-2.5 py-0.75 text-tag tracking-eyebrow">
                {CONDITION_LABELS[product.condition].toUpperCase()}
              </span>
            </div>
            <span className="text-xs tracking-eyebrow text-muted">
              {product.code} · {product.brand.toUpperCase()} · TỈ LỆ 1:64
            </span>
            <h1 className="text-[28px] leading-tight font-light tracking-tight sm:text-4xl">{product.name}</h1>
            <span className="text-2xl">
              {formatVnd(product.price)}
              {product.maxPrice > product.price && ` – ${formatVnd(product.maxPrice)}`}
            </span>
          </div>

          <div className="flex flex-col gap-5 border-y border-line py-7">
            {product.isPreorder ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5 border-l-2 border-ink bg-surface px-4 py-3.5">
                  <span className="text-xs tracking-eyebrow text-muted">PRE-ORDER · HÀNG CHƯA VỀ</span>
                  <span className="text-[15px]">
                    Dự kiến về: <strong className="font-medium">{eta}</strong>
                  </span>
                  <span className="text-[13px] leading-relaxed text-muted">
                    Theo lịch của hãng, có thể về trễ hơn. Shop giao ngay khi hàng về và báo bạn qua email.
                  </span>
                </div>
                <VariantBuy
                  productId={product.id}
                  variants={product.variants}
                  preorder
                  soldOut={
                    <SoldOutBox
                      messengerUrl={settings.messengerUrl}
                      phone={settings.contactPhone}
                      status="● Đã hết suất pre-order"
                      text="Nhắn tin để shop báo khi có thêm suất hoặc khi hàng về."
                    />
                  }
                />
              </div>
            ) : (
              <VariantBuy
                productId={product.id}
                variants={product.variants}
                preorder={false}
                soldOut={<SoldOutBox messengerUrl={settings.messengerUrl} phone={settings.contactPhone} />}
              />
            )}
            <Suspense fallback={<WishlistButton productId={product.id} saved={false} loginNext={href} />}>
              <WishlistSlot productId={product.id} loginNext={href} />
            </Suspense>
          </div>

          <ProductFacts product={product} />

          <ul className="flex flex-col gap-2 text-[13px] leading-relaxed text-muted">
            <li>Thanh toán khi nhận hàng (COD) hoặc chuyển khoản qua mã QR.</li>
            <li>Hộp và blister được đóng gói chống móp nhiều lớp.</li>
          </ul>

          {/* In the details column, so the gallery stays in view while the description is read. */}
          {product.description && (
            <section className="flex flex-col gap-4 border-t border-line pt-7">
              <h2 className="text-xs font-medium tracking-eyebrow">MÔ TẢ</h2>
              <p className="text-[15px] leading-relaxed whitespace-pre-line text-ink/85">{product.description}</p>
            </section>
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="flex flex-col gap-8 pt-24">
          <h2 className="text-2xl font-light">Có thể bạn cũng thích</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {related.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} sizes="(min-width: 1024px) 25vw, 50vw" />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function ProductFacts({ product }: { product: ProductDTO }) {
  const rows: [string, React.ReactNode][] = [
    ["Mã sản phẩm", product.code],
    [
      "Hãng xe",
      <Link key="brand" href={`/products?brand=${encodeURIComponent(product.brand)}`} className="underline">
        {product.brand}
      </Link>,
    ],
    ["Độ hiếm", RARITY_LABELS[product.rarity]],
    ["Tình trạng", CONDITION_LABELS[product.condition]],
    ["Đóng gói", product.variants.map((v) => `${PACKAGING_LABELS[v.kind]} (${PACKAGING_HINTS[v.kind].toLowerCase()})`).join(" · ")],
  ];
  if (product.conditionNote) rows.push(["Ghi chú", product.conditionNote]);
  if (product.isPreorder) rows.push(["Dự kiến về", `${etaLabel(product.preorderEta)} (pre-order)`]);
  return (
    <dl className="grid grid-cols-[120px_1fr] gap-x-4 gap-y-3.5 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted">{label}</dt>
          <dd className="leading-relaxed">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function SoldOutBox({
  messengerUrl,
  phone,
  status = "● Tạm hết hàng",
  text = "Mẫu này có thể order. Nhắn tin để chúng tôi kiểm tra nguồn hàng, giá và thời gian về.",
}: {
  messengerUrl: string;
  phone: string;
  status?: string;
  text?: string;
}) {
  return (
    <div className="flex flex-col gap-4">
      <span className="text-[13px] text-muted">{status}</span>
      <p className="text-sm leading-relaxed text-muted">{text}</p>
      {messengerUrl ? (
        <a
          href={messengerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-13 items-center justify-center gap-2.5 bg-ink px-6 text-[13px] tracking-[0.12em] text-white hover:text-white"
        >
          <ChatIcon /> NHẮN TIN ĐỂ ORDER
        </a>
      ) : phone ? (
        <a href={`tel:${phone.replace(/\s/g, "")}`} className="flex min-h-13 items-center justify-center bg-ink px-6 text-[13px] tracking-[0.12em] text-white hover:text-white">
          GỌI {phone} ĐỂ ORDER
        </a>
      ) : null}
    </div>
  );
}

// At least one screen tall, so the footer stays below the fold until the product streams in (no
// layout shift when the real, taller content replaces it).
function ProductSkeleton() {
  return (
    <div className="flex min-h-svh flex-col gap-10 pt-14 lg:flex-row lg:gap-16" aria-hidden="true">
      <div className="relative aspect-4/3 lg:flex-[1.15]">
        <RoadLoader />
      </div>
      <div className="flex flex-col gap-4 lg:flex-1">
        <div className="h-4 w-40 bg-placeholder" />
        <div className="h-10 w-3/4 bg-placeholder" />
        <div className="h-7 w-32 bg-placeholder" />
      </div>
    </div>
  );
}

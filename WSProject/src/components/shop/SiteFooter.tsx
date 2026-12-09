import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { contactLinks } from "@/lib/contact-links";
import { POLICIES } from "@/lib/policies";
import type { AboutDTO } from "@/lib/schemas/about";
import type { SettingsDTO } from "@/lib/schemas/settings";

export function SiteFooter({ settings, about }: { settings: SettingsDTO; about: AboutDTO }) {
  const { contactPhone, contactEmail } = settings;
  const contacts = contactLinks(settings);
  const { businessName, ownerName, taxCode, address } = about;
  // Seller disclosure required of sales websites (e-commerce law), from Admin → Giới thiệu shop.
  const seller = [
    businessName,
    ownerName && (businessName ? `Đại diện: ${ownerName}` : `Người bán: ${ownerName}`),
    taxCode && `MST: ${taxCode}`,
  ].filter(Boolean);
  const sellerContact = [address && `Địa chỉ: ${address}`, contactPhone && `ĐT: ${contactPhone}`, contactEmail].filter(Boolean);
  return (
    <footer className="mt-28 border-t border-line">
      {/* Phones: brand on its own row, then the link columns two by two. */}
      <div className="mx-auto grid max-w-page grid-cols-2 gap-x-6 gap-y-10 px-4 pt-12 pb-6 text-[13px] text-muted sm:flex sm:flex-wrap sm:justify-between sm:gap-10 sm:px-8">
        <div className="col-span-2 flex max-w-80 flex-col gap-3">
          <Link href="/" aria-label="WheelSpace, về trang chủ" className="group self-start text-sm text-ink">
            <Logo size={20} />
          </Link>
          <span className="leading-relaxed">Mô hình Mini GT 1:64 chính hãng.</span>
        </div>
        <div className="flex flex-col gap-3">
          <span className="text-label tracking-eyebrow text-ink">CỬA HÀNG</span>
          <Link href="/products">Sản phẩm</Link>
          <Link href="/order-lookup">Tra cứu đơn</Link>
          <Link href="/about">Giới thiệu</Link>
        </div>
        <div className="flex flex-col gap-3">
          <span className="text-label tracking-eyebrow text-ink">CHÍNH SÁCH</span>
          {POLICIES.map((p) => (
            <Link key={p.slug} href={`/policies/${p.slug}`}>
              {p.title}
            </Link>
          ))}
        </div>
        {contacts.length > 0 && (
          <div className="flex flex-col gap-3">
            <span className="text-label tracking-eyebrow text-ink">NHẮN SHOP</span>
            {contacts.map((c) => (
              <a key={c.href} href={c.href} {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                {c.label}
              </a>
            ))}
          </div>
        )}
      </div>
      <div className="mx-auto flex max-w-page flex-col gap-1.5 px-4 pb-10 text-xs leading-relaxed text-muted sm:px-8">
        {seller.length > 0 && (
          <div className="mb-4 flex flex-col gap-1 border-t border-line pt-6">
            <p>{seller.join(" · ")}</p>
            {sellerContact.length > 0 && <p>{sellerContact.join(" · ")}</p>}
          </div>
        )}
        <p>© 2026 WheelSpace</p>
      </div>
    </footer>
  );
}

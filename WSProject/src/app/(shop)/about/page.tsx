import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import { getShopAbout, getStoreSettings } from "@/server/queries/storefront";

export const metadata: Metadata = {
  title: "Giới thiệu",
  description: "Về WheelSpace: cửa hàng mô hình Mini GT 1:64, địa chỉ, giờ mở cửa và thông tin liên hệ.",
  alternates: { canonical: "/about" },
};

// Content comes from /admin/about (owner). Empty fields are left out.
export default async function AboutPage() {
  const [about, settings] = await Promise.all([getShopAbout(), getStoreSettings()]);
  const [cover, ...gallery] = about.images;
  const paragraphs = about.intro.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const { messengerUrl, contactPhone, contactEmail } = settings;
  const hasContact = !!(messengerUrl || contactPhone || contactEmail);
  const hasInfo = !!(about.address || about.openingHours || hasContact || about.businessName || about.ownerName || about.taxCode);

  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-12 px-4 py-14 sm:px-8">
      <div className="flex flex-col gap-4">
        <span className="text-xs tracking-[0.2em] text-muted">GIỚI THIỆU</span>
        <h1 className="text-[clamp(36px,5vw,56px)] leading-[1.05] font-extralight tracking-tight">Về WheelSpace</h1>
      </div>

      {cover && (
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-placeholder sm:aspect-[21/9]">
          <Image src={cover} alt="Cửa hàng WheelSpace" fill priority sizes="(min-width: 1280px) 1216px, 100vw" className="object-cover" />
        </div>
      )}

      <div className="flex flex-col gap-12 lg:flex-row lg:items-start lg:gap-20">
        <div className="flex max-w-170 min-w-0 flex-1 flex-col gap-5 text-[16px] leading-relaxed text-muted">
          {paragraphs.length > 0 ? (
            paragraphs.map((p, i) => (
              <p key={i} className={i === 0 ? "text-lg text-ink" : undefined}>
                {p}
              </p>
            ))
          ) : (
            <p>Mô hình Mini GT 1:64 chính hãng. Thông tin về shop đang được cập nhật.</p>
          )}
        </div>

        {hasInfo && (
          <dl className="flex flex-col gap-6 bg-surface px-6 py-7 text-[15px] sm:px-8 lg:w-96 lg:shrink-0">
            {about.address && (
              <Info label="ĐỊA CHỈ">
                <span>{about.address}</span>
                {about.mapUrl && (
                  <a href={about.mapUrl} target="_blank" rel="noopener noreferrer" className="self-start text-[13px] underline underline-offset-3">
                    Xem bản đồ ↗
                  </a>
                )}
              </Info>
            )}
            {about.openingHours && (
              <Info label="GIỜ MỞ CỬA">
                <span>{about.openingHours}</span>
              </Info>
            )}
            {hasContact && (
              <Info label="LIÊN HỆ">
                {contactPhone && <a href={`tel:${contactPhone.replace(/\s/g, "")}`}>{contactPhone}</a>}
                {contactEmail && <a href={`mailto:${contactEmail}`}>{contactEmail}</a>}
                {messengerUrl && (
                  <a href={messengerUrl} target="_blank" rel="noopener noreferrer" className="self-start underline underline-offset-3">
                    Nhắn tin Messenger
                  </a>
                )}
              </Info>
            )}
            {(about.businessName || about.ownerName || about.taxCode) && (
              <Info label="NGƯỜI BÁN">
                {about.businessName && <span>{about.businessName}</span>}
                {about.ownerName && <span>{about.businessName ? `Đại diện: ${about.ownerName}` : about.ownerName}</span>}
                {about.taxCode && <span className="text-muted">Mã số thuế: {about.taxCode}</span>}
              </Info>
            )}
          </dl>
        )}
      </div>

      {gallery.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {gallery.map((url, i) => (
            <li key={url} className="relative aspect-[4/3] overflow-hidden bg-placeholder">
              <Image src={url} alt={`Ảnh shop ${i + 2}`} fill sizes="(min-width: 1024px) 400px, 50vw" className="object-cover" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <dt className="text-label tracking-eyebrow text-muted">{label}</dt>
      <dd className="flex flex-col gap-1.5 text-ink">{children}</dd>
    </div>
  );
}

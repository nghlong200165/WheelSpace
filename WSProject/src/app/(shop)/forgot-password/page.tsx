import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ForgotPasswordForm } from "@/components/shop/PasswordResetForms";
import { getStoreSettings } from "@/server/queries/storefront";
import { parseIdentifier } from "@/lib/schemas/user";

export const metadata: Metadata = { title: "Quên mật khẩu", robots: { index: false } };

export default function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-8 px-4 py-16 sm:py-24">
      <div className="flex flex-col gap-3">
        <span className="text-xs tracking-[0.2em] text-muted">TÀI KHOẢN</span>
        <h1 className="text-4xl font-light tracking-tight">Quên mật khẩu</h1>
        <p className="text-[15px] leading-relaxed text-muted">
          Nhập email bạn đã dùng khi đăng ký. Shop sẽ gửi link để bạn đặt mật khẩu mới.
        </p>
      </div>
      {/* ?id= (from the login step) is only known at request time. */}
      <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
        <ForgotContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function ForgotContent({ searchParams }: { searchParams: PageProps<"/forgot-password">["searchParams"] }) {
  const [params, settings] = await Promise.all([searchParams, getStoreSettings()]);
  const id = typeof params.id === "string" ? parseIdentifier(params.id) : null;

  return (
    <div className="flex flex-col gap-6">
      <ForgotPasswordForm defaultEmail={id?.kind === "email" ? id.value : ""} />
      <p className="text-[13px] leading-relaxed text-muted">
        Tài khoản không có email?{" "}
        {settings.messengerUrl ? (
          <a href={settings.messengerUrl} target="_blank" rel="noopener noreferrer" className="underline">
            Nhắn tin cho shop
          </a>
        ) : (
          "Liên hệ shop"
        )}{" "}
        để được đặt lại.
      </p>
      <Link href="/login" className="text-[13px] text-muted underline">
        ← Quay lại đăng nhập
      </Link>
    </div>
  );
}

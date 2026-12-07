import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/shop/PasswordResetForms";
import { accountForResetLink } from "@/server/services/password-reset";
import { buttonPrimary } from "@/components/ui/fields";

export const metadata: Metadata = { title: "Đặt mật khẩu mới", robots: { index: false }, referrer: "no-referrer" };

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-8 px-4 py-16 sm:py-24">
      <div className="flex flex-col gap-3">
        <span className="text-xs tracking-[0.2em] text-muted">TÀI KHOẢN</span>
        <h1 className="text-4xl font-light tracking-tight">Đặt mật khẩu mới</h1>
      </div>
      {/* The link's ?token= is only known at request time. */}
      <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
        <ResetContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function ResetContent({ searchParams }: { searchParams: PageProps<"/reset-password">["searchParams"] }) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";
  const account = token ? await accountForResetLink(token) : null;

  if (!account) {
    return (
      <div className="flex flex-col gap-6">
        <p className="border border-line bg-surface px-4 py-3 text-sm leading-relaxed">
          Link đặt lại mật khẩu đã hết hạn hoặc đã được dùng. Mỗi link chỉ dùng được 1 lần, trong 30 phút.
        </p>
        <Link href="/forgot-password" className={`${buttonPrimary} min-h-13 tracking-[0.12em]`}>
          GỬI LẠI LINK MỚI
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-[15px] leading-relaxed text-muted">
        Tài khoản <strong className="font-medium text-ink">{account.email}</strong>
      </p>
      <ResetPasswordForm token={token} email={account.email ?? ""} personal={[account.name, account.phone, account.email]} />
    </div>
  );
}

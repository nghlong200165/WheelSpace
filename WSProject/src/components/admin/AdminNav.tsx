import { Suspense } from "react";
import { Logo } from "@/components/ui/Logo";
import { logoutAction } from "@/server/actions/auth";
import { getCurrentAdmin } from "@/server/auth/session";
import { ADMIN_ROLE_LABELS } from "@/lib/schemas/admin";
import { ActiveNavLinks, NavLinks } from "./AdminNavLinks";

export function AdminNav() {
  return (
    <nav
      aria-label="Menu quản trị"
      className="flex w-full flex-col gap-1 border-line bg-surface px-5 py-7 md:min-h-screen md:w-60 md:shrink-0 md:border-r"
    >
      <span className="px-3 pb-1 text-sm">
        <Logo size={20} />
      </span>
      <span className="px-3 pb-7 text-[11px] tracking-eyebrow text-muted">QUẢN TRỊ</span>
      {/* Reads the session cookie: streams in at request time. */}
      <Suspense fallback={<NavLinks pathname={null} role={null} />}>
        <SessionNav />
      </Suspense>
      <span className="mx-3 my-5 h-px bg-line" />
      {/* New tab: the admin tab stays open; the shop also shows an admin bar with a way back. */}
      <a href="/" target="_blank" rel="noopener" className="px-3 py-3 text-[13px] text-muted">
        Xem cửa hàng ↗
      </a>
      <form action={logoutAction}>
        <button type="submit" className="w-full cursor-pointer px-3 py-3 text-left text-[13px] text-muted hover:text-accent">
          Đăng xuất
        </button>
      </form>
    </nav>
  );
}

async function SessionNav() {
  const admin = await getCurrentAdmin();
  return (
    <>
      <ActiveNavLinks role={admin?.role ?? null} />
      {admin && (
        <span className="mt-4 flex flex-col gap-0.5 px-3 text-[12px] text-muted">
          <span className="truncate text-ink">{admin.name}</span>
          {/* The seeded owner is named after the role; show the email instead of repeating it. */}
          {admin.name === ADMIN_ROLE_LABELS[admin.role] ? admin.email : ADMIN_ROLE_LABELS[admin.role]}
        </span>
      )}
    </>
  );
}

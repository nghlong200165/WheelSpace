import type { ReactNode } from "react";
import { Logo } from "@/components/ui/Logo";

// Frame of the admin sign-in pages (password, 2FA code, 2FA setup).
export function AuthCard({ wide = false, children }: { wide?: boolean; children: ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className={`flex w-full flex-col gap-6 bg-surface px-6 py-12 sm:px-10 ${wide ? "max-w-140" : "max-w-100"}`}>
        <div className="flex flex-col gap-2">
          <span className="text-[15px]">
            <Logo />
          </span>
          <span className="text-xs tracking-eyebrow text-muted">QUẢN TRỊ</span>
        </div>
        {children}
      </div>
    </main>
  );
}

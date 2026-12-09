import Link from "next/link";
import { getCurrentAdmin } from "@/server/auth/session";
import { ADMIN_ROLE_LABELS } from "@/lib/schemas/admin";

// Thin black bar above the storefront, only for a signed-in admin viewing the shop: a way back to
// the admin area. Visitors without an admin cookie cost nothing (no database lookup).
// Reads the session cookie: render inside <Suspense>.
export async function AdminBar() {
  const admin = await getCurrentAdmin();
  if (!admin) return null;
  return (
    <div className="bg-ink text-[12px] text-white">
      <div className="mx-auto flex max-w-page items-center justify-between gap-4 px-4 py-2 sm:px-8">
        <span className="flex min-w-0 items-center gap-2 truncate">
          <span className="size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
          <span className="tracking-eyebrow">QUẢN TRỊ</span>
          <span className="truncate text-white/60">
            · {admin.name} ({ADMIN_ROLE_LABELS[admin.role]})
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-5">
          <Link href="/admin/orders" className="hidden text-white/80 hover:text-white sm:inline">
            Đơn hàng
          </Link>
          <Link href="/admin/products" className="text-white hover:text-white hover:underline">
            ← Về trang quản trị
          </Link>
        </span>
      </div>
    </div>
  );
}

// "Sửa sản phẩm này" on a product page, for admins only. Render inside <Suspense>.
export async function AdminEditProductLink({ productId }: { productId: string }) {
  const admin = await getCurrentAdmin();
  if (!admin) return null;
  return (
    <Link
      href={`/admin/products/${productId}`}
      className="inline-flex items-center gap-1.5 border border-ink px-3 py-1.5 text-[12px] tracking-[0.08em] transition-colors hover:bg-ink hover:text-white"
    >
      ✎ Sửa sản phẩm này
    </Link>
  );
}

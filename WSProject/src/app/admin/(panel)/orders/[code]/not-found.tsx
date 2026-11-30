import Link from "next/link";
import { buttonSecondary } from "@/components/ui/fields";

export default function AdminOrderNotFound() {
  return (
    <div className="flex flex-col items-start gap-4 bg-surface px-7 py-10">
      <h1 className="text-[22px] font-normal">Không tìm thấy đơn hàng</h1>
      <p className="text-sm text-muted">Mã đơn không tồn tại hoặc đã bị xóa.</p>
      <Link href="/admin/orders" className={buttonSecondary}>
        ← Tất cả đơn hàng
      </Link>
    </div>
  );
}

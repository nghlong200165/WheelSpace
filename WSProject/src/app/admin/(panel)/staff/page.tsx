import type { Metadata } from "next";
import { CreateStaffForm, StaffRowActions } from "@/components/admin/StaffForms";
import { Panel } from "@/components/ui/fields";
import { requireAdmin } from "@/server/auth/session";
import { listAdmins } from "@/server/services/admins";
import { ADMIN_ROLE_LABELS } from "@/lib/schemas/admin";

export const metadata: Metadata = { title: "Nhân viên" };

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

export default async function AdminStaffPage() {
  const me = await requireAdmin({ role: "owner" });
  const admins = await listAdmins();

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[28px] font-normal">Nhân viên</h1>
        <span className="text-[13px] text-muted">
          Chủ shop: toàn quyền. Nhân viên: chỉ sản phẩm và đơn hàng (không xem thống kê, cài đặt, giới thiệu shop, khách hàng, nhân viên).
        </span>
      </div>

      <Panel title="THÊM TÀI KHOẢN">
        <CreateStaffForm />
      </Panel>

      <div className="overflow-x-auto bg-surface">
        <table className="w-full min-w-200 border-collapse text-sm">
          <thead>
            <tr className="text-left text-[11px] tracking-[0.14em] text-muted">
              <th scope="col" className="border-b border-line px-5 py-4 font-medium">TÀI KHOẢN</th>
              <th scope="col" className="border-b border-line px-3 py-4 font-medium">CẤP</th>
              <th scope="col" className="border-b border-line px-3 py-4 font-medium">TRẠNG THÁI</th>
              <th scope="col" className="border-b border-line px-3 py-4 font-medium">ĐĂNG NHẬP CUỐI</th>
              <th scope="col" className="border-b border-line px-5 py-4">
                <span className="sr-only">Thao tác</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {admins.map((a) => (
              <tr key={a.id} className={a.isActive ? "" : "text-muted"}>
                <td className="border-b border-line-soft px-5 py-3.5">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-medium">{a.name}</span>
                    <span className="text-xs text-muted">{a.email}</span>
                  </div>
                </td>
                <td className="border-b border-line-soft px-3 py-3.5">{ADMIN_ROLE_LABELS[a.role]}</td>
                <td className="border-b border-line-soft px-3 py-3.5">
                  <div className="flex flex-col gap-0.5">
                    <span>
                      {!a.isActive ? "Đã khóa" : a.locked ? "Tạm khóa (nhập sai)" : a.mustChangePassword ? "Chờ đổi mật khẩu" : "Hoạt động"}
                    </span>
                    <span className="text-xs text-muted">{a.twoFactorEnabled ? "2 lớp: đã bật" : "2 lớp: bật ở lần đăng nhập tới"}</span>
                  </div>
                </td>
                <td className="border-b border-line-soft px-3 py-3.5">{a.lastLoginAt ? dateFormat.format(new Date(a.lastLoginAt)) : "—"}</td>
                <td className="border-b border-line-soft px-5 py-3.5 text-right">
                  {/* key: re-sync the uncontrolled role select after a server refresh */}
                  <StaffRowActions key={`${a.role}-${a.isActive}-${a.twoFactorEnabled}`} admin={a} isSelf={a.id === me.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

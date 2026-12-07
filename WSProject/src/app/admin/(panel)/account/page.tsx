import type { Metadata } from "next";
import { AdminNameForm, AdminPasswordForm } from "@/components/admin/AdminAccountForms";
import { RegenerateRecoveryCodesForm } from "@/components/admin/TwoFactorForms";
import { Panel } from "@/components/ui/fields";
import { requireAdmin } from "@/server/auth/session";
import { recoveryCodesLeft } from "@/server/services/admin-two-factor";
import { ADMIN_ROLE_LABELS } from "@/lib/schemas/admin";

export const metadata: Metadata = { title: "Tài khoản của tôi" };

export default async function AdminAccountPage({ searchParams }: PageProps<"/admin/account">) {
  // Reachable with a temporary password: this is where it gets replaced.
  const me = await requireAdmin({ allowPasswordChange: true });
  const [left, params] = await Promise.all([recoveryCodesLeft(me.id), searchParams]);

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[28px] font-normal">Tài khoản của tôi</h1>
        <span className="text-[13px] text-muted">
          {me.email} · {ADMIN_ROLE_LABELS[me.role]}
        </span>
      </div>

      {me.mustChangePassword && (
        <p role="alert" className="border border-warning px-4 py-3 text-sm text-warning">
          Bạn đang dùng mật khẩu tạm. Hãy đặt mật khẩu mới để tiếp tục dùng trang quản trị.
        </p>
      )}
      {params.recovery === "used" && (
        <p role="alert" className="border border-warning px-4 py-3 text-sm text-warning">
          Bạn vừa đăng nhập bằng mã dự phòng, còn {left} mã. Nếu mất điện thoại, hãy nhờ chủ shop đặt lại bảo mật 2 lớp để quét
          mã QR mới.
        </p>
      )}

      <div className="grid max-w-4xl gap-7 lg:grid-cols-2">
        <Panel title="ĐỔI MẬT KHẨU">
          <AdminPasswordForm email={me.email} name={me.name} />
        </Panel>
        {!me.mustChangePassword && (
          <Panel title="THÔNG TIN">
            <AdminNameForm name={me.name} />
          </Panel>
        )}
        <Panel title="BẢO MẬT 2 LỚP">
          <RegenerateRecoveryCodesForm email={me.email} left={left} />
        </Panel>
      </div>
    </>
  );
}

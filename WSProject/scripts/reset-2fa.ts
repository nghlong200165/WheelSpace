// Emergency 2FA reset for an admin account, for when nobody can do it from /admin/staff
// (e.g. the only owner lost their phone and recovery codes).
//
//   npm run admin:reset-2fa -- owner@example.com
//
// Uses MONGODB_URI from .env.local: point it at the database you want to change (local or Atlas).
// The account is signed out; its next login sets 2FA up again with a new QR code.

import { connectDb } from "@/server/db";
import { AdminUser } from "@/server/models/AdminUser";
import { clearedTwoFactor } from "@/server/services/admin-two-factor";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    console.log("Cách dùng: npm run admin:reset-2fa -- <email>");
    process.exitCode = 1;
    return;
  }
  const mongoose = await connectDb();
  const res = await AdminUser.updateOne({ email }, { $set: clearedTwoFactor(), $inc: { sessionVersion: 1 } });
  console.log(
    res.matchedCount
      ? `Đã đặt lại bảo mật 2 lớp cho ${email} (database ${mongoose.connection.name}). Lần đăng nhập tới sẽ quét mã QR mới.`
      : `Không có tài khoản quản trị ${email} trong database ${mongoose.connection.name}.`,
  );
  if (!res.matchedCount) process.exitCode = 1;
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => process.exit());

import "server-only";
import { createPasswordResetToken, PASSWORD_RESET_MAX_AGE_SECONDS, verifyPasswordResetToken } from "../auth/token";
import { sessionSecret } from "../env";
import { email } from "../integrations/email";
import { SITE_LINK, esc, mailLayout, para } from "./mail-layout";
import { findUserByEmail, getUserById, resetPasswordForVersion } from "./users";
import { SITE_URL } from "@/lib/site-url";
import type { UserDTO } from "@/lib/schemas/user";

// Forgot password (decision 2026-12-07): the customer asks for a link at /forgot-password, the
// link opens /reset-password and is good for one new password within 30 minutes.
// Accounts without an email still go through the shop (admin "Đặt lại mật khẩu").

const MINUTES = PASSWORD_RESET_MAX_AGE_SECONDS / 60;

// Never throws and says nothing about whether the email has an account: the caller answers the same either way.
export async function sendPasswordResetEmail(address: string): Promise<void> {
  try {
    const user = await findUserByEmail(address);
    if (!user?.email || user.blocked) return;
    const link = `${SITE_URL}/reset-password?token=${encodeURIComponent(createPasswordResetToken(user.id, user.sessionVersion, sessionSecret()))}`;
    const html = mailLayout({
      title: "Đặt lại mật khẩu",
      body: [
        para(`Chào ${esc(user.name)},<br>Bạn (hoặc ai đó) vừa yêu cầu đặt lại mật khẩu tài khoản WheelSpace của ${esc(user.email)}.`),
        para(`Bấm nút bên dưới để đặt mật khẩu mới. Link dùng được 1 lần, trong ${MINUTES} phút.`),
      ].join(""),
      button: { href: link, label: "ĐẶT MẬT KHẨU MỚI" },
      footnote: `Nếu bạn không yêu cầu, cứ bỏ qua email này: mật khẩu hiện tại vẫn giữ nguyên. Email gửi từ ${SITE_LINK}.`,
    });
    const text = [
      `Chào ${user.name},`,
      `Bạn (hoặc ai đó) vừa yêu cầu đặt lại mật khẩu tài khoản WheelSpace của ${user.email}.`,
      `Mở link sau để đặt mật khẩu mới (dùng được 1 lần, trong ${MINUTES} phút):`,
      link,
      "",
      "Nếu bạn không yêu cầu, cứ bỏ qua email này: mật khẩu hiện tại vẫn giữ nguyên.",
    ].join("\n");
    await email().send({ to: user.email, subject: "Đặt lại mật khẩu · WheelSpace", text, html });
  } catch (err) {
    console.error("[email] password reset:", err);
  }
}

// For the reset page: the account the link is for, or null when the link is broken, expired or used.
export async function accountForResetLink(token: string): Promise<UserDTO | null> {
  const link = verifyPasswordResetToken(token, sessionSecret());
  if (!link) return null;
  const user = await getUserById(link.uid);
  return user && !user.blocked && user.sessionVersion === link.sv ? user : null;
}

export async function resetPasswordWithLink(token: string, newPassword: string): Promise<UserDTO> {
  const link = verifyPasswordResetToken(token, sessionSecret());
  return resetPasswordForVersion(link?.uid ?? "", link?.sv ?? -1, newPassword);
}

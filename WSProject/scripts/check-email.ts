// Gmail setup check for customer emails.
//
//   npm run check:email -- you@example.com
//
// Sends one test email with GMAIL_USER / GMAIL_APP_PASSWORD from .env.local.
import nodemailer from "nodemailer";

const user = process.env.GMAIL_USER;
const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
const to = process.argv[2];

async function main() {
  if (!user || !pass) {
    console.log("Thiếu GMAIL_USER hoặc GMAIL_APP_PASSWORD trong .env.local. Xem docs/THIRD_PARTY_SERVICES.md.");
    process.exitCode = 1;
    return;
  }
  if (!to) {
    console.log("Ghi địa chỉ nhận thử: npm run check:email -- you@example.com");
    process.exitCode = 1;
    return;
  }
  const transporter = nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
  await transporter.verify();
  console.log(`Đăng nhập Gmail OK: ${user}`);
  await transporter.sendMail({
    from: { name: process.env.EMAIL_FROM_NAME || "WheelSpace", address: user },
    to,
    subject: "WheelSpace: thử gửi email",
    text: "✅ WheelSpace đã kết nối Gmail. Từ giờ khách sẽ nhận email xác nhận đơn và trạng thái đơn.",
  });
  console.log(`Đã gửi email thử tới ${to}.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});

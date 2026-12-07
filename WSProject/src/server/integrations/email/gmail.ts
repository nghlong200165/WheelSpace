import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "../../env";
import type { EmailProvider } from "./types";

// Free: sends from the shop's Gmail over SMTP (about 500 emails a day), no domain needed.
// Setup: docs/THIRD_PARTY_SERVICES.md (2-Step Verification on, then an "app password").
let transporter: Transporter | undefined;

function gmail(): Transporter {
  const { GMAIL_USER: user, GMAIL_APP_PASSWORD: pass } = env();
  if (!user || !pass) throw new Error("EMAIL_PROVIDER=gmail needs GMAIL_USER and GMAIL_APP_PASSWORD");
  transporter ??= nodemailer.createTransport({ service: "gmail", auth: { user, pass: pass.replace(/\s/g, "") } });
  return transporter;
}

export const gmailEmailProvider: EmailProvider = {
  name: "gmail",
  async send(message) {
    const { GMAIL_USER, EMAIL_FROM_NAME } = env();
    await gmail().sendMail({
      from: { name: EMAIL_FROM_NAME, address: GMAIL_USER! },
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
  },
};

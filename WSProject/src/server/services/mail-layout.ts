import "server-only";
import { SITE_URL } from "@/lib/site-url";

// Shared frame for emails to customers: plain, light layout with inline styles (mail apps ignore stylesheets).

export function esc(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export const para = (html: string) => `<tr><td style="font-size:15px;line-height:1.6;padding-bottom:16px">${html}</td></tr>`;

// title and body are HTML (escape customer text first); the button label is escaped here.
export function mailLayout({
  title,
  body,
  button,
  footnote,
}: {
  title: string;
  body: string;
  button: { href: string; label: string };
  footnote: string;
}): string {
  return `<!doctype html><html lang="vi"><body style="margin:0;background:#f6f5f2;font-family:Arial,Helvetica,sans-serif;color:#121212">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f5f2;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;padding:32px 28px">
<tr><td style="font-size:13px;letter-spacing:4px;font-weight:bold;padding-bottom:28px">WHEELSPACE</td></tr>
<tr><td style="font-size:24px;line-height:1.3;padding-bottom:20px">${title}</td></tr>
${body}
<tr><td style="padding:28px 0 8px"><a href="${button.href}" style="display:inline-block;background:#121212;color:#ffffff;text-decoration:none;font-size:13px;letter-spacing:2px;padding:14px 24px">${esc(button.label)}</a></td></tr>
<tr><td style="font-size:12px;line-height:1.6;color:#6b6b6b;padding-top:24px;border-top:1px solid #e6e4de">${footnote}</td></tr>
</table></td></tr></table></body></html>`;
}

export const SITE_LINK = `<a href="${SITE_URL}" style="color:#6b6b6b">WheelSpace</a>`;

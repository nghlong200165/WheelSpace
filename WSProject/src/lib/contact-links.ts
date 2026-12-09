import type { SettingsDTO } from "@/lib/schemas/settings";

// "Nhắn shop" links, shared by the footer and the mobile menu. Empty settings are left out.
export type ContactLink = { href: string; label: string; external: boolean };
export type ContactSettings = Pick<SettingsDTO, "zaloPhone" | "instagramUsername" | "messengerUrl" | "contactPhone" | "contactEmail">;

export function contactLinks(s: ContactSettings): ContactLink[] {
  const links: ContactLink[] = [];
  if (s.zaloPhone) {
    links.push({
      href: `https://zalo.me/${s.zaloPhone}`,
      label: `Zalo: ${s.zaloPhone.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3")}`,
      external: true,
    });
  }
  if (s.instagramUsername) links.push({ href: `https://ig.me/m/${s.instagramUsername}`, label: "Nhắn Instagram", external: true });
  if (s.messengerUrl) links.push({ href: s.messengerUrl, label: "Nhắn Messenger", external: true });
  if (s.contactPhone) links.push({ href: `tel:${s.contactPhone.replace(/\s/g, "")}`, label: s.contactPhone, external: false });
  if (s.contactEmail) links.push({ href: `mailto:${s.contactEmail}`, label: s.contactEmail, external: false });
  return links;
}

export function pickContactSettings(s: SettingsDTO): ContactSettings {
  const { zaloPhone, instagramUsername, messengerUrl, contactPhone, contactEmail } = s;
  return { zaloPhone, instagramUsername, messengerUrl, contactPhone, contactEmail };
}

import "server-only";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { sessionSecret } from "../env";

// AES-256-GCM for small secrets kept in the database (2FA keys), so a database dump alone can't
// generate login codes. The key is derived from SESSION_SECRET: changing SESSION_SECRET makes the
// stored 2FA keys unreadable, and every admin then has to set 2FA up again (npm run admin:reset-2fa).

function key(): Buffer {
  return Buffer.from(hkdfSync("sha256", sessionSecret(), "", "wheelspace:secret-box:v1", 32));
}

// "<iv>.<tag>.<ciphertext>", base64url.
export function seal(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url")).join(".");
}

// null when the value was sealed with another key or was tampered with.
export function open(sealed: string): string | null {
  const [iv, tag, data] = sealed.split(".").map((part) => Buffer.from(part ?? "", "base64url"));
  if (!iv?.length || !tag?.length || !data) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

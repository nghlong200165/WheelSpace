import "server-only";
import { createHash } from "node:crypto";
import { env } from "../../env";
import { ServiceError } from "../../services/errors";
import type { StorageProvider } from "./types";
import { checkImage } from "./validate";

// Cloudinary (free plan, see docs/THIRD_PARTY_SERVICES.md 3.3) through its upload API directly,
// no SDK: a signed upload returns the https://res.cloudinary.com/... URL saved on the product.
// Images go to wheelspace/<folder>; only those are ever deleted.

const ROOT = "wheelspace";

function config() {
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = env();
  if (!cloud || !key || !secret) {
    throw new Error("STORAGE_PROVIDER=cloudinary needs CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET");
  }
  return { cloud, key, secret };
}

// Cloudinary signature: the parameters sorted by name, joined as a=1&b=2, plus the secret, SHA-1.
export function signParams(params: Record<string, string>, secret: string): string {
  const query = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(query + secret).digest("hex");
}

async function call(action: "upload" | "destroy", params: Record<string, string>, file?: File) {
  const { cloud, key, secret } = config();
  const signed = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
  const form = new FormData();
  for (const [k, v] of Object.entries(signed)) form.set(k, v);
  form.set("api_key", key);
  form.set("signature", signParams(signed, secret));
  if (file) form.set("file", file);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/${action}`, { method: "POST", body: form });
  const body = (await res.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
  if (!res.ok) throw new Error(`Cloudinary ${action} failed (${res.status}): ${body.error?.message ?? "unknown error"}`);
  return body;
}

// https://res.cloudinary.com/<cloud>/image/upload/v123/wheelspace/products/abc.jpg -> wheelspace/products/abc
function publicIdOf(url: string, cloud: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname !== "res.cloudinary.com") return null;
    const match = u.pathname.match(new RegExp(`^/${cloud}/image/upload/(?:v\\d+/)?(${ROOT}/(?:products|settings)/[^/.]+)\\.\\w+$`));
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

export const cloudinaryStorageProvider: StorageProvider = {
  name: "cloudinary",

  async saveImage(file, folder) {
    checkImage(file);
    try {
      const body = await call("upload", { folder: `${ROOT}/${folder}` }, file);
      if (!body.secure_url) throw new Error("Cloudinary upload returned no URL");
      return body.secure_url;
    } catch (err) {
      console.error(err);
      throw new ServiceError(`Không tải được "${file.name}" lên kho ảnh. Vui lòng thử lại.`, "images");
    }
  },

  async deleteImages(urls) {
    const { cloud } = config();
    await Promise.all(
      urls.map(async (url) => {
        const publicId = publicIdOf(url, cloud);
        // Old local /uploads paths or foreign URLs: nothing to delete here.
        if (!publicId) return;
        await call("destroy", { public_id: publicId }).catch((err) => console.error(err));
      }),
    );
  },
};

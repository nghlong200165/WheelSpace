import "server-only";
import { ServiceError } from "../../services/errors";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "./types";

// Shared by every provider: only JPG / PNG / WEBP up to MAX_IMAGE_BYTES. Returns the file extension.
export function checkImage(file: File): string {
  const ext = ALLOWED_IMAGE_TYPES[file.type];
  if (!ext) throw new ServiceError(`"${file.name}" không phải ảnh JPG, PNG hoặc WEBP`, "images");
  if (file.size > MAX_IMAGE_BYTES) {
    throw new ServiceError(`"${file.name}" lớn hơn ${MAX_IMAGE_BYTES / 1024 / 1024}MB`, "images");
  }
  return ext;
}

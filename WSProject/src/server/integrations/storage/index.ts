import "server-only";
import { env } from "../../env";
import { cloudinaryStorageProvider } from "./cloudinary";
import { localStorageProvider } from "./local";
import type { StorageProvider } from "./types";

export type { StorageProvider } from "./types";

// Picks the provider from STORAGE_PROVIDER: "local" for development, "cloudinary" on Vercel (its
// filesystem is read-only). To add another one: see ../README.md.
export function storage(): StorageProvider {
  switch (env().STORAGE_PROVIDER) {
    case "local":
      return localStorageProvider;
    case "cloudinary":
      return cloudinaryStorageProvider;
  }
}

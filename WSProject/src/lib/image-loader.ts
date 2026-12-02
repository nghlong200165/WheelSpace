"use client";

// next/image loader (next.config.ts images.loaderFile). Cloudinary photos are resized and converted
// to the best format by Cloudinary itself, so they never use Vercel's image optimisation (limited on
// the Hobby plan). Anything else (local /uploads in development, Google avatars) is served as is;
// the width parameter is only there because next/image expects the loader to use it.
export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }): string {
  if (src.startsWith("https://res.cloudinary.com/")) {
    return src.replace("/image/upload/", `/image/upload/f_auto,q_${quality ?? "auto"},c_limit,w_${width}/`);
  }
  return `${src}${src.includes("?") ? "&" : "?"}w=${width}`;
}

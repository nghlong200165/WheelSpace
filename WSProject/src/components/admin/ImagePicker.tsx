"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";

const MAX_IMAGE_MB = 8;

// Image list of an admin form (product photos, about page photos). Submits two fields:
// "keepImages" = JSON list of the current images to keep, in order (first = cover), and
// "newImages" = the newly picked files.
export function ImagePicker({ initial, max, error }: { initial: string[]; max: number; error?: string }) {
  // Existing images kept, in display order (first = cover).
  const [kept, setKept] = useState<string[]>(initial);
  // Newly picked files, mirrored into the file input so they are submitted with the form.
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);

  const previews = useMemo(() => newFiles.map((file) => URL.createObjectURL(file)), [newFiles]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  const remaining = max - kept.length;

  function syncFiles(files: File[]) {
    setNewFiles(files);
    const transfer = new DataTransfer();
    files.forEach((file) => transfer.items.add(file));
    if (fileInput.current) fileInput.current.files = transfer.files;
  }

  function addFiles(picked: FileList | null) {
    syncFiles([...newFiles, ...Array.from(picked ?? [])].slice(0, Math.max(remaining, 0)));
  }

  function makeCover(url: string) {
    setKept((list) => [url, ...list.filter((u) => u !== url)]);
  }

  return (
    <>
      <input type="hidden" name="keepImages" value={JSON.stringify(kept)} />
      <label
        htmlFor="newImages"
        className={`flex flex-col items-center gap-2.5 border border-dashed border-[#b9b5ac] px-6 py-10 text-center ${
          remaining - newFiles.length > 0 ? "cursor-pointer hover:border-ink" : "pointer-events-none opacity-50"
        }`}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 16V4" />
          <path d="m7 9 5-5 5 5" />
          <path d="M4 16v4h16v-4" />
        </svg>
        <span className="text-sm">Bấm để chọn ảnh (chọn được nhiều ảnh)</span>
        <span className="text-xs text-muted">
          JPG, PNG, WEBP · tối đa {MAX_IMAGE_MB}MB/ảnh · tối đa {max} ảnh · ảnh đầu tiên là ảnh đại diện
        </span>
      </label>
      <input
        ref={fileInput}
        id="newImages"
        name="newImages"
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => addFiles(e.target.files)}
      />
      {error && <span className="text-xs text-accent">{error}</span>}

      {(kept.length > 0 || newFiles.length > 0) && (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-3">
          {kept.map((url, i) => (
            <li key={url} className="flex flex-col gap-2">
              <div className="relative aspect-square bg-placeholder">
                <Image src={url} alt={`Ảnh ${i + 1}`} fill sizes="160px" className="object-cover" />
                {i === 0 && <CoverBadge />}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                {i > 0 && (
                  <button type="button" onClick={() => makeCover(url)} className="cursor-pointer underline">
                    Làm ảnh đại diện
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setKept((list) => list.filter((u) => u !== url))}
                  className="cursor-pointer text-accent underline"
                >
                  Xóa
                </button>
              </div>
            </li>
          ))}
          {newFiles.map((file, i) => (
            <li key={previews[i]} className="flex flex-col gap-2">
              <div className="relative aspect-square bg-placeholder">
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview, not optimizable */}
                <img src={previews[i]} alt={file.name} className="size-full object-cover" />
                {kept.length === 0 && i === 0 && <CoverBadge />}
                <span className="absolute top-2 right-2 bg-surface px-2 py-0.5 text-[10px] tracking-wider">MỚI</span>
              </div>
              <button
                type="button"
                onClick={() => syncFiles(newFiles.filter((_, j) => j !== i))}
                className="cursor-pointer self-start text-xs text-accent underline"
              >
                Bỏ chọn
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function CoverBadge() {
  return (
    <span className="absolute bottom-2 left-2 bg-ink px-2 py-0.5 text-[10px] tracking-wider text-white">ĐẠI DIỆN</span>
  );
}

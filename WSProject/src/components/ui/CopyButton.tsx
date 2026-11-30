"use client";

import { useState } from "react";

export function CopyButton({ text, label = "Sao chép", className = "" }: { text: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className={`cursor-pointer text-[13px] underline ${className}`}
    >
      {copied ? "Đã sao chép ✓" : label}
    </button>
  );
}

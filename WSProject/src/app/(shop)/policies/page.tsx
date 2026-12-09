import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/shop/icons";
import { POLICIES } from "@/lib/policies";

export const metadata: Metadata = {
  title: "Chính sách",
  description: "Chính sách đổi trả, vận chuyển, thanh toán và bảo mật thông tin của WheelSpace.",
  alternates: { canonical: "/policies" },
};

export default function PoliciesPage() {
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-12 px-4 py-14 sm:px-8">
      <div className="flex flex-col gap-4">
        <span className="text-xs tracking-[0.2em] text-muted">CHÍNH SÁCH</span>
        <h1 className="text-[clamp(36px,5vw,56px)] leading-[1.05] font-extralight tracking-tight">
          Mua yên tâm
          <br />
          tại WheelSpace
        </h1>
      </div>
      <ul className="grid gap-px bg-line sm:grid-cols-2">
        {POLICIES.map((p) => (
          <li key={p.slug} className="bg-ground">
            <Link href={`/policies/${p.slug}`} className="group flex h-full flex-col gap-3 px-6 py-8 sm:px-8">
              <span className="flex items-center justify-between gap-4 text-xl font-light text-ink">
                {p.title}
                <span className="transition-transform group-hover:translate-x-1">
                  <ArrowRightIcon size={18} />
                </span>
              </span>
              <span className="text-sm leading-relaxed text-muted">{p.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

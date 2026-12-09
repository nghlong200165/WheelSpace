import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PolicyContact, PolicySections } from "@/components/shop/PolicyContent";
import { getStoreSettings } from "@/server/queries/storefront";
import { POLICIES, POLICIES_UPDATED, getPolicy } from "@/lib/policies";

export function generateStaticParams() {
  return POLICIES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/policies/[slug]">): Promise<Metadata> {
  const policy = getPolicy((await params).slug);
  if (!policy) return {};
  return { title: policy.title, description: policy.description, alternates: { canonical: `/policies/${policy.slug}` } };
}

export default async function PolicyPage({ params }: PageProps<"/policies/[slug]">) {
  const policy = getPolicy((await params).slug);
  if (!policy) notFound();
  const settings = await getStoreSettings();

  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-12 px-4 py-14 sm:px-8">
      <div className="flex flex-col gap-4">
        <Link href="/policies" className="self-start text-xs tracking-[0.2em] text-muted">
          CHÍNH SÁCH
        </Link>
        <h1 className="text-[clamp(32px,4.5vw,52px)] leading-[1.05] font-extralight tracking-tight">{policy.title}</h1>
        <span className="text-[13px] text-muted">Cập nhật {POLICIES_UPDATED}</span>
      </div>

      <div className="flex flex-col-reverse gap-12 lg:flex-row lg:items-start lg:gap-20">
        <nav aria-label="Các chính sách" className="flex flex-col gap-1 lg:sticky lg:top-28 lg:w-56 lg:shrink-0">
          {POLICIES.map((p) => (
            <Link
              key={p.slug}
              href={`/policies/${p.slug}`}
              aria-current={p.slug === policy.slug ? "page" : undefined}
              className="border-l-2 border-transparent py-2 pl-4 text-sm text-muted aria-[current=page]:border-ink aria-[current=page]:text-ink"
            >
              {p.title}
            </Link>
          ))}
        </nav>
        <article className="flex max-w-170 min-w-0 flex-1 flex-col gap-12">
          <PolicySections sections={policy.sections({ freeShippingThreshold: settings.freeShippingThreshold })} />
          <PolicyContact settings={settings} />
        </article>
      </div>
    </div>
  );
}

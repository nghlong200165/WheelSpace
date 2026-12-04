import Link from "next/link";
import type { ReactNode } from "react";
import type { PolicyBlock, PolicySection } from "@/lib/policies";
import type { SettingsDTO } from "@/lib/schemas/settings";

// Inline markup used in src/lib/policies.ts: **bold** and [text](/internal-path).
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(\/[^)]*\))/g).map((part, i) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(part);
    if (bold) return <strong key={i} className="font-medium text-ink">{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\((\/[^)]*)\)$/.exec(part);
    if (link) {
      return (
        <Link key={i} href={link[2]} className="text-ink underline underline-offset-3">
          {link[1]}
        </Link>
      );
    }
    return part;
  });
}

function Block({ block }: { block: PolicyBlock }) {
  if (typeof block === "string") return <p>{inline(block)}</p>;
  if ("list" in block) {
    return (
      <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-line">
        {block.list.map((item) => (
          <li key={item}>{inline(item)}</li>
        ))}
      </ul>
    );
  }
  return (
    <ol className="flex flex-col gap-3">
      {block.steps.map((item, i) => (
        <li key={item} className="flex gap-4">
          <span className="flex size-7 shrink-0 items-center justify-center border border-line text-xs text-ink">{i + 1}</span>
          <span className="pt-0.5">{inline(item)}</span>
        </li>
      ))}
    </ol>
  );
}

export function PolicySections({ sections }: { sections: PolicySection[] }) {
  return (
    <div className="flex flex-col gap-10">
      {sections.map((s) => (
        <section key={s.heading} className="flex flex-col gap-4">
          <h2 className="text-lg font-normal text-ink">{s.heading}</h2>
          <div className="flex flex-col gap-4 text-[15px] leading-relaxed text-muted">
            {s.blocks.map((b, i) => (
              <Block key={i} block={b} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

// Shop contacts from the admin settings, at the end of every policy page.
export function PolicyContact({ settings }: { settings: SettingsDTO }) {
  const { messengerUrl, contactPhone, contactEmail } = settings;
  if (!messengerUrl && !contactPhone && !contactEmail) return null;
  return (
    <section className="flex flex-col gap-4 bg-surface px-6 py-6 sm:px-8">
      <h2 className="text-xs tracking-eyebrow text-ink">LIÊN HỆ SHOP</h2>
      <div className="flex flex-wrap gap-x-8 gap-y-2 text-[15px]">
        {messengerUrl && (
          <a href={messengerUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-3">
            Nhắn tin Messenger
          </a>
        )}
        {contactPhone && <a href={`tel:${contactPhone.replace(/\s/g, "")}`}>{contactPhone}</a>}
        {contactEmail && <a href={`mailto:${contactEmail}`}>{contactEmail}</a>}
      </div>
    </section>
  );
}

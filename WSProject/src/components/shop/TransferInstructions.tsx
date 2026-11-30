import Image from "next/image";
import { CopyButton } from "@/components/ui/CopyButton";
import { formatVnd } from "@/lib/format";
import type { BankTransferInfo } from "@/lib/schemas/settings";

// Bank transfer box: the shop's QR code plus the details to type by hand. The transfer note is the
// order code without its dash (banks often strip symbols), which staff search for in the admin.
export function TransferInstructions({ bank, amount, code }: { bank: BankTransferInfo; amount: number; code: string }) {
  const note = code.replace(/-/g, "");
  const rows: [string, string, boolean][] = [
    ["Ngân hàng", bank.bankName, false],
    ["Số tài khoản", bank.bankAccountNumber, true],
    ["Chủ tài khoản", bank.bankAccountName, false],
    ["Số tiền", formatVnd(amount), true],
    ["Nội dung", note, true],
  ];

  return (
    <section aria-label="Thông tin chuyển khoản" className="flex flex-col gap-6 border border-ink bg-surface p-6 sm:flex-row sm:p-8">
      {bank.bankQrImage && (
        <div className="relative aspect-square w-full max-w-60 shrink-0 self-center bg-ground sm:self-start">
          <Image src={bank.bankQrImage} alt="Mã QR chuyển khoản của shop" fill sizes="240px" className="object-contain" />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium tracking-eyebrow">CHUYỂN KHOẢN</span>
          <p className="text-sm leading-relaxed text-muted">
            Quét mã QR bằng app ngân hàng, nhập <strong className="font-medium text-ink">đúng số tiền</strong> và ghi{" "}
            <strong className="font-medium text-ink">nội dung là mã đơn</strong>. Shop xác nhận khi nhận được tiền.
          </p>
        </div>
        <dl className="flex flex-col gap-2.5 text-sm">
          {rows
            .filter(([, value]) => value)
            .map(([label, value, copy]) => (
              <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line-soft pb-2.5">
                <dt className="text-muted">{label}</dt>
                <dd className="flex items-baseline gap-3">
                  <span className={`tabular-nums ${label === "Nội dung" || label === "Số tiền" ? "text-base font-medium" : ""}`}>
                    {value}
                  </span>
                  {copy && <CopyButton text={label === "Số tiền" ? String(amount) : value.replace(/\s/g, "")} label="Sao chép" />}
                </dd>
              </div>
            ))}
        </dl>
      </div>
    </section>
  );
}

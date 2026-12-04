"use client";

import { useState } from "react";
import { formatVnd } from "@/lib/format";

type Day = { date: string; revenue: number; orders: number };

// Round the top of the axis up to 1, 2, 2.5 or 5 × a power of ten.
function niceMax(value: number): number {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * power >= value)!;
  return step * power;
}

// Axis labels: 1.500.000 -> "1,5tr", 250.000 -> "250k".
function compactVnd(amount: number): string {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}tr`;
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}k`;
  return String(amount);
}

const dayLabel = (date: string) => `${date.slice(8, 10)}/${date.slice(5, 7)}`;

// Single series, so one ink colour and no legend (the panel title names it). Hover or tap a day for
// its numbers; the table below gives every value without hovering.
export function RevenueChart({ days }: { days: Day[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(...days.map((d) => d.revenue)));
  const ticks = [max, max / 2, 0];
  // At most 5 date labels under the axis, so they fit on a phone too.
  const every = Math.ceil(days.length / 5);
  const current = active === null ? null : days[active];
  const total = days.reduce((sum, d) => sum + d.revenue, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-3">
        <div className="flex h-56 w-12 shrink-0 flex-col justify-between text-right text-[11px] text-muted tabular-nums" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="leading-none">
              {compactVnd(t)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <div
            role="img"
            aria-label={`Doanh thu theo ngày, tổng ${formatVnd(total)}. Xem bảng bên dưới để có từng ngày.`}
            className="relative flex h-56 items-end gap-0.5 border-b border-line"
            onMouseLeave={() => setActive(null)}
          >
            {/* Recessive grid: top and middle lines only. */}
            <span className="pointer-events-none absolute inset-x-0 top-0 border-t border-line-soft" />
            <span className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-line-soft" />
            {days.map((d, i) => (
              <div
                key={d.date}
                onMouseEnter={() => setActive(i)}
                onClick={() => setActive(i)}
                className="relative flex h-full min-w-0 flex-1 cursor-default items-end justify-center"
              >
                {d.revenue > 0 && (
                  <span
                    className={`w-full max-w-7 rounded-t-[4px] transition-colors ${active === i ? "bg-accent" : "bg-ink"}`}
                    style={{ height: `${Math.max((d.revenue / max) * 100, 1)}%` }}
                  />
                )}
              </div>
            ))}
          </div>
          {current && (
            <div
              className="pointer-events-none absolute top-2 z-10 flex -translate-x-1/2 flex-col gap-0.5 bg-ink px-3 py-2 text-xs whitespace-nowrap text-white shadow-lg"
              style={{ left: `clamp(70px, ${((active! + 0.5) / days.length) * 100}%, calc(100% - 70px))` }}
            >
              <span className="text-white/70">{dayLabel(current.date)}</span>
              <span className="font-medium tabular-nums">{formatVnd(current.revenue)}</span>
              <span className="text-white/70">{current.orders} đơn</span>
            </div>
          )}
          <div className="mt-2 flex gap-0.5 text-[11px] text-muted tabular-nums" aria-hidden="true">
            {days.map((d, i) => (
              <span key={d.date} className="min-w-0 flex-1 text-center whitespace-nowrap">
                {i % every === 0 ? dayLabel(d.date) : ""}
              </span>
            ))}
          </div>
        </div>
      </div>

      <details className="text-[13px]">
        <summary className="cursor-pointer text-muted">Xem dạng bảng</summary>
        <table className="mt-3 w-full max-w-md border-collapse">
          <thead>
            <tr className="text-left text-[11px] tracking-[0.14em] text-muted">
              <th scope="col" className="border-b border-line py-2 font-medium">NGÀY</th>
              <th scope="col" className="border-b border-line py-2 text-right font-medium">ĐƠN</th>
              <th scope="col" className="border-b border-line py-2 text-right font-medium">DOANH THU</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {days.map((d) => (
              <tr key={d.date}>
                <td className="border-b border-line-soft py-1.5">{dayLabel(d.date)}</td>
                <td className="border-b border-line-soft py-1.5 text-right">{d.orders}</td>
                <td className="border-b border-line-soft py-1.5 text-right">{formatVnd(d.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

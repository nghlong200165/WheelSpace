import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/schemas/order";

const STYLES: Record<OrderStatus, string> = {
  pending: "bg-accent text-white",
  confirmed: "bg-ink text-white",
  shipping: "bg-[#1f4e8a] text-white",
  completed: "bg-success text-white",
  cancelled: "bg-placeholder text-muted",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-block px-2.5 py-1 text-[10px] tracking-eyebrow whitespace-nowrap ${STYLES[status]}`}>
      {ORDER_STATUS_LABELS[status].toUpperCase()}
    </span>
  );
}

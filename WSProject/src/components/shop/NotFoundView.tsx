import Link from "next/link";
import { getNewArrivals } from "@/server/queries/storefront";
import { ArrowRightIcon } from "./icons";
import { EmptyState } from "./EmptyState";
import { ProductCard } from "./ProductCard";

// 404 body: the parked car, a way back, and the newest products so the visit doesn't end here.
// Without a title / text it reads as a generic "page not found".
export async function NotFoundView({
  title = "Lạc đường rồi",
  text = "Trang bạn tìm không tồn tại hoặc đã được chuyển đi. Quay lại bộ sưu tập, hoặc xem những mẫu mới về bên dưới.",
}: {
  title?: string;
  text?: string;
}) {
  const suggestions = await getNewArrivals(4);
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-24 px-4 pt-16 sm:px-8 sm:pt-20">
      <EmptyState large eyebrow="404" title={title} text={text}>
        <Link href="/products" className="btn-sweep inline-flex items-center gap-2.5 bg-ink px-7 py-4 text-[13px] tracking-[0.12em] text-white hover:text-white">
          XEM BỘ SƯU TẬP <ArrowRightIcon size={16} />
        </Link>
        <Link href="/" className="inline-flex items-center border border-ink px-7 py-4 text-[13px] tracking-[0.12em] transition-colors duration-300 hover:bg-ink hover:text-white">
          VỀ TRANG CHỦ
        </Link>
      </EmptyState>
      {suggestions.length > 0 && <Suggestions title="Mẫu mới về" products={suggestions} />}
    </div>
  );
}

// `narrow`: inside the catalog column (beside the filters), where four cards fit only from 1280px.
export function Suggestions({
  title,
  products,
  narrow = false,
}: {
  title: string;
  products: Awaited<ReturnType<typeof getNewArrivals>>;
  narrow?: boolean;
}) {
  return (
    <section className="flex flex-col gap-8">
      <h2 className="text-2xl font-light">{title}</h2>
      <div className={`grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 ${narrow ? "xl:grid-cols-4" : "lg:grid-cols-4"}`}>
        {products.map((p, i) => (
          <ProductCard key={p.id} product={p} index={i} sizes={narrow ? "(min-width: 1280px) 230px, (min-width: 1024px) 30vw, 50vw" : "(min-width: 1024px) 25vw, 50vw"} />
        ))}
      </div>
    </section>
  );
}

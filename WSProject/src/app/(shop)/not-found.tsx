import { NotFoundView } from "@/components/shop/NotFoundView";

// notFound() from a shop page (e.g. an unknown policy). The shop layout already draws the header
// and footer, unlike the root not-found, which handles URLs that match no page at all.
export default function ShopNotFound() {
  return <NotFoundView />;
}

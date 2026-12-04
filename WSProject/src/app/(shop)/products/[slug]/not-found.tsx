import { NotFoundView } from "@/components/shop/NotFoundView";

export default function ProductNotFound() {
  return (
    <NotFoundView
      title="Không tìm thấy sản phẩm"
      text="Mẫu này có thể đã ngừng bán hoặc đường dẫn không đúng. Xem các mẫu đang có, hoặc nhắn tin để chúng tôi kiểm tra nguồn order."
    />
  );
}

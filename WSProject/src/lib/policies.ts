import { formatVnd } from "./format";

// Store policy pages (/policies/<slug>). The wording is fixed here on purpose (owner's choice,
// 2026-12-04): change it in code. Text may hold internal links written as [text](/path).

export const POLICIES_UPDATED = "04/12/2026";

export type PolicyBlock = string | { list: string[] } | { steps: string[] };
export type PolicySection = { heading: string; blocks: PolicyBlock[] };
export type PolicyContext = { freeShippingThreshold: number | null };

type Policy = {
  slug: string;
  title: string;
  description: string;
  sections: (ctx: PolicyContext) => PolicySection[];
};

const returns: Policy = {
  slug: "returns",
  title: "Đổi trả & bảo hành",
  description: "Đổi trả trong 7 ngày khi hàng lỗi, giao sai mẫu hoặc hư hỏng do vận chuyển. Điều kiện và cách gửi yêu cầu.",
  sections: () => [
    {
      heading: "Thời hạn",
      blocks: ["Bạn có **7 ngày** kể từ ngày nhận hàng để báo lỗi và yêu cầu đổi trả."],
    },
    {
      heading: "Trường hợp được đổi trả",
      blocks: [
        {
          list: [
            "Giao sai mẫu, sai mã sản phẩm so với đơn đặt.",
            "Xe gãy, rời chi tiết, lỗi sơn hoặc lỗi sản xuất.",
            "Hộp, blister móp nặng, rách hoặc vỡ do vận chuyển.",
          ],
        },
        "**Hàng Lướt / Used** được bán đúng như ảnh và ghi chú tình trạng trên trang sản phẩm. Hàng loại này chỉ được đổi trả khi khác với mô tả hoặc bị hư hỏng do vận chuyển.",
      ],
    },
    {
      heading: "Không áp dụng đổi trả",
      blocks: [
        {
          list: [
            "Đổi ý, không còn thích mẫu, đặt nhầm mẫu.",
            "Hư hỏng sau khi nhận do sử dụng, rơi vỡ hoặc bảo quản.",
            "Không có video mở hộp, hoặc báo lỗi sau 7 ngày kể từ ngày nhận.",
          ],
        },
      ],
    },
    {
      heading: "Điều kiện",
      blocks: [
        {
          list: [
            "Có **video mở hộp** quay liên tục từ lúc gói hàng còn nguyên, thấy rõ mã vận đơn và sản phẩm.",
            "Giữ nguyên hộp, blister và phụ kiện đi kèm.",
          ],
        },
      ],
    },
    {
      heading: "Cách gửi yêu cầu",
      blocks: [
        {
          steps: [
            "Nhắn tin hoặc gọi cho shop (thông tin ở cuối trang), gửi mã đơn kèm video và ảnh lỗi.",
            "Shop kiểm tra và xác nhận trường hợp được đổi trả, hướng dẫn cách gửi hàng về.",
            "Shop nhận lại hàng và đổi sản phẩm cùng mẫu. Nếu mẫu đã hết, shop hoàn tiền bằng chuyển khoản.",
          ],
        },
        "Khi lỗi do shop hoặc do vận chuyển, **shop chịu phí ship cả chiều gửi về và chiều gửi lại**.",
      ],
    },
    {
      heading: "Bảo hành",
      blocks: [
        "Mô hình diecast là hàng trưng bày, không có bảo hành sau khi nhận ngoài các trường hợp đổi trả nêu trên.",
      ],
    },
  ],
};

const shipping: Policy = {
  slug: "shipping",
  title: "Vận chuyển & kiểm hàng",
  description: "Phí ship theo tỉnh thành, thời gian xử lý đơn, cách theo dõi đơn và kiểm hàng khi nhận.",
  sections: ({ freeShippingThreshold }) => [
    {
      heading: "Phạm vi và phí giao hàng",
      blocks: [
        "Shop giao hàng toàn quốc. Phí ship tính theo tỉnh / thành phố nhận hàng và hiện rõ trong giỏ hàng và trang thanh toán trước khi bạn đặt.",
        ...(freeShippingThreshold
          ? [`Đơn từ **${formatVnd(freeShippingThreshold)}** được miễn phí ship.`]
          : []),
      ],
    },
    {
      heading: "Xử lý đơn",
      blocks: [
        {
          list: [
            "Đơn thanh toán khi nhận hàng (COD): shop gọi hoặc nhắn tin xác nhận rồi mới gửi hàng.",
            "Đơn chuyển khoản: shop gửi hàng sau khi đã nhận được tiền.",
          ],
        },
        "Mỗi xe được bọc chống sốc trước khi đóng thùng để giữ hộp và blister nguyên vẹn.",
      ],
    },
    {
      heading: "Theo dõi đơn",
      blocks: [
        "Xem tình trạng đơn bất cứ lúc nào ở trang [Tra cứu đơn](/order-lookup), bằng mã đơn và số điện thoại đặt hàng.",
      ],
    },
    {
      heading: "Kiểm hàng khi nhận",
      blocks: [
        {
          list: [
            "Bạn **được kiểm tra bên ngoài** gói hàng, hộp và blister trước khi nhận và trả tiền.",
            "**Không bóc seal** hoặc mở blister khi chưa nhận hàng.",
            "Gói hàng móp, rách hoặc ướt nặng: bạn có thể từ chối nhận và báo ngay cho shop.",
          ],
        },
        "Khi mở hộp, hãy quay video liên tục để shop có căn cứ xử lý nếu có lỗi (xem [Đổi trả & bảo hành](/policies/returns)).",
      ],
    },
  ],
};

const payment: Policy = {
  slug: "payment",
  title: "Thanh toán",
  description: "Thanh toán khi nhận hàng (COD) hoặc chuyển khoản qua mã QR, nội dung chuyển khoản là mã đơn.",
  sections: () => [
    {
      heading: "Thanh toán khi nhận hàng (COD)",
      blocks: ["Bạn trả tiền mặt cho nhân viên giao hàng, gồm tiền hàng và phí ship như trên đơn."],
    },
    {
      heading: "Chuyển khoản qua mã QR",
      blocks: [
        {
          steps: [
            "Đặt hàng và chọn Chuyển khoản. Trang đặt hàng thành công hiện mã QR, số tài khoản và số tiền.",
            "Quét mã QR bằng app ngân hàng, hoặc chuyển khoản tay với **nội dung là mã đơn** (bỏ dấu gạch, ví dụ WS261202ABCD).",
            "Shop kiểm tra tài khoản và xác nhận đã nhận tiền. Tình trạng thanh toán cập nhật ở trang [Tra cứu đơn](/order-lookup).",
          ],
        },
        "Hàng được giữ cho đơn ngay khi bạn đặt. Nếu chuyển sai nội dung hoặc sai số tiền, hãy nhắn shop kèm ảnh biên lai.",
      ],
    },
    {
      heading: "Hoàn tiền",
      blocks: ["Khi đơn bị hủy hoặc được hoàn tiền theo chính sách đổi trả, shop chuyển khoản lại vào tài khoản bạn cung cấp."],
    },
    {
      heading: "An toàn",
      blocks: ["WheelSpace không thu thập thông tin thẻ ngân hàng. Shop không bao giờ hỏi mật khẩu hay mã OTP của bạn."],
    },
  ],
};

const privacy: Policy = {
  slug: "privacy",
  title: "Bảo mật thông tin",
  description: "Thông tin WheelSpace thu thập khi bạn đặt hàng, cách sử dụng, chia sẻ và bảo vệ thông tin đó.",
  sections: () => [
    {
      heading: "Thông tin shop thu thập",
      blocks: [
        {
          list: [
            "Khi đặt hàng: họ tên, số điện thoại, email (nếu có), địa chỉ giao hàng và ghi chú.",
            "Khi tạo tài khoản: các thông tin trên và mật khẩu. Mật khẩu được mã hóa một chiều, shop không xem được.",
            "Khi đăng nhập bằng Google: tên và email từ tài khoản Google của bạn.",
          ],
        },
      ],
    },
    {
      heading: "Mục đích sử dụng",
      blocks: [
        "Chỉ để xác nhận, đóng gói và giao đơn hàng, liên hệ khi cần và hỗ trợ đổi trả. Shop không gửi quảng cáo cho bạn.",
      ],
    },
    {
      heading: "Chia sẻ thông tin",
      blocks: [
        {
          list: [
            "Đơn vị vận chuyển nhận họ tên, số điện thoại và địa chỉ để giao hàng.",
            "Nhân viên shop xem đơn hàng qua hệ thống quản trị và kênh báo đơn nội bộ.",
          ],
        },
        "Shop **không bán, cho thuê hay trao đổi** thông tin của bạn với bên khác.",
      ],
    },
    {
      heading: "Cookie và bộ nhớ trình duyệt",
      blocks: [
        "Web dùng cookie để giữ phiên đăng nhập và lưu giỏ hàng ngay trên trình duyệt của bạn. Web không dùng cookie quảng cáo.",
      ],
    },
    {
      heading: "Bảo vệ thông tin",
      blocks: [
        "Kết nối được mã hóa (HTTPS). Tài khoản quản trị của shop đăng nhập bằng mật khẩu kèm bảo mật 2 lớp.",
      ],
    },
    {
      heading: "Quyền của bạn",
      blocks: [
        "Bạn xem và sửa thông tin cá nhân, địa chỉ trong trang Tài khoản. Muốn xóa tài khoản hoặc dữ liệu đơn hàng, hãy liên hệ shop (thông tin ở cuối trang).",
      ],
    },
  ],
};

export const POLICIES: Policy[] = [returns, shipping, payment, privacy];

export function getPolicy(slug: string): Policy | undefined {
  return POLICIES.find((p) => p.slug === slug);
}

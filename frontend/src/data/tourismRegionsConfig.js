// Cấu hình hiển thị cho 6 vùng du lịch (tên hiển thị, mô tả, trang khám phá).
// Khớp theo đúng thứ tự STT trong tinh_thuoc_vung_mien_Vietnam.csv (nguồn dữ liệu
// tỉnh/thành của từng vùng) — file này KHÔNG lặp lại danh sách tỉnh/thành,
// danh sách đó được nạp động từ CSV ở src/utils/vietnamRegions.js.
const TOURISM_REGIONS_CONFIG = {
  1: {
    id: "trung-du-mien-nui-bac-bo",
    name: "Trung du & Miền núi Bắc Bộ",
    description:
      "Vùng núi cao hùng vĩ với ruộng bậc thang, đèo mây và văn hóa các dân tộc thiểu số đặc sắc.",
    exploreUrl: "/destinations",
  },
  2: {
    id: "dong-bang-song-hong",
    name: "Đồng bằng sông Hồng",
    description:
      "Vùng đất của di sản nghìn năm văn hiến, phố cổ, vịnh biển kỳ quan và những cánh đồng lúa trù phú.",
    exploreUrl: "/destinations",
  },
  3: {
    id: "bac-trung-bo",
    name: "Bắc Trung Bộ",
    description:
      "Dải đất miền Trung với cố đô lịch sử, bãi biển dài và những di sản văn hóa - thiên nhiên thế giới.",
    exploreUrl: "/destinations",
  },
  4: {
    id: "nam-trung-bo-tay-nguyen",
    name: "Nam Trung Bộ & Tây Nguyên",
    description:
      "Nơi giao hòa giữa biển xanh cát trắng và cao nguyên đại ngàn, nổi tiếng với phố cổ và thành phố nghỉ dưỡng.",
    exploreUrl: "/destinations",
  },
  5: {
    id: "dong-nam-bo",
    name: "Đông Nam Bộ",
    description:
      "Vùng kinh tế năng động với đô thị sôi động, di tích lịch sử và những hồ nước, rừng cao su xanh mát.",
    exploreUrl: "/destinations",
  },
  6: {
    id: "dong-bang-song-cuu-long",
    name: "Đồng bằng sông Cửu Long",
    description:
      "Miền Tây sông nước với chợ nổi, vườn trái cây bạt ngàn và hệ sinh thái đất ngập nước đa dạng.",
    exploreUrl: "/destinations",
  },
};

export default TOURISM_REGIONS_CONFIG;

// 34 tỉnh, thành phố theo sắp xếp đơn vị hành chính có hiệu lực từ 01/07/2025.
// `merged` liệt kê các tỉnh cũ đã sáp nhập vào — giúp người dùng tìm bằng tên cũ.
// `note` là ghi chú nhanh của biên tập viên du lịch.

export const PROVINCES = [
  { id: "ha-noi", name: "Hà Nội", region: "bac", lat: 21.0285, lng: 105.8542, merged: [], note: "Thủ đô nghìn năm văn hiến: phố cổ, hồ Gươm, ẩm thực đường phố hàng đầu châu Á." },
  { id: "hue", name: "Huế", region: "trung", lat: 16.4637, lng: 107.5909, merged: [], note: "Cố đô triều Nguyễn, di sản UNESCO, nhã nhạc và ẩm thực cung đình." },
  { id: "lai-chau", name: "Lai Châu", region: "bac", lat: 22.3964, lng: 103.4582, merged: [], note: "Đèo Ô Quy Hồ, đỉnh Pu Ta Leng, ruộng bậc thang ít khách, săn mây." },
  { id: "dien-bien", name: "Điện Biên", region: "bac", lat: 21.386, lng: 103.023, merged: [], note: "Di tích lịch sử Điện Biên Phủ, mùa hoa ban tháng 3, cực Tây A Pa Chải." },
  { id: "son-la", name: "Sơn La", region: "bac", lat: 21.327, lng: 103.914, merged: [], note: "Cao nguyên Mộc Châu, đồi chè trái tim, mùa hoa mận - cải trắng." },
  { id: "lang-son", name: "Lạng Sơn", region: "bac", lat: 21.853, lng: 106.761, merged: [], note: "Núi Mẫu Sơn săn băng tuyết, động Tam Thanh, chợ Kỳ Lừa, vịt quay mắc mật." },
  { id: "quang-ninh", name: "Quảng Ninh", region: "bac", lat: 20.951, lng: 107.08, merged: [], note: "Vịnh Hạ Long, Bái Tử Long, Cô Tô, Yên Tử — biển đảo và thiền tông." },
  { id: "thanh-hoa", name: "Thanh Hóa", region: "bac", lat: 19.807, lng: 105.776, merged: [], note: "Pù Luông, thành nhà Hồ (UNESCO), biển Sầm Sơn, Hải Tiến." },
  { id: "nghe-an", name: "Nghệ An", region: "trung", lat: 18.673, lng: 105.692, merged: [], note: "Quê Bác Kim Liên, biển Cửa Lò, đảo chè Thanh Chương, Pù Mát." },
  { id: "ha-tinh", name: "Hà Tĩnh", region: "trung", lat: 18.342, lng: 105.905, merged: [], note: "Biển Thiên Cầm, Ngã ba Đồng Lộc, chùa Hương Tích, đặc sản kẹo cu đơ." },
  { id: "cao-bang", name: "Cao Bằng", region: "bac", lat: 22.666, lng: 106.257, merged: [], note: "Thác Bản Giốc, động Ngườm Ngao, hồ Thang Hen — non nước Cao Bằng." },
  { id: "tuyen-quang", name: "Tuyên Quang", region: "bac", lat: 21.823, lng: 105.214, merged: ["Hà Giang"], note: "Cao nguyên đá Đồng Văn, đèo Mã Pí Lèng, sông Nho Quế, Tân Trào." },
  { id: "lao-cai", name: "Lào Cai", region: "bac", lat: 21.705, lng: 104.875, merged: ["Yên Bái"], note: "Sa Pa - Fansipan, ruộng bậc thang Mù Cang Chải, Y Tý, hồ Thác Bà." },
  { id: "thai-nguyen", name: "Thái Nguyên", region: "bac", lat: 21.594, lng: 105.848, merged: ["Bắc Kạn"], note: "Hồ Ba Bể, đồi chè Tân Cương, hồ Núi Cốc." },
  { id: "phu-tho", name: "Phú Thọ", region: "bac", lat: 21.322, lng: 105.402, merged: ["Vĩnh Phúc", "Hòa Bình"], note: "Đền Hùng, Tam Đảo, thung lũng Mai Châu, hồ Hòa Bình." },
  { id: "bac-ninh", name: "Bắc Ninh", region: "bac", lat: 21.273, lng: 106.194, merged: ["Bắc Giang"], note: "Dân ca quan họ, chùa Bút Tháp, Đền Đô, Tây Yên Tử, vải thiều Lục Ngạn." },
  { id: "hung-yen", name: "Hưng Yên", region: "bac", lat: 20.646, lng: 106.051, merged: ["Thái Bình"], note: "Phố Hiến xưa, nhãn lồng, chùa Keo, biển Đồng Châu." },
  { id: "hai-phong", name: "Hải Phòng", region: "bac", lat: 20.8449, lng: 106.6881, merged: ["Hải Dương"], note: "Cát Bà - vịnh Lan Hạ, Đồ Sơn, Côn Sơn - Kiếp Bạc, bánh đa cua." },
  { id: "ninh-binh", name: "Ninh Bình", region: "bac", lat: 20.2506, lng: 105.9745, merged: ["Hà Nam", "Nam Định"], note: "Tràng An - Tam Cốc (UNESCO), Bái Đính, nhà thờ Phát Diệm, chùa Tam Chúc." },
  { id: "quang-tri", name: "Quảng Trị", region: "trung", lat: 17.468, lng: 106.622, merged: ["Quảng Bình"], note: "Vương quốc hang động Phong Nha - Kẻ Bàng, Thành cổ Quảng Trị, biển Nhật Lệ." },
  { id: "da-nang", name: "Đà Nẵng", region: "trung", lat: 16.0544, lng: 108.2022, merged: ["Quảng Nam"], note: "Biển Mỹ Khê, Bà Nà, Hội An, Mỹ Sơn, Cù Lao Chàm — tâm điểm miền Trung. Quản lý quần đảo Hoàng Sa." },
  { id: "quang-ngai", name: "Quảng Ngãi", region: "trung", lat: 15.12, lng: 108.8, merged: ["Kon Tum"], note: "Đảo Lý Sơn, Măng Đen 'Đà Lạt thứ hai', nhà rông Tây Nguyên." },
  { id: "gia-lai", name: "Gia Lai", region: "trung", lat: 13.776, lng: 109.223, merged: ["Bình Định"], note: "Quy Nhơn - Kỳ Co - Eo Gió, Biển Hồ Pleiku, tháp Chăm Bánh Ít." },
  { id: "khanh-hoa", name: "Khánh Hòa", region: "trung", lat: 12.2388, lng: 109.1967, merged: ["Ninh Thuận"], note: "Nha Trang, Vĩnh Hy, Bình Ba, đồi cát Nam Cương. Quản lý quần đảo Trường Sa." },
  { id: "lam-dong", name: "Lâm Đồng", region: "trung", lat: 11.9404, lng: 108.4583, merged: ["Đắk Nông", "Bình Thuận"], note: "Đà Lạt ngàn hoa, Mũi Né đồi cát, công viên địa chất Đắk Nông." },
  { id: "dak-lak", name: "Đắk Lắk", region: "trung", lat: 12.667, lng: 108.038, merged: ["Phú Yên"], note: "Thủ phủ cà phê Buôn Ma Thuột, Gành Đá Đĩa, Mũi Điện đón bình minh." },
  { id: "tp-hcm", name: "TP. Hồ Chí Minh", region: "nam", lat: 10.7769, lng: 106.7009, merged: ["Bình Dương", "Bà Rịa - Vũng Tàu"], note: "Đô thị năng động nhất, Côn Đảo, Vũng Tàu, Cần Giờ." },
  { id: "dong-nai", name: "Đồng Nai", region: "nam", lat: 10.945, lng: 106.824, merged: ["Bình Phước"], note: "Vườn quốc gia Cát Tiên, hồ Trị An, thác Giang Điền." },
  { id: "tay-ninh", name: "Tây Ninh", region: "nam", lat: 10.535, lng: 106.413, merged: ["Long An"], note: "Núi Bà Đen - nóc nhà Nam Bộ, Tòa Thánh Cao Đài, làng nổi Tân Lập." },
  { id: "can-tho", name: "Cần Thơ", region: "nam", lat: 10.0452, lng: 105.7469, merged: ["Sóc Trăng", "Hậu Giang"], note: "Chợ nổi Cái Răng, chùa Dơi, chùa Chén Kiểu, bún nước lèo." },
  { id: "vinh-long", name: "Vĩnh Long", region: "nam", lat: 10.253, lng: 105.972, merged: ["Bến Tre", "Trà Vinh"], note: "Xứ dừa Bến Tre, cù lao An Bình, ao Bà Om, chùa Khmer." },
  { id: "dong-thap", name: "Đồng Tháp", region: "nam", lat: 10.36, lng: 106.36, merged: ["Tiền Giang"], note: "Tràm Chim, đồng sen Tháp Mười, làng hoa Sa Đéc, chợ nổi Cái Bè." },
  { id: "ca-mau", name: "Cà Mau", region: "nam", lat: 9.176, lng: 105.15, merged: ["Bạc Liêu"], note: "Mũi Cà Mau - cực Nam, rừng đước, cánh đồng điện gió Bạc Liêu." },
  { id: "an-giang", name: "An Giang", region: "nam", lat: 10.012, lng: 105.08, merged: ["Kiên Giang"], note: "Đặc khu Phú Quốc, rừng tràm Trà Sư, núi Cấm, Hà Tiên." },
];

export const REGIONS = {
  bac: { name: "Miền Bắc", color: "#e11d48" },
  trung: { name: "Miền Trung & Tây Nguyên", color: "#f59e0b" },
  nam: { name: "Miền Nam", color: "#059669" },
};

// Chủ quyền biển đảo — luôn hiển thị trên bản đồ.
export const SOVEREIGNTY = [
  { name: "Quần đảo Hoàng Sa", sub: "TP. Đà Nẵng, Việt Nam", lat: 16.5, lng: 112.0 },
  { name: "Quần đảo Trường Sa", sub: "Tỉnh Khánh Hòa, Việt Nam", lat: 9.6, lng: 112.9 },
];

// Ảnh đại diện riêng cho từng tỉnh/thành, lấy từ image_34_Tinh_Thanh_Viet_Nam
// (mỗi tỉnh một file, tên file không đồng nhất nên cần tra theo bảng dưới).
const PROVINCE_IMAGE_FILE = {
  "An Giang": "download (1).jfif",
  "Bắc Ninh": "download.jfif",
  "Cao Bằng": "download.jfif",
  "Cà Mau": "download (1).jfif",
  "Cần Thơ": "download (1).jfif",
  "Gia Lai": "download (1).jfif",
  Huế: "download.jfif",
  "Hà Nội": "download.jfif",
  "Hà Tĩnh": "download (1).jfif",
  "Hưng Yên": "download (1).jfif",
  "Hải Phòng": "download.jfif",
  "Khánh Hòa": "download.jfif",
  "Lai Châu": "download (1).jfif",
  "Lào Cai": "download (1).jfif",
  "Lâm Đồng": "download.jfif",
  "Lạng Sơn": "download.jfif",
  "Nghệ An": "download (1).jfif",
  "Ninh Bình": "download.jfif",
  "Phú Thọ": "download (1).jfif",
  "Quảng Ngãi": "download.jfif",
  "Quảng Ninh": "download (1).jfif",
  "Quảng Trị": "download.jfif",
  "Sơn La": "download (1).jfif",
  "TP. Hồ Chí Minh": "download (1).jfif",
  "Thanh Hóa": "download.jfif",
  "Thái Nguyên": "download (1).jfif",
  "Tuyên Quang": "download (1).jfif",
  "Tây Ninh": "download.jfif",
  "Vĩnh Long": "download.jfif",
  "Điện Biên": "download.jfif",
  "Đà Nẵng": "download.jfif",
  "Đắk Lắk": "download (1).jfif",
  "Đồng Nai": "download (1).jfif",
  "Đồng Tháp": "download.jfif",
};

const FALLBACK_IMAGE = "/Post_34_Tinh_Thanh_Viet_Nam/bien_dao_VN.jpg";

export const getProvinceImage = (province) => {
  const file = PROVINCE_IMAGE_FILE[province];
  if (!file) return FALLBACK_IMAGE;
  return `/image_34_Tinh_Thanh_Viet_Nam/${encodeURIComponent(province)}/${encodeURIComponent(file)}`;
};

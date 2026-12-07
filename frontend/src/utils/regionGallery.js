import { getProvinceImage } from "./provinceImages";

// Lấy tối đa `limit` ảnh đại diện cho một vùng, dựa trên ảnh tỉnh/thành đã có
// sẵn trong provinceImages.js (không tạo dữ liệu/ảnh giả).
export function getRegionGalleryImages(region, limit = 5) {
  const images = [];
  for (const province of region.provinces) {
    const url = getProvinceImage(province.csvName);
    if (url) images.push({ url, alt: province.csvName });
    if (images.length >= limit) break;
  }
  return images;
}

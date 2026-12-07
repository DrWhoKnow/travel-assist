// Nguồn đánh giá.
// Mặc định: hiển thị bản tóm tắt do biên tập viên tổng hợp (trong data/destinations.js)
// + liên kết trực tiếp tới các trang đánh giá uy tín để người dùng đọc nhận xét gốc.
//
// Muốn hiển thị đánh giá "sống" (số sao, số lượt, trích đoạn) hãy dựng một API phía server
// (ví dụ dùng Google Places API / Tripadvisor Content API có khóa hợp lệ, tuân thủ điều khoản)
// rồi đặt biến môi trường VITE_REVIEWS_API. API cần trả về:
//   [{ source: "Google Maps", rating: 4.6, count: 12345, url: "...", snippets: ["..."] }]

const enc = encodeURIComponent;

export function reviewLinks(dest, provinceName) {
  const q = `${dest.name}, ${provinceName}`;
  return [
    { source: "Google Maps", desc: "Đánh giá & ảnh của du khách", url: `https://www.google.com/maps/search/?api=1&query=${enc(q)}` },
    { source: "Tripadvisor", desc: "Xếp hạng & nhận xét quốc tế", url: `https://www.tripadvisor.com.vn/Search?q=${enc(dest.name)}` },
    { source: "Wikipedia", desc: "Lịch sử, địa lý, di sản", url: `https://vi.wikipedia.org/w/index.php?search=${enc(dest.name)}` },
    { source: "Booking.com", desc: "Lưu trú & đánh giá chỗ ở", url: `https://www.booking.com/searchresults.vi.html?ss=${enc(q)}` },
  ];
}

export function streetViewUrl(dest) {
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${dest.lat},${dest.lng}`;
}

export function mapsDirectionsUrl(dest) {
  return `https://www.google.com/maps/dir/?api=1&destination=${dest.lat},${dest.lng}`;
}

export async function fetchLiveReviews(dest) {
  const api = import.meta.env.VITE_REVIEWS_API;
  if (!api) return null;
  try {
    const res = await fetch(`${api}?q=${enc(dest.name)}&lat=${dest.lat}&lng=${dest.lng}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

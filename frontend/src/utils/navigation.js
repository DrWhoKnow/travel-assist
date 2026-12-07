// Tạo liên kết chỉ đường Google Maps (Maps URLs) — không cần khóa API. Nút điều hướng ở trang địa điểm và
// liên kết trong chatbot đều dùng đúng hàm này để kết quả luôn giống nhau.
export const TRAVEL_MODES = [
  { value: "driving", label: "Ô tô / xe máy" },
  { value: "walking", label: "Đi bộ" },
  { value: "bicycling", label: "Xe đạp" },
  { value: "transit", label: "Công cộng" },
];

const isValidCoordinate = (lat, lng) =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);

// Ưu tiên tọa độ khi có và hợp lệ; nếu không thì dùng địa chỉ/tên đầy đủ.
export function formatPlace(place) {
  if (!place) return "";
  if (typeof place === "string") return place.trim();
  const lat = Number(place.lat);
  const lng = Number(place.lng);
  if (place.lat != null && place.lng != null && isValidCoordinate(lat, lng)) return `${lat},${lng}`;
  return (place.query || place.address || place.name || "").trim();
}

// origin rỗng -> Google Maps tự dùng vị trí hiện tại của người dùng.
export function buildDirectionsUrl({ origin, destination, mode = "driving" }) {
  const dest = formatPlace(destination);
  if (!dest) return null;
  const params = new URLSearchParams({ api: "1", destination: dest });
  const from = formatPlace(origin);
  if (from) params.set("origin", from);
  params.set("travelmode", TRAVEL_MODES.some((m) => m.value === mode) ? mode : "driving");
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function openDirections(options) {
  const url = buildDirectionsUrl(options);
  if (!url) return false;
  window.open(url, "_blank", "noopener,noreferrer");
  return true;
}

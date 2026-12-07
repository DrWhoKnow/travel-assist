import { parseCsv } from "./csv";
import TOURISM_REGIONS_CONFIG from "../data/tourismRegionsConfig";

const GEOJSON_URL = "/map/Vnmap.geojson";
const CSV_URL = "/map/tinh_thuoc_vung_mien_Vietnam.csv";

// Chuẩn hoá tên tỉnh/thành để khớp giữa CSV ("TP. Hồ Chí Minh", "Huế", ...) và
// tenTinh trong GeoJSON ("Thành phố Hồ Chí Minh", "Thành phố Huế", ...).
// Chỉ bỏ tiền tố hành chính + khoảng trắng + hoa/thường — KHÔNG bỏ dấu tiếng Việt,
// để tránh gộp nhầm các tỉnh khác nhau có tên gần giống khi bỏ dấu (ví dụ Đắk Lắk / Đắk Nông).
export function normalizeProvinceName(name) {
  return (name || "")
    .normalize("NFC")
    .replace(/^(tỉnh|thành phố trực thuộc tw|thành phố|tp\.?)\s+/i, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

// Tách chuỗi tự do kiểu:
// "Thành phố trực thuộc TW (2): Hà Nội, Hải Phòng.Các tỉnh (4): Quảng Ninh, Bắc Ninh, Hưng Yên, Ninh Bình."
// hoặc đơn giản: "Cao Bằng, Điện Biên, Lai Châu, ..., Phú Thọ."
// thành danh sách tên tỉnh/thành riêng lẻ.
function extractProvinceNames(rawList) {
  const cleaned = rawList
    .replace(/thành phố trực thuộc tw\s*\(\d+\)\s*:/gi, ",")
    .replace(/các tỉnh\s*\(\d+\)\s*:/gi, ",");

  return cleaned
    .split(",")
    .map((part) => part.replace(/\.+\s*$/, "").trim())
    .filter(Boolean);
}

async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Không tải được dữ liệu từ ${url} (HTTP ${response.status})`);
  }
  return response.text();
}

// Nạp CSV vùng/miền -> trả về danh sách vùng theo đúng dữ liệu gốc trong CSV,
// không hard-code/trùng lặp danh sách tỉnh ở nơi khác.
async function loadRegionsFromCsv() {
  const csvText = await fetchText(CSV_URL);
  const rows = parseCsv(csvText).filter((r) => r.length >= 3 && r[0]?.trim());
  const [, ...dataRows] = rows; // bỏ dòng header

  const regions = [];
  const seenProvinceKeys = new Map(); // key chuẩn hoá -> { csvName, regionOrder } để phát hiện trùng lặp

  dataRows.forEach((row) => {
    const [rawRegionName, , rawProvinceList] = row;
    const orderMatch = rawRegionName.match(/^(\d+)\./);
    const order = orderMatch ? Number(orderMatch[1]) : regions.length + 1;
    const config = TOURISM_REGIONS_CONFIG[order];

    const provinceNames = extractProvinceNames(rawProvinceList || "");
    const provinces = provinceNames.map((csvName) => {
      const key = normalizeProvinceName(csvName);
      if (seenProvinceKeys.has(key)) {
        // eslint-disable-next-line no-console
        console.warn(
          `[vietnamRegions] Tỉnh/thành "${csvName}" bị khai báo ở nhiều vùng trong CSV ` +
            `(vùng hiện tại: "${rawRegionName.trim()}", đã thấy trước đó ở: "${seenProvinceKeys.get(key).regionName}").`
        );
      } else {
        seenProvinceKeys.set(key, { csvName, regionName: rawRegionName.trim() });
      }
      return { csvName, key };
    });

    regions.push({
      order,
      csvName: rawRegionName.trim(),
      id: config?.id || `region-${order}`,
      name: config?.name || rawRegionName.trim(),
      description: config?.description || "",
      exploreUrl: config?.exploreUrl || "/destinations",
      provinces,
    });
  });

  regions.sort((a, b) => a.order - b.order);
  return regions;
}

async function loadGeoJson() {
  const text = await fetchText(GEOJSON_URL);
  return JSON.parse(text);
}

// Nạp đồng thời GeoJSON (ranh giới địa lý) + CSV (phân vùng du lịch), rồi khớp
// tên tỉnh/thành giữa hai nguồn. Trả về:
// - geojson: dữ liệu gốc, dùng để vẽ bản đồ
// - regions: danh sách 6 vùng (kèm provinces lấy từ CSV)
// - provinceKeyToRegionId: map tên tỉnh (đã chuẩn hoá) -> regionId, dùng để tô màu/khớp khi click
// - featureKeyMap: map feature GeoJSON -> { key, regionId }, build sẵn để không phải tính lại khi render
// - unmatched: các bản ghi không khớp được giữa CSV và GeoJSON (để báo cáo, không âm thầm bỏ qua)
export async function loadVietnamRegionsData() {
  const [geojson, regions] = await Promise.all([loadGeoJson(), loadRegionsFromCsv()]);

  const geojsonKeys = new Set(
    (geojson.features || []).map((f) => normalizeProvinceName(f.properties?.tenTinh))
  );

  const provinceKeyToRegionId = new Map();
  const csvProvincesNotInGeojson = [];

  regions.forEach((region) => {
    region.provinces.forEach(({ csvName, key }) => {
      if (!geojsonKeys.has(key)) {
        csvProvincesNotInGeojson.push({ csvName, region: region.name });
      }
      provinceKeyToRegionId.set(key, region.id);
    });
  });

  const csvKeys = new Set(provinceKeyToRegionId.keys());
  const geojsonProvincesNotInCsv = (geojson.features || [])
    .map((f) => f.properties?.tenTinh)
    .filter((tenTinh) => !csvKeys.has(normalizeProvinceName(tenTinh)));

  if (csvProvincesNotInGeojson.length > 0) {
    // eslint-disable-next-line no-console
    console.warn("[vietnamRegions] Tỉnh/thành có trong CSV nhưng không khớp với GeoJSON:", csvProvincesNotInGeojson);
  }
  if (geojsonProvincesNotInCsv.length > 0) {
    // eslint-disable-next-line no-console
    console.warn("[vietnamRegions] Tỉnh/thành có trong GeoJSON nhưng không khớp với CSV:", geojsonProvincesNotInCsv);
  }

  return {
    geojson,
    regions,
    provinceKeyToRegionId,
    unmatched: { csvProvincesNotInGeojson, geojsonProvincesNotInCsv },
  };
}

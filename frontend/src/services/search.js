// Tìm kiếm không dấu, hiểu câu tự nhiên kiểu "tôi muốn đi biển tháng 6".
import { DESTINATIONS } from "../data/destinations.js";
import { PROVINCES } from "../data/provinces.js";

export const norm = (s = "") =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

const STOP = new Set(
  "toi minh em anh chi ban muon den di o tai dau du lich choi mot cho nao the va co gi khong can ve tham quan xem kham pha dia diem noi tim kiem hay goi y nhung cac voi de thi la nhe a oi duoc giup diem".split(" ")
);

const SYNONYMS = {
  sai: ["sai gon"], saigon: ["sai gon"], hcm: ["ho chi minh"], tphcm: ["ho chi minh"],
  bien: ["bien", "dao", "beach"], beach: ["bien"], island: ["dao"], dao: ["dao"],
  nui: ["nui", "deo", "trekking"], mountain: ["nui"], pho: ["pho co"],
  lanh: ["mat me", "bang tuyet"], mat: ["mat me"], hang: ["hang dong"], cave: ["hang dong"],
  an: ["am thuc"], food: ["am thuc"], lich: ["lich su"], su: ["lich su"],
  halong: ["ha long"], hoian: ["hoi an"], sapa: ["sa pa"], dalat: ["da lat"], phuquoc: ["phu quoc"], hagiang: ["ha giang"], danang: ["da nang"], nhatrang: ["nha trang"], hue: ["hue"],
};

function parseMonths(text) {
  const months = new Set();
  const t = norm(text);
  const re = /thang (\d{1,2})(?: (\d{1,2}))?/g;
  let m;
  while ((m = re.exec(t))) {
    const a = +m[1];
    const b = m[2] ? +m[2] : a;
    if (a < 1 || a > 12 || b < 1 || b > 12) continue;
    for (let k = a; ; k = (k % 12) + 1) {
      months.add(k);
      if (k === b) break;
    }
  }
  return months;
}

// giữ dấu để phân biệt "biển" ≠ "Biên", "hồ" ≠ "Hà"…
const low = (s = "") => s.toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

const provinceById = Object.fromEntries(PROVINCES.map((p) => [p.id, p]));

const INDEX = DESTINATIONS.map((d) => {
  const p = provinceById[d.province];
  return {
    d,
    name: norm(d.name),
    compact: norm(d.name).replace(/ /g, ""),
    place: norm([p?.name, ...(p?.merged || []), d.oldProvince].filter(Boolean).join(" ")),
    tags: norm(d.tags.join(" ")),
    tagline: norm(d.tagline + " " + d.highlights.map((h) => h.name).join(" ")),
    body: norm(d.description + " " + d.food.join(" ")),
    months: parseMonths(d.bestTime),
    nameA: low(d.name),
    allA: " " + low([d.name, p?.name, ...(p?.merged || []), d.tags.join(" "), d.tagline, d.description, d.food.join(" "), d.highlights.map((h) => h.name).join(" ")].join(" ")) + " ",
  };
});

const has = (field, tok) => (" " + field + " ").includes(" " + tok) ;

export function search(query, { region } = {}) {
  const q = norm(query);
  if (!q) return [];
  const qMonths = new Set();
  const mm = q.match(/thang (\d{1,2})/g) || [];
  mm.forEach((x) => qMonths.add(+x.split(" ")[1]));
  const qNoMonth = q.replace(/thang \d{1,2}/g, " ");
  const qA = low(query).replace(/(tháng|thang) \d{1,2}/g, " ").replace(/\s+/g, " ").trim();
  const accented = qA !== norm(qA); // người dùng gõ có dấu
  const pairs = qA.split(" ").map((a) => [norm(a), a]).filter(([t]) => t && !STOP.has(t) && !/^\d+$/.test(t));
  let tokens = pairs.map(([t]) => t);
  const tokA = Object.fromEntries(pairs);
  const phrases = [];
  tokens.forEach((t) => SYNONYMS[t] && phrases.push(...SYNONYMS[t]));
  const qCompact = qNoMonth.replace(/ /g, "");

  const results = [];
  for (const it of INDEX) {
    if (region && it.d.region !== region) continue;
    let s = 0;
    const qt = qNoMonth.trim();
    const multi = qt.includes(" ");
    if (qt && it.name.includes(qt) && (!accented || it.nameA.includes(qA))) s += multi ? 25 : 4;
    // tên viết liền kiểu "halong", "sapa", "hoian"
    if (!multi && qCompact.length > 3 && !has(it.name, qCompact) && it.compact.includes(qCompact)) s += 20;
    for (const t of tokens) {
      if (t.length < 2) continue;
      let w = t.length <= 2 ? 0.4 : 1; // "ha", "an"… quá phổ biến
      const a = tokA[t];
      if (a && a !== t && !it.allA.includes(" " + a)) w *= 0.25; // khớp không dấu nhưng sai dấu
      if (has(it.name, t)) s += 6 * w;
      if (has(it.place, t)) s += 5 * w;
      if (has(it.tags, t)) s += 4 * w;
      if (has(it.tagline, t)) s += 2 * w;
      if (has(it.body, t)) s += 1 * w;
    }
    // cặp từ liền nhau ("ha long", "phu quoc") — tăng mạnh
    for (let i = 0; i < tokens.length - 1; i++) {
      const bi = tokens[i] + " " + tokens[i + 1];
      if (it.name.includes(bi)) s += 12;
      if (it.place.includes(bi)) s += 10;
      if (it.tags.includes(bi)) s += 6;
    }
    for (const ph of phrases) {
      if (it.tags.includes(ph)) s += 4;
      if (it.name.includes(ph)) s += 6;
    }
    if (qMonths.size) {
      const match = [...qMonths].some((m) => it.months.has(m));
      if (match) s += tokens.length ? 4 : 10;
      else if (!tokens.length) s = 0;
      else s *= 0.5;
    }
    if (s > 0) results.push({ d: it.d, raw: s, score: s + it.d.expertScore * 0.8 });
  }
  results.sort((a, b) => b.score - a.score);
  // bỏ các kết quả quá yếu so với kết quả tốt nhất (vd. "Quảng Bình" không nên ra "Hòa Bình")
  const top = Math.max(0, ...results.map((r) => r.raw));
  return results.filter((r) => r.raw >= top * 0.4).map((r) => r.d);
}

export function searchProvinces(query) {
  const q = norm(query);
  if (!q) return [];
  return PROVINCES.filter((p) => norm([p.name, ...p.merged].join(" ")).includes(q));
}

export function nearby(dest, n = 3) {
  const R = 6371, rad = Math.PI / 180;
  const dist = (a, b) => {
    const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  };
  return DESTINATIONS.filter((d) => d.id !== dest.id)
    .map((d) => ({ d, km: dist(dest, d) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, n);
}

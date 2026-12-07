const GUIDE_BASE_URL = "/Post_34_Tinh_Thanh_Viet_Nam";

function splitLines(text) {
  return text.replace(/\r\n/g, "\n").split("\n");
}

function hasColon(line) {
  return line.includes(":");
}

function findLineIndex(lines, exact) {
  return lines.findIndex((l) => l.trim() === exact);
}

function nextNonEmpty(lines, fromIdx) {
  let i = fromIdx;
  while (i < lines.length && lines[i].trim() === "") i++;
  return i;
}

function parseListItem(line) {
  const idx = line.indexOf(":");
  if (idx === -1) return { name: line.trim(), desc: "" };
  return { name: line.slice(0, idx).trim(), desc: line.slice(idx + 1).trim() };
}

export function parseGT(text, provinceName) {
  const lines = splitLines(text);
  const title = (lines[0] || provinceName || "").trim();
  const intro = (lines[1] || "").trim();

  const infoLabels = ["Thời điểm tốt nhất", "Khí hậu & thời tiết", "Cách di chuyển"];
  const info = {};
  let afterInfoIdx = 2;

  infoLabels.forEach((label) => {
    const idx = findLineIndex(lines, label);
    if (idx === -1) return;
    const value = (lines[idx + 1] || "").trim();
    const desc = (lines[idx + 2] || "").trim();
    info[label] = { value, desc };
    afterInfoIdx = Math.max(afterInfoIdx, idx + 3);
  });

  let idx = nextNonEmpty(lines, afterInfoIdx);

  // optional throwaway heading line like "Giới thiệu về X" / "Về X"
  if (idx < lines.length && !hasColon(lines[idx]) && lines[idx].trim().length < 60) {
    idx = nextNonEmpty(lines, idx + 1);
  }

  let mergedFrom = null;
  if (idx < lines.length && lines[idx].trim().startsWith("Được sáp nhập")) {
    mergedFrom = lines[idx].trim();
    idx = nextNonEmpty(lines, idx + 1);
  }

  // overview: consume prose blocks (separated by blank lines) until we hit
  // a no-colon line that is immediately followed by a colon-line (a section header)
  const overviewParts = [];
  while (idx < lines.length) {
    const blockStart = idx;
    while (idx < lines.length && lines[idx].trim() !== "") idx++;
    const block = lines.slice(blockStart, idx).join(" ").trim();
    const peek = nextNonEmpty(lines, idx);
    const isNextSectionHeader =
      peek < lines.length && !hasColon(lines[peek]) && hasColon(lines[peek + 1] || "");
    overviewParts.push(block);
    idx = nextNonEmpty(lines, idx);
    if (isNextSectionHeader) break;
    if (idx >= lines.length) break;
  }
  const overview = overviewParts.join("\n\n").trim();

  // remaining lines: sections, headers = no colon, items = has colon
  const sections = [];
  let current = null;
  for (; idx < lines.length; idx++) {
    const line = lines[idx];
    if (line.trim() === "") continue;
    if (!hasColon(line)) {
      current = { header: line.trim(), items: [] };
      sections.push(current);
    } else if (current) {
      current.items.push(parseListItem(line));
    }
  }

  const [attractions, activities, flavors, events] = sections;

  return {
    title,
    intro,
    bestTime: info["Thời điểm tốt nhất"] || { value: "", desc: "" },
    climate: info["Khí hậu & thời tiết"] || { value: "", desc: "" },
    transport: info["Cách di chuyển"] || { value: "", desc: "" },
    mergedFrom,
    overview,
    attractions: attractions || { header: "Các điểm tham quan hàng đầu", items: [] },
    activities: activities || { header: "Các hoạt động trải nghiệm hàng đầu", items: [] },
    flavors: flavors || { header: "Hương vị phải thử", items: [] },
    events: events || { header: "Sự kiện & Lễ hội", items: [] },
  };
}

function extractInfoBlocks(lines) {
  const infoLabels = ["Thời điểm tốt nhất", "Khí hậu & thời tiết", "Cách di chuyển"];
  const info = {};
  let afterInfoIdx = 2;
  infoLabels.forEach((label) => {
    const idx = findLineIndex(lines, label);
    if (idx === -1) return;
    const value = (lines[idx + 1] || "").trim();
    const desc = (lines[idx + 2] || "").trim();
    info[label] = { value, desc };
    afterInfoIdx = Math.max(afterInfoIdx, idx + 3);
  });
  return { info, afterInfoIdx };
}

// Sub-destination ("spotlight") files have no colon-delimited list sections —
// just a single "Điểm nổi bật tại X" block made of heading/paragraph pairs.
export function parseSpotlightGT(text, name) {
  const lines = splitLines(text);
  const title = (lines[0] || name || "").trim();
  const intro = (lines[1] || "").trim();

  const { info, afterInfoIdx } = extractInfoBlocks(lines);
  let idx = nextNonEmpty(lines, afterInfoIdx);

  let sectionTitle = "";
  if (idx < lines.length) {
    sectionTitle = lines[idx].trim();
    idx = nextNonEmpty(lines, idx + 1);
  }

  const highlights = [];
  while (idx < lines.length) {
    const heading = lines[idx].trim();
    idx = nextNonEmpty(lines, idx + 1);
    const blockStart = idx;
    while (idx < lines.length && lines[idx].trim() !== "") idx++;
    const body = lines.slice(blockStart, idx).join(" ").trim();
    if (heading) highlights.push({ heading, body });
    idx = nextNonEmpty(lines, idx);
  }

  return {
    title,
    intro,
    bestTime: info["Thời điểm tốt nhất"] || { value: "", desc: "" },
    climate: info["Khí hậu & thời tiết"] || { value: "", desc: "" },
    transport: info["Cách di chuyển"] || { value: "", desc: "" },
    sectionTitle,
    highlights,
  };
}

export async function loadProvinceGuide(provinceName) {
  const url = `${GUIDE_BASE_URL}/${encodeURIComponent(provinceName)}/GT.txt`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  if (!text || !text.trim()) throw new Error("empty file");
  return parseGT(text, provinceName);
}

export async function loadSpotlightGuide(provinceName, spotSlug) {
  const base = `${GUIDE_BASE_URL}/${encodeURIComponent(provinceName)}/${encodeURIComponent(spotSlug)}`;
  let res = await fetch(`${base}/GT.txt`);
  if (!res.ok) res = await fetch(`${base}/Gt.txt`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  if (!text || !text.trim()) throw new Error("empty file");
  return parseSpotlightGT(text, spotSlug);
}

export const HERO_IMAGE_URL = `${GUIDE_BASE_URL}/bien_dao_VN.jpg`;
export const ICON_CALENDAR_URL = `${GUIDE_BASE_URL}/dest-calendar.svg`;
export const ICON_THERMOMETER_URL = `${GUIDE_BASE_URL}/dest-thermometer.svg`;
export const ICON_TRANSIT_URL = `${GUIDE_BASE_URL}/dest-transit.svg`;

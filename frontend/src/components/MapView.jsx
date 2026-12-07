import { useEffect, useRef } from "react";
import L from "leaflet";
import { DESTINATIONS } from "../data/destinations.js";
import { PROVINCES, REGIONS, SOVEREIGNTY } from "../data/provinces.js";

const VN_BOUNDS = L.latLngBounds([8.3, 102.1], [23.4, 109.6]);

export default function MapView({ selected, highlightIds, province, onSelect, onProvince }) {
  const elRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef({});
  const provRef = useRef({});

  // khởi tạo bản đồ
  useEffect(() => {
    const map = L.map(elRef.current, {
      zoomControl: false,
      minZoom: 5,
      zoomSnap: 0.25,
      maxBounds: L.latLngBounds([2, 96], [27, 120]),
      worldCopyJump: false,
    });
    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    map.fitBounds(VN_BOUNDS, { padding: [20, 20] });

    // Chủ quyền biển đảo
    SOVEREIGNTY.forEach((s) => {
      L.marker([s.lat, s.lng], {
        interactive: false,
        icon: L.divIcon({ className: "sov-label", html: `<b>${s.name}</b><span>${s.sub}</span>`, iconSize: [190, 40], iconAnchor: [95, 20] }),
      }).addTo(map);
    });
    L.marker([13.5, 112.2], {
      interactive: false,
      icon: L.divIcon({ className: "sea-label", html: "BIỂN ĐÔNG", iconSize: [160, 24], iconAnchor: [80, 12] }),
    }).addTo(map);

    // tâm tỉnh (chấm nhỏ)
    PROVINCES.forEach((p) => {
      const m = L.circleMarker([p.lat, p.lng], { radius: 3, color: "#334155", weight: 1, fillColor: "#fff", fillOpacity: 1 })
        .bindTooltip(`<b>${p.name}</b>${p.merged.length ? `<br/><small>gồm ${p.merged.join(", ")} cũ</small>` : ""}`, { direction: "top" })
        .on("click", () => onProvince?.(p.id))
        .addTo(map);
      provRef.current[p.id] = m;
    });

    // điểm đến
    DESTINATIONS.forEach((d) => {
      const color = REGIONS[d.region].color;
      const m = L.marker([d.lat, d.lng], {
        icon: L.divIcon({
          className: "dest-pin",
          html: `<span class="pin" style="--c:${color}"><i></i></span>`,
          iconSize: [26, 34],
          iconAnchor: [13, 32],
        }),
        riseOnHover: true,
      })
        .bindTooltip(`<b>${d.name}</b><br/><small>${d.tagline}</small>`, { direction: "top", offset: [0, -28] })
        .on("click", () => onSelect?.(d.id))
        .addTo(map);
      markersRef.current[d.id] = m;
    });
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 100);
    return () => map.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // làm nổi điểm đến được chọn / kết quả tìm kiếm
  useEffect(() => {
    const set = highlightIds ? new Set(highlightIds) : null;
    Object.entries(markersRef.current).forEach(([id, m]) => {
      const el = m.getElement();
      if (!el) return;
      el.classList.toggle("dim", !!set && !set.has(id) && id !== selected);
      el.classList.toggle("active", id === selected);
      if (id === selected) m.setZIndexOffset(1000);
      else m.setZIndexOffset(0);
    });
    const map = mapRef.current;
    if (!map) return;
    if (selected) {
      const d = DESTINATIONS.find((x) => x.id === selected);
      map.flyTo([d.lat, d.lng], Math.max(map.getZoom(), 9), { duration: 1.4 });
    } else if (set && set.size) {
      const pts = DESTINATIONS.filter((d) => set.has(d.id)).map((d) => [d.lat, d.lng]);
      if (pts.length === 1) map.flyTo(pts[0], 9, { duration: 1.2 });
      else map.flyToBounds(L.latLngBounds(pts), { padding: [50, 50], duration: 1.2, maxZoom: 9 });
    } else if (province) {
      const p = PROVINCES.find((x) => x.id === province);
      if (p) map.flyTo([p.lat, p.lng], 8, { duration: 1.2 });
    } else {
      map.flyToBounds(VN_BOUNDS, { padding: [20, 20], duration: 1.2 });
    }
  }, [selected, highlightIds, province]);

  useEffect(() => {
    Object.entries(provRef.current).forEach(([id, m]) => {
      m.setStyle(id === province ? { radius: 7, fillColor: "#facc15", color: "#a16207", weight: 2 } : { radius: 3, fillColor: "#fff", color: "#334155", weight: 1 });
    });
  }, [province]);

  return <div ref={elRef} className="map" />;
}

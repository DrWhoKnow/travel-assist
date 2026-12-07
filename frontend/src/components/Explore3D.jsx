import { useEffect, useRef, useState } from "react";
import { Viewer } from "../three/Viewer.js";
import { SCENE_LABELS } from "../three/scenes.js";
import { streetViewUrl } from "../services/reviews.js";

const TIMES = [
  { id: "day", label: "☀️ Ngày" },
  { id: "sunset", label: "🌅 Hoàng hôn" },
  { id: "night", label: "🌙 Đêm" },
];

export default function Explore3D({ dest, provinceName, onClose }) {
  const hostRef = useRef(null);
  const viewerRef = useRef(null);
  const [active, setActive] = useState(null);
  const [time, setTime] = useState("day");
  const [rotate, setRotate] = useState(false);
  const [touring, setTouring] = useState(false);
  const [error, setError] = useState(null);
  const [panelOpen, setPanelOpen] = useState(true);

  useEffect(() => {
    let v;
    try {
      v = new Viewer(hostRef.current, { onHotspot: (i) => setActive(i) });
      v.load(dest);
      viewerRef.current = v;
      window.__viewer = v; // tiện kiểm thử
    } catch (e) {
      console.error(e);
      setError("Thiết bị không hỗ trợ WebGL — không thể hiển thị phòng 3D.");
    }
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      v?.dispose();
      viewerRef.current = null;
    };
  }, [dest, onClose]);

  const pick = (i) => {
    setActive(i);
    setTouring(false);
    viewerRef.current?.stopTour();
    viewerRef.current?.focus(i);
  };

  const toggleTour = () => {
    const v = viewerRef.current;
    if (!v) return;
    if (touring) {
      v.stopTour();
      setTouring(false);
    } else {
      setTouring(true);
      v.startTour((i) => setActive(i));
    }
  };

  const shot = () => {
    const url = viewerRef.current?.screenshot();
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = `${dest.id}-3d.png`;
    a.click();
  };

  const h = active != null ? dest.highlights[active] : null;

  return (
    <div className="x3d" role="dialog" aria-label={`Phòng 3D: ${dest.name}`}>
      <div ref={hostRef} className="x3d-canvas" />
      {error && <div className="x3d-error">{error}</div>}

      <header className="x3d-top">
        <div className="x3d-title">
          <small>Phòng 3D · {SCENE_LABELS[dest.scene]}</small>
          <h2>{dest.name}</h2>
          <span>{provinceName}</span>
        </div>
        <div className="x3d-tools">
          <div className="seg">
            {TIMES.map((t) => (
              <button key={t.id} className={time === t.id ? "on" : ""} onClick={() => { setTime(t.id); viewerRef.current?.setTime(t.id); }}>
                {t.label}
              </button>
            ))}
          </div>
          <button className={`tool ${rotate ? "on" : ""}`} onClick={() => { setRotate(!rotate); viewerRef.current?.setAutoRotate(!rotate); }}>⟳ Xoay</button>
          <button className={`tool ${touring ? "on" : ""}`} onClick={toggleTour}>{touring ? "⏸ Dừng tour" : "▶ Tham quan tự động"}</button>
          <button className="tool" onClick={() => { setActive(null); viewerRef.current?.resetView(); }}>⌂ Toàn cảnh</button>
          <button className="tool" onClick={shot} title="Lưu ảnh">📷</button>
          <a className="tool" href={streetViewUrl(dest)} target="_blank" rel="noreferrer" title="Mở ảnh 360° thực tế trên Google Street View">🌐 Ảnh 360° thật</a>
          <button className="tool close" onClick={onClose} aria-label="Đóng">✕</button>
        </div>
      </header>

      <aside className={`x3d-panel ${panelOpen ? "" : "closed"}`}>
        <button className="x3d-panel-toggle" onClick={() => setPanelOpen(!panelOpen)}>{panelOpen ? "‹" : "›"}</button>
        <h3>Điểm tham quan</h3>
        <ol>
          {dest.highlights.map((x, i) => (
            <li key={x.name}>
              <button className={active === i ? "on" : ""} onClick={() => pick(i)}>
                <span className="num">{i + 1}</span>
                {x.name}
              </button>
            </li>
          ))}
        </ol>
        <p className="hint">Kéo để xoay · Cuộn để phóng to · Chuột phải để di chuyển · Bấm nhãn vàng trong cảnh để xem chi tiết</p>
      </aside>

      {h && (
        <div className="x3d-card" key={active}>
          <div className="x3d-card-head">
            <span className="num">{active + 1}</span>
            <h4>{h.name}</h4>
            <button onClick={() => setActive(null)} aria-label="Đóng">✕</button>
          </div>
          <p>{h.desc}</p>
          <div className="x3d-card-nav">
            <button onClick={() => pick((active - 1 + dest.highlights.length) % dest.highlights.length)}>← Trước</button>
            <span>{active + 1}/{dest.highlights.length}</span>
            <button onClick={() => pick((active + 1) % dest.highlights.length)}>Tiếp →</button>
          </div>
        </div>
      )}
      <p className="x3d-note">Mô hình 3D minh họa cách điệu, dựng tự động theo đặc trưng địa hình — không phải bản sao tỷ lệ thực.</p>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { DESTINATIONS, destinationById } from "./data/destinations.js";
import { PROVINCES, REGIONS } from "./data/provinces.js";
import { search, searchProvinces, nearby } from "./services/search.js";
import { reviewLinks, mapsDirectionsUrl, fetchLiveReviews } from "./services/reviews.js";
import SearchBar from "./components/SearchBar.jsx";
import MapView from "./components/MapView.jsx";
import Explore3D from "./components/Explore3D.jsx";

const provinceById = Object.fromEntries(PROVINCES.map((p) => [p.id, p]));
const provName = (d) => provinceById[d.province]?.name ?? "";

const SCENE_ICON = {
  bay: "⛵", karst: "🛶", terraces: "🌾", mountain: "⛰️", waterfall: "💦", highland: "🌲", lake: "🏞️",
  oldtown: "🏮", citadel: "🏯", beach: "🏖️", dunes: "🏜️", delta: "🥥", forest: "🌳", cave: "🦇",
  temple: "🛕", monument: "🎖️", city: "🌆",
};
const SCENE_BG = {
  bay: "linear-gradient(135deg,#0f766e,#5eead4)", karst: "linear-gradient(135deg,#166534,#a3e635)",
  terraces: "linear-gradient(135deg,#a16207,#fde047)", mountain: "linear-gradient(135deg,#334155,#94a3b8)",
  waterfall: "linear-gradient(135deg,#0e7490,#a5f3fc)", highland: "linear-gradient(135deg,#14532d,#86efac)",
  lake: "linear-gradient(135deg,#065f46,#6ee7b7)", oldtown: "linear-gradient(135deg,#b45309,#fcd34d)",
  citadel: "linear-gradient(135deg,#991b1b,#fbbf24)", beach: "linear-gradient(135deg,#0369a1,#7dd3fc)",
  dunes: "linear-gradient(135deg,#c2410c,#fed7aa)", delta: "linear-gradient(135deg,#3f6212,#bef264)",
  forest: "linear-gradient(135deg,#14532d,#4ade80)", cave: "linear-gradient(135deg,#1c1917,#78716c)",
  temple: "linear-gradient(135deg,#7c2d12,#fdba74)", monument: "linear-gradient(135deg,#7f1d1d,#f87171)",
  city: "linear-gradient(135deg,#1e3a8a,#93c5fd)",
};

const QUICK = ["Biển đảo", "Ruộng bậc thang", "Phố cổ", "Hang động", "Đi tháng 10", "Mát mẻ", "Di sản UNESCO", "Ẩm thực"];
const CRITERIA = ["Cảnh quan", "Ẩm thực", "Dịch vụ", "Đáng tiền", "Dễ di chuyển"];

function readHash() {
  const m = location.hash.match(/^#\/(d|p)\/([\w-]+)(\/3d)?/);
  return m ? { kind: m[1], id: m[2], three: !!m[3] } : null;
}

export default function App() {
  const init = readHash();
  const [view, setView] = useState(init ? "explore" : "home");
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [region, setRegion] = useState(null);
  const [selected, setSelected] = useState(init?.kind === "d" && destinationById[init.id] ? init.id : null);
  const [province, setProvince] = useState(init?.kind === "p" ? init.id : null);
  const [tab, setTab] = useState("overview");
  const [side, setSide] = useState("list"); // list | provinces
  const [show3D, setShow3D] = useState(!!init?.three && init?.kind === "d");

  const dest = selected ? destinationById[selected] : null;

  // đồng bộ URL để chia sẻ link
  useEffect(() => {
    const h = dest ? `#/d/${dest.id}${show3D ? "/3d" : ""}` : province ? `#/p/${province}` : view === "explore" ? "#/kham-pha" : "";
    if (location.hash !== h) history.replaceState(null, "", h || location.pathname);
  }, [dest, province, show3D, view]);

  const results = useMemo(() => {
    if (submitted.trim()) return search(submitted, { region });
    let list = DESTINATIONS;
    if (region) list = list.filter((d) => d.region === region);
    if (province) list = list.filter((d) => d.province === province);
    return [...list].sort((a, b) => b.expertScore - a.expertScore);
  }, [submitted, region, province]);

  const provMatches = useMemo(() => (submitted.trim() ? searchProvinces(submitted) : []), [submitted]);

  const highlightIds = useMemo(() => {
    if (submitted.trim() || province || region) return results.map((d) => d.id);
    return null;
  }, [results, submitted, province, region]);

  const doSearch = (q) => {
    setSubmitted(q);
    setSelected(null);
    setProvince(null);
    setSide("list");
    setView("explore");
    // nếu khớp chính xác 1 điểm đến nổi bật → mở luôn
    const r = search(q);
    if (r.length === 1) setSelected(r[0].id);
  };

  const select = useCallback((id) => {
    setSelected(id);
    setTab("overview");
    setView("explore");
  }, []);

  const pickProvince = useCallback((id) => {
    setProvince(id);
    setSelected(null);
    setSubmitted("");
    setQuery("");
    setSide("list");
    setView("explore");
  }, []);

  const close3D = useCallback(() => setShow3D(false), []);

  if (view === "home") {
    return <Home query={query} setQuery={setQuery} onSearch={doSearch} onPick={select} onExplore={() => setView("explore")} />;
  }

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={() => { setView("home"); setSelected(null); setProvince(null); setSubmitted(""); setQuery(""); }}>
          <img src="./logo/vietnamDigitalTourism.png" alt="" />
          <span>Việt Nam <b>Du Ký</b></span>
        </button>
        <SearchBar value={query} onChange={setQuery} onSubmit={doSearch} />
        <div className="regions">
          <button className={!region ? "on" : ""} onClick={() => setRegion(null)}>Tất cả</button>
          {Object.entries(REGIONS).map(([k, r]) => (
            <button key={k} className={region === k ? "on" : ""} style={{ "--c": r.color }} onClick={() => setRegion(region === k ? null : k)}>
              <i style={{ background: r.color }} />{r.name}
            </button>
          ))}
        </div>
      </header>

      <main className="layout">
        <aside className="sidebar">
          {dest ? (
            <Detail
              d={dest}
              tab={tab}
              setTab={setTab}
              onBack={() => setSelected(null)}
              onOpen3D={() => setShow3D(true)}
              onPick={select}
              onProvince={pickProvince}
            />
          ) : (
            <>
              <div className="side-tabs">
                <button className={side === "list" ? "on" : ""} onClick={() => setSide("list")}>Điểm đến ({results.length})</button>
                <button className={side === "provinces" ? "on" : ""} onClick={() => setSide("provinces")}>34 tỉnh thành</button>
              </div>
              {side === "list" ? (
                <div className="side-scroll">
                  {(submitted || province) && (
                    <div className="filter-note">
                      {submitted && <>Kết quả cho “<b>{submitted}</b>”</>}
                      {province && (
                        <div className="prov-note">
                          <b>{provinceById[province].name}</b>
                          {provinceById[province].merged.length > 0 && <small> (gồm {provinceById[province].merged.join(", ")} cũ)</small>}
                          <p>{provinceById[province].note}</p>
                        </div>
                      )}
                      <button className="link" onClick={() => { setSubmitted(""); setQuery(""); setProvince(null); }}>Xóa lọc</button>
                    </div>
                  )}
                  {provMatches.length > 0 && (
                    <div className="prov-chips">
                      {provMatches.map((p) => (
                        <button key={p.id} onClick={() => pickProvince(p.id)}>📍 Tỉnh {p.name}</button>
                      ))}
                    </div>
                  )}
                  {results.length === 0 && (
                    <div className="empty">
                      Chưa tìm thấy điểm đến phù hợp. Thử “biển”, “núi”, “Hội An”, “tháng 10”… hoặc chọn một tỉnh ở tab <b>34 tỉnh thành</b>.
                    </div>
                  )}
                  {results.map((d) => (
                    <Card key={d.id} d={d} onClick={() => select(d.id)} />
                  ))}
                </div>
              ) : (
                <ProvinceList current={province} onPick={pickProvince} />
              )}
            </>
          )}
        </aside>
        <section className="map-wrap">
          <MapView selected={selected} highlightIds={highlightIds} province={province} onSelect={select} onProvince={pickProvince} />
          <div className="legend">
            {Object.values(REGIONS).map((r) => (
              <span key={r.name}><i style={{ background: r.color }} />{r.name}</span>
            ))}
          </div>
          {dest && (
            <button className="map-cta" onClick={() => setShow3D(true)}>
              <span>{SCENE_ICON[dest.scene]}</span> Vào phòng 3D: {dest.name}
            </button>
          )}
        </section>
      </main>
      {show3D && dest && <Explore3D dest={dest} provinceName={provName(dest)} onClose={close3D} />}
    </div>
  );
}

// ─────────────────────────── Trang chủ ───────────────────────────
function Home({ query, setQuery, onSearch, onPick, onExplore }) {
  const featured = ["vinh-ha-long", "hoi-an", "ha-giang", "phong-nha", "sa-pa", "phu-quoc", "trang-an-tam-coc", "co-do-hue"].map((id) => destinationById[id]);
  return (
    <div className="home">
      <div className="home-hero">
        <div className="home-bg" />
        <nav className="home-nav">
          <div className="brand"><img src="./logo/vietnamDigitalTourism.png" alt="" /><span>Việt Nam <b>Du Ký</b></span></div>
          <button className="btn-ghost" onClick={onExplore}>Mở bản đồ →</button>
        </nav>
        <div className="home-center">
          <p className="eyebrow">{DESTINATIONS.length} điểm đến · 34 tỉnh thành · Phòng 3D tương tác</p>
          <h1>Bạn muốn đến đâu<br /> ở <em>Việt Nam</em>?</h1>
          <p className="lead">Gõ hoặc <b>nói</b> nơi bạn muốn đến — bản đồ sẽ đưa bạn tới đó, rồi bước vào phòng 3D để khám phá từng góc, kèm tổng hợp đánh giá và kinh nghiệm của chuyên gia.</p>
          <SearchBar big value={query} onChange={setQuery} onSubmit={onSearch} autoFocus />
          <div className="quick">
            {QUICK.map((q) => (
              <button key={q} onClick={() => { setQuery(q); onSearch(q); }}>{q}</button>
            ))}
          </div>
        </div>
      </div>
      <section className="home-featured">
        <h2>Gợi ý của chuyên gia</h2>
        <div className="grid">
          {featured.map((d) => (
            <button key={d.id} className="feat" onClick={() => onPick(d.id)} style={{ background: SCENE_BG[d.scene] }}>
              <span className="feat-icon">{SCENE_ICON[d.scene]}</span>
              <span className="feat-score">{d.expertScore.toFixed(1)}</span>
              <div>
                <h3>{d.name}</h3>
                <p>{provName(d)}</p>
              </div>
            </button>
          ))}
        </div>
      </section>
      <footer className="home-foot">
        Bản đồ © OpenStreetMap. Tên tỉnh thành theo sắp xếp đơn vị hành chính từ 01/07/2025. Quần đảo Hoàng Sa và Trường Sa là của Việt Nam.
      </footer>
    </div>
  );
}

// ─────────────────────────── Thẻ điểm đến ───────────────────────────
function Card({ d, onClick }) {
  return (
    <button className="card" onClick={onClick}>
      <span className="card-thumb" style={{ background: SCENE_BG[d.scene] }}>{SCENE_ICON[d.scene]}</span>
      <span className="card-body">
        <b>{d.name}</b>
        <small>{provName(d)} · <span style={{ color: REGIONS[d.region].color }}>{REGIONS[d.region].name}</span></small>
        <em>{d.tagline}</em>
      </span>
      <span className="card-score">{d.expertScore.toFixed(1)}</span>
    </button>
  );
}

function ProvinceList({ current, onPick }) {
  const counts = useMemo(() => {
    const c = {};
    DESTINATIONS.forEach((d) => (c[d.province] = (c[d.province] || 0) + 1));
    return c;
  }, []);
  return (
    <div className="side-scroll">
      {Object.entries(REGIONS).map(([k, r]) => (
        <div key={k} className="prov-group">
          <h4 style={{ color: r.color }}>{r.name}</h4>
          {PROVINCES.filter((p) => p.region === k).map((p) => (
            <button key={p.id} className={`prov ${current === p.id ? "on" : ""}`} onClick={() => onPick(p.id)}>
              <span>
                <b>{p.name}</b>
                {p.merged.length > 0 && <small> + {p.merged.join(", ")}</small>}
                <em>{p.note}</em>
              </span>
              <i>{counts[p.id] || 0}</i>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────── Chi tiết điểm đến ───────────────────────────
function Detail({ d, tab, setTab, onBack, onOpen3D, onPick, onProvince }) {
  const p = provinceById[d.province];
  const [live, setLive] = useState(null);
  useEffect(() => {
    let alive = true;
    setLive(null);
    fetchLiveReviews(d).then((r) => alive && setLive(r));
    return () => { alive = false; };
  }, [d]);
  const near = useMemo(() => nearby(d, 3), [d]);
  const avg = (d.ratings.reduce((a, b) => a + b, 0) / d.ratings.length).toFixed(1);

  return (
    <div className="detail">
      <div className="detail-hero" style={{ background: SCENE_BG[d.scene] }}>
        <button className="back" onClick={onBack}>← Danh sách</button>
        <span className="detail-icon">{SCENE_ICON[d.scene]}</span>
        <h2>{d.name}</h2>
        <p className="detail-place">
          <button className="link-light" onClick={() => onProvince(p.id)}>📍 {p.name}</button>
          {p.merged.length > 0 && <small> (gồm {p.merged.join(", ")} cũ)</small>}
        </p>
        <p className="detail-tag">{d.tagline}</p>
      </div>
      <button className="btn-3d" onClick={onOpen3D}>
        <span className="cube">◈</span>
        <span><b>Khám phá phòng 3D</b><small>{d.highlights.length} điểm tham quan · ngày / hoàng hôn / đêm</small></span>
        <span>→</span>
      </button>
      <div className="tabs">
        {[["overview", "Tổng quan"], ["reviews", "Đánh giá"], ["tips", "Kinh nghiệm"]].map(([k, l]) => (
          <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      <div className="side-scroll detail-body">
        {tab === "overview" && (
          <>
            <p>{d.description}</p>
            <div className="facts">
              <div><small>Thời điểm đẹp</small><b>{d.bestTime}</b></div>
              <div><small>Nên ở</small><b>{d.duration}</b></div>
              <div><small>Chi phí</small><b>{d.budget}</b></div>
            </div>
            <h4>Điểm nhấn</h4>
            <ul className="hl">
              {d.highlights.map((h, i) => (
                <li key={h.name}><span className="num">{i + 1}</span><div><b>{h.name}</b><p>{h.desc}</p></div></li>
              ))}
            </ul>
            <h4>Gần đây</h4>
            <div className="near">
              {near.map(({ d: n, km }) => (
                <button key={n.id} onClick={() => onPick(n.id)}>
                  <span>{SCENE_ICON[n.scene]}</span><b>{n.name}</b><small>~{Math.round(km)} km</small>
                </button>
              ))}
            </div>
          </>
        )}
        {tab === "reviews" && (
          <>
            <div className="score-row">
              <div className="score-big"><b>{d.expertScore.toFixed(1)}</b><small>/10</small><span>Điểm chuyên gia</span></div>
              <div className="bars">
                {CRITERIA.map((c, i) => (
                  <div key={c} className="bar">
                    <span>{c}</span>
                    <i><em style={{ width: `${(d.ratings[i] / 5) * 100}%` }} /></i>
                    <b>{d.ratings[i].toFixed(1)}</b>
                  </div>
                ))}
                <small className="muted">Trung bình {avg}/5 theo 5 tiêu chí</small>
              </div>
            </div>
            {live && Array.isArray(live) && live.length > 0 && (
              <div className="live">
                <h4>Đánh giá trực tuyến</h4>
                {live.map((r) => (
                  <a key={r.source} href={r.url} target="_blank" rel="noreferrer" className="live-item">
                    <b>{r.source}</b> <span>★ {r.rating}</span> <small>({r.count?.toLocaleString("vi-VN")} lượt)</small>
                    {r.snippets?.slice(0, 2).map((s, i) => <q key={i}>{s}</q>)}
                  </a>
                ))}
              </div>
            )}
            <div className="proscons">
              <div className="pros">
                <h4>👍 Du khách thường khen</h4>
                <ul>{d.pros.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
              <div className="cons">
                <h4>👎 Du khách hay phàn nàn</h4>
                <ul>{d.cons.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            </div>
            <h4>Đọc đánh giá gốc từ nguồn uy tín</h4>
            <div className="sources">
              {reviewLinks(d, p.name).map((s) => (
                <a key={s.source} href={s.url} target="_blank" rel="noreferrer">
                  <b>{s.source}</b><small>{s.desc}</small><span>↗</span>
                </a>
              ))}
            </div>
            <p className="disclaimer">
              Điểm số và nhận xét ở trên là <b>bản tóm tắt biên tập</b> các chủ đề lặp lại trong đánh giá công khai của du khách và kinh nghiệm thực địa, không phải trích dẫn nguyên văn hay số liệu thời gian thực. Bấm vào các nguồn để đọc nhận xét gốc mới nhất.
            </p>
          </>
        )}
        {tab === "tips" && (
          <>
            <h4>💡 Lời khuyên của chuyên gia</h4>
            <ul className="tips">{d.tips.map((x) => <li key={x}>{x}</li>)}</ul>
            <h4>🍜 Nhất định phải thử</h4>
            <div className="food">{d.food.map((f) => <span key={f}>{f}</span>)}</div>
            <h4>🏷️ Chủ đề</h4>
            <div className="food tags">{d.tags.map((f) => <span key={f}>#{f}</span>)}</div>
            <a className="btn-outline" href={mapsDirectionsUrl(d)} target="_blank" rel="noreferrer">🧭 Chỉ đường trên Google Maps</a>
          </>
        )}
      </div>
    </div>
  );
}

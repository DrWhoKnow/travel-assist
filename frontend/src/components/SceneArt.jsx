import { memo, useId } from "react";

// Minh họa phong cảnh SVG dựng thủ tục cho từng loại địa hình — thay cho emoji.
// Mỗi điểm đến có `seed` riêng nên hình núi, mây, mặt trời không lặp lại.

const W = 400;
const H = 260;

// [trời trên, trời dưới, mặt trời, các lớp núi xa → gần, mặt nước]
const PALETTES = {
  bay:       { sky: ["#f4d9b8", "#f7efe2"], sun: "#f2a65a", layers: ["#a9c3bd", "#7aa39b", "#4d7f77", "#2c5d57"], water: "#6f9e98", kind: "karst" },
  karst:     { sky: ["#dfe8d2", "#f4f1e4"], sun: "#f0c36a", layers: ["#b4c9a6", "#86a77a", "#5b8456", "#33603a"], water: "#8fae8a", kind: "karst" },
  terraces:  { sky: ["#f6e3b4", "#fbf3dc"], sun: "#ef9d3c", layers: ["#c9c49a", "#a6a86a", "#7f8f43", "#55702c"], kind: "hills", terraces: true },
  mountain:  { sky: ["#cdd7e1", "#eef0ef"], sun: "#f3c27c", layers: ["#a7b4c2", "#7e8ea0", "#56667a", "#2f3d4f"], kind: "peaks" },
  waterfall: { sky: ["#cfe6e4", "#f1f6f0"], sun: "#f5cf74", layers: ["#a3c7bd", "#6fa597", "#3f7d6c", "#22574a"], kind: "hills", falls: true },
  highland:  { sky: ["#e3ebd3", "#f6f4e6"], sun: "#f1b85c", layers: ["#b9cfa1", "#8cb27a", "#5e8d55", "#355f35"], kind: "hills", trees: true },
  lake:      { sky: ["#dbe7df", "#f4f3ea"], sun: "#f0c879", layers: ["#a8c4b0", "#7aa48a", "#4d7f63", "#2b5a44"], water: "#86ae9c", kind: "hills" },
  oldtown:   { sky: ["#f7c98b", "#fbe8c8"], sun: "#e8743b", layers: ["#e2b37c", "#c98d55"], kind: "town", lanterns: true },
  citadel:   { sky: ["#f5d0a0", "#faecd6"], sun: "#d9542e", layers: ["#d9b58c", "#b98a5c"], kind: "citadel" },
  beach:     { sky: ["#bfe0ea", "#f3f1e6"], sun: "#f5c46a", layers: ["#9cc3c6", "#e9d6ad"], water: "#4f9fb0", kind: "beach" },
  dunes:     { sky: ["#f6c99a", "#fbe9d2"], sun: "#e2662f", layers: ["#eab384", "#dc9563", "#c67645", "#a85a30"], kind: "dunes" },
  delta:     { sky: ["#e9e6bf", "#f6f3e2"], sun: "#f0b44f", layers: ["#b7c58e", "#8ea65d"], water: "#a5a873", kind: "delta" },
  forest:    { sky: ["#d5e6cf", "#f1f4e7"], sun: "#f2d07c", layers: ["#a5c494", "#73a067", "#457a42", "#244f28"], kind: "hills", trees: true },
  cave:      { sky: ["#bcd9c6", "#e9f0df"], sun: "#f6e3a6", layers: ["#8fb49a", "#5d8a6c", "#3a6249"], kind: "cave" },
  temple:    { sky: ["#f3cfa4", "#faead4"], sun: "#e4793a", layers: ["#ddb38a", "#b98a63", "#8e6446"], kind: "temple" },
  monument:  { sky: ["#f0c7b2", "#f8e8dc"], sun: "#c8412f", layers: ["#d6aa95", "#b07f6b", "#7f5446"], kind: "monument" },
  city:      { sky: ["#f2c6a6", "#f6e5d6"], sun: "#e66a45", layers: ["#c9a8a6", "#8f7883", "#5a4b5e"], water: "#8b8395", kind: "city" },
};

function rng(seedStr) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) h = Math.imul(h ^ seedStr.charCodeAt(i), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// đường cong mượt (Catmull-Rom → Bézier) qua các điểm, rồi đóng xuống đáy
function smooth(pts, close = true) {
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return close ? `${d}L${W},${H}L0,${H}Z` : d;
}

function ridge(r, kind, base, amp) {
  const pts = [];
  if (kind === "karst") {
    // tháp đá vôi: các vòm hẹp, cao
    const towers = Array.from({ length: 4 + Math.floor(r() * 3) }, () => ({ c: r() * W, w: 14 + r() * 26, h: amp * (0.45 + r() * 0.55) }));
    for (let x = -10; x <= W + 10; x += 6) {
      let y = 0;
      for (const t of towers) y = Math.max(y, t.h * Math.exp(-(((x - t.c) / t.w) ** 4)));
      pts.push([x, base - y - amp * 0.06]);
    }
    return smooth(pts);
  }
  if (kind === "peaks") {
    let d = `M0,${base}`;
    let x = 0;
    while (x < W) {
      const w = 40 + r() * 70;
      d += `L${(x + w * (0.4 + r() * 0.2)).toFixed(1)},${(base - amp * (0.4 + r() * 0.6)).toFixed(1)}`;
      x += w;
      d += `L${x.toFixed(1)},${(base - amp * r() * 0.2).toFixed(1)}`;
    }
    return `${d}L${W},${H}L0,${H}Z`;
  }
  // đồi thoai thoải
  const n = 5 + Math.floor(r() * 3);
  for (let i = 0; i <= n; i++) pts.push([(i / n) * (W + 40) - 20, base - amp * (0.2 + r() * 0.8)]);
  return smooth(pts);
}

const Boat = ({ x, y, s = 1, c }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={c}>
    <path d="M-18 0 Q0 7 18 0 L14 -2 L-14 -2Z" />
    <path d="M-2 -2 L-2 -26 Q8 -20 12 -6 L-1 -4Z" opacity=".85" />
    <path d="M-3 -3 L-3 -22 Q-12 -14 -14 -5Z" opacity=".65" />
  </g>
);

const Tree = ({ x, y, h, c }) => <path d={`M${x} ${y - h} L${x + h * 0.32} ${y} L${x - h * 0.32} ${y}Z`} fill={c} />;

function Extras({ p, r, kind, ids }) {
  const ink = p.layers[p.layers.length - 1];
  const out = [];
  const g = 190; // đường chân trời mặt nước / mặt đất

  if (p.water) {
    out.push(<rect key="w" x="0" y={g} width={W} height={H - g} fill={`url(#${ids.water})`} />);
    for (let i = 0; i < 9; i++) {
      const y = g + 8 + r() * (H - g - 12);
      const x = r() * W;
      out.push(<rect key={`wl${i}`} x={x} y={y} width={20 + r() * 50} height="1.6" rx=".8" fill="#fff" opacity={0.25 + r() * 0.3} />);
    }
  }
  if (kind === "karst" && p.water) out.push(<Boat key="b" x={110 + r() * 180} y={g + 30} s={0.9} c={ink} />);

  if (p.terraces) {
    for (let i = 0; i < 9; i++) {
      const y = 150 + i * 13;
      out.push(<path key={`t${i}`} d={`M-10 ${y} Q${100 + r() * 60} ${y - 18 + r() * 8} 210 ${y - 4} T410 ${y - 10}`} stroke="#f4e7a8" strokeWidth="2" fill="none" opacity={0.5 + i * 0.04} />);
    }
  }
  if (p.falls) {
    out.push(
      <g key="f" opacity=".9">
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={180 + i * 9} y={92 + i * 4} width="5" height={110 - i * 6} rx="2.5" fill="#f2fbfa" opacity={0.6 + (i % 2) * 0.3} />
        ))}
        <ellipse cx="196" cy="205" rx="48" ry="9" fill="#f2fbfa" opacity=".7" />
      </g>
    );
  }
  if (p.trees) {
    for (let i = 0; i < 22; i++) {
      const x = r() * W;
      out.push(<Tree key={`tr${i}`} x={x} y={232 + r() * 30} h={26 + r() * 26} c={ink} />);
    }
  }
  if (kind === "town") {
    const roof = p.layers[1];
    let x = -10;
    let i = 0;
    while (x < W) {
      const w = 46 + r() * 30;
      const top = 150 + r() * 30;
      out.push(
        <g key={`h${i++}`}>
          <rect x={x + 4} y={top + 16} width={w - 8} height={H} fill="#e9c88f" />
          <path d={`M${x - 4} ${top + 18} Q${x + w / 2} ${top - 10} ${x + w + 4} ${top + 18}Z`} fill={roof} />
          <rect x={x + w / 2 - 7} y={top + 34} width="14" height="20" rx="2" fill="#7b4a2a" opacity=".6" />
        </g>
      );
      x += w;
    }
    for (let k = 0; k < 9; k++) {
      const lx = 20 + k * 44 + r() * 10;
      const ly = 120 + Math.sin(k) * 8;
      out.push(
        <g key={`l${k}`}>
          <line x1={lx} y1={ly - 14} x2={lx} y2={ly - 6} stroke="#6b3b22" strokeWidth="1" />
          <ellipse cx={lx} cy={ly} rx="7" ry="9" fill={k % 3 ? "#d8432c" : "#f0a640"} />
          <ellipse cx={lx} cy={ly} rx="12" ry="14" fill="#ffcf7a" opacity=".18" />
        </g>
      );
    }
    out.push(<path key="str" d="M0 108 Q100 130 200 110 T400 112" stroke="#6b3b22" strokeWidth="1" fill="none" opacity=".5" />);
  }
  if (kind === "citadel" || kind === "temple" || kind === "monument") {
    const c = ink;
    if (kind === "citadel") {
      out.push(
        <g key="gate" fill={c}>
          <rect x="0" y="200" width={W} height="60" />
          <rect x="120" y="150" width="160" height="56" />
          <path d="M108 152 Q200 120 292 152Z" />
          <rect x="150" y="122" width="100" height="22" />
          <path d="M140 124 Q200 98 260 124Z" />
          <path d="M180 206 V180 Q200 160 220 180 V206Z" fill={p.sky[1]} />
        </g>
      );
    } else if (kind === "temple") {
      const tiers = 7;
      out.push(
        <g key="pag" fill={c}>
          {Array.from({ length: tiers }, (_, i) => {
            const w = 70 - i * 7;
            const y = 214 - i * 18;
            return (
              <g key={i}>
                <rect x={200 - w / 2 + 6} y={y - 12} width={w - 12} height="14" />
                <path d={`M${200 - w / 2 - 6} ${y - 10} Q200 ${y - 22} ${200 + w / 2 + 6} ${y - 10}Z`} />
              </g>
            );
          })}
          <rect x="197" y="70" width="6" height="22" />
          <rect x="0" y="214" width={W} height="50" />
        </g>
      );
    } else {
      out.push(
        <g key="mon" fill={c}>
          <rect x="0" y="212" width={W} height="50" />
          <rect x="186" y="80" width="28" height="134" />
          <path d="M180 80 L200 56 L220 80Z" />
          <path d="M150 214 L160 190 H240 L250 214Z" />
          <path d="M200 30 l3 8 h8 l-6.5 5 2.5 8 -7 -5 -7 5 2.5 -8 -6.5 -5 h8z" fill="#f2c94c" />
        </g>
      );
    }
  }
  if (kind === "beach") {
    out.push(<path key="sand" d={`M0 225 Q120 205 240 218 T400 210 V${H} H0Z`} fill={p.layers[1]} />);
    out.push(<path key="foam" d="M0 224 Q120 204 240 217 T400 209" stroke="#fff" strokeWidth="2.5" fill="none" opacity=".8" />);
    const px = 300 + r() * 50;
    out.push(
      <g key="palm" stroke={ink === "#e9d6ad" ? "#3a5a40" : "#3a5a40"} fill="none" strokeLinecap="round">
        <path d={`M${px} 240 Q${px - 6} 190 ${px + 10} 140`} strokeWidth="5" />
        {[-70, -30, 10, 40, 80, 130].map((a, i) => (
          <path key={i} d={`M${px + 10} 140 q${Math.cos((a * Math.PI) / 180) * 30} ${Math.sin((a * Math.PI) / 180) * 18 - 6} ${Math.cos((a * Math.PI) / 180) * 50} ${Math.sin((a * Math.PI) / 180) * 30 + 12}`} strokeWidth="4" />
        ))}
      </g>
    );
    out.push(<Boat key="b" x={90 + r() * 100} y={196} s={0.7} c="#2f5d6a" />);
  }
  if (kind === "delta") {
    for (let i = 0; i < 4; i++) {
      const x = 30 + i * 105 + r() * 30;
      out.push(
        <g key={`palm${i}`} stroke="#3e5b25" strokeLinecap="round" fill="none">
          <path d={`M${x} 196 Q${x + 4} 160 ${x - 4} 128`} strokeWidth="3.5" />
          {[200, 240, 280, 320, 350].map((a, j) => (
            <path key={j} d={`M${x - 4} 128 q${Math.cos((a * Math.PI) / 180) * 18} ${Math.sin((a * Math.PI) / 180) * 12} ${Math.cos((a * Math.PI) / 180) * 34} ${Math.sin((a * Math.PI) / 180) * 10 + 16}`} strokeWidth="3" />
          ))}
        </g>
      );
    }
    out.push(
      <g key="sampan" fill="#4a3a22">
        <path d="M150 222 Q200 234 250 222 L244 218 H156Z" />
        <path d="M176 218 Q200 200 224 218Z" opacity=".8" />
        <path d="M198 206 l-8 -10 h16z" fill="#c9a45b" />
      </g>
    );
  }
  if (kind === "city") {
    let x = 0;
    let i = 0;
    while (x < W) {
      const w = 18 + r() * 28;
      const h = 40 + r() * 110;
      out.push(<rect key={`bd${i++}`} x={x} y={g - h} width={w - 3} height={h} fill={i % 3 ? p.layers[2] : p.layers[1]} />);
      if (r() > 0.5) for (let wy = g - h + 8; wy < g - 6; wy += 10) out.push(<rect key={`wn${i}-${wy}`} x={x + 4} y={wy} width={w - 11} height="2" fill="#ffd9a0" opacity=".55" />);
      x += w;
    }
    out.push(<rect key="tw" x="262" y="40" width="16" height="150" fill={p.layers[2]} />);
    out.push(<path key="twt" d="M262 40 L270 18 L278 40Z" fill={p.layers[2]} />);
  }
  if (kind === "cave") {
    out.push(
      <path
        key="arch"
        d={`M0 0 H${W} V${H} H0Z M60 ${H} C40 160 90 40 210 36 C320 32 370 150 350 ${H}Z`}
        fill="#1f2a24"
        fillRule="evenodd"
      />
    );
    out.push(<path key="beam" d="M170 40 L240 40 L300 260 L110 260Z" fill="#fff8d6" opacity=".18" />);
    out.push(<path key="stal" d="M0 0 H400 V12 L380 40 370 12 L350 30 340 10 L300 22 L280 8 L240 18 L210 6 L170 16 L140 6 L110 26 L90 8 L60 34 L40 10 L0 30Z" fill="#141c18" />);
  }
  if (kind === "dunes") {
    out.push(<path key="crest" d="M-10 190 Q120 140 260 176 T420 160" stroke="#fbe1c2" strokeWidth="1.5" fill="none" opacity=".7" />);
  }
  return out;
}

function SceneArt({ scene = "bay", seed = "x", className = "", night = false }) {
  const p = PALETTES[scene] || PALETTES.bay;
  const uid = useId().replace(/:/g, "");
  const ids = { sky: `s${uid}`, water: `w${uid}`, haze: `h${uid}` };
  const r = rng(`${scene}:${seed}`);
  const kind = p.kind;
  const sunX = 60 + r() * 280;
  const sunY = 50 + r() * 40;

  const ridgeKind = kind === "karst" ? "karst" : kind === "peaks" ? "peaks" : "hills";
  const nLayers = ["town", "citadel", "temple", "monument", "city", "beach", "delta"].includes(kind) ? 1 : p.layers.length;
  const layers = [];
  for (let i = 0; i < nLayers; i++) {
    const base = 130 + i * (nLayers > 1 ? 70 / (nLayers - 1) : 0) + (p.water ? 0 : 20) + (kind === "cave" ? 50 : 0);
    const amp = (kind === "karst" ? 120 : kind === "peaks" ? 110 : 60) * (1 - i * 0.12);
    layers.push(<path key={i} d={ridge(r, kind === "dunes" ? "hills" : ridgeKind, Math.min(base, 230), amp)} fill={p.layers[i]} opacity={i === 0 ? 0.85 : 1} />);
    if (i < nLayers - 1) layers.push(<rect key={`m${i}`} x="0" y={base - 20} width={W} height="60" fill={`url(#${ids.haze})`} opacity=".55" />);
  }

  return (
    <svg className={`scene-art ${className}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={ids.sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? "#1b2440" : p.sky[0]} />
          <stop offset="1" stopColor={night ? "#3b3f63" : p.sky[1]} />
        </linearGradient>
        <linearGradient id={ids.water} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.water || "#7aa"} stopOpacity=".85" />
          <stop offset="1" stopColor={p.layers[p.layers.length - 1]} />
        </linearGradient>
        <linearGradient id={ids.haze} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sky[1]} stopOpacity="0" />
          <stop offset=".5" stopColor={p.sky[1]} stopOpacity=".7" />
          <stop offset="1" stopColor={p.sky[1]} stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${ids.sky})`} />
      <circle cx={sunX} cy={sunY} r="46" fill={p.sun} opacity=".18" />
      <circle cx={sunX} cy={sunY} r="24" fill={night ? "#f4ecd0" : p.sun} opacity=".95" />
      {[0, 1].map((i) => {
        const cx = r() * W;
        const cy = 30 + r() * 50;
        return <path key={`c${i}`} d={`M${cx} ${cy} h60 a10 10 0 0 0 -14 -10 a16 16 0 0 0 -28 -4 a10 10 0 0 0 -18 14z`} fill="#fff" opacity=".55" />;
      })}
      {layers}
      <Extras p={p} r={r} kind={kind} ids={ids} />
    </svg>
  );
}

export default memo(SceneArt);

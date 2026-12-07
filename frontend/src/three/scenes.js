// Các "phòng 3D" theo chủ đề địa hình — mỗi điểm đến chọn một chủ đề + biến thể.
// Mỗi hàm dựng cảnh đẩy các điểm neo (anchors) theo thứ tự tương ứng với `highlights`.
import * as THREE from "three";
import { mat, mesh, colorAt, canvasTexture } from "./utils.js";
import {
  V, terrain, water, karst, palm, pine, tree, mangrove, boat, basketBoat, house, stiltHouse,
  tower, nightLight, cloud, birds, particles, pathTube, flag, gableRoof,
} from "./props.js";

// Điểm neo: theo thứ tự (mặc định) và/hoặc theo tên — highlight có `at: "tên"` sẽ dùng neo tên đó.
const A = (ctx, v, name) => {
  const p = v.clone ? v.clone() : v;
  if (name) ctx.named[name] = p;
  else ctx.anchors.push(p);
};

function hipRoof(w, d, h, color) {
  const geo = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1);
  geo.rotateY(Math.PI / 4);
  const m = mesh(geo, mat(color));
  m.scale.set(w * 1.15, h, d * 1.15);
  return m;
}

function pavilion(ctx, x, y, z, { w = 10, d = 8, h = 4, tiers = 2, wall = 0xb3312b, roof = 0xe3b23c, rot = 0 } = {}) {
  const g = new THREE.Group();
  let cy = 0;
  for (let i = 0; i < tiers; i++) {
    const s = 1 - i * 0.3;
    const b = mesh(new THREE.BoxGeometry(w * s * 0.8, h * 0.8, d * s * 0.8), mat(wall));
    b.position.y = cy + h * 0.4;
    g.add(b);
    const r = hipRoof(w * s, d * s, h * 0.6, roof);
    r.position.y = cy + h * 0.8 + h * 0.3;
    g.add(r);
    cy += h * 1.05;
  }
  g.position.set(x, y, z);
  g.rotation.y = rot;
  ctx.group.add(g);
  return { group: g, top: V(x, y + cy + 1, z) };
}

function scatter(ctx, n, fn, { r0 = 0, r1 = 120, avoid } = {}) {
  let placed = 0, tries = 0;
  while (placed < n && tries < n * 20) {
    tries++;
    const a = ctx.rng() * Math.PI * 2;
    const r = Math.sqrt(ctx.rng.range((r0 / r1) ** 2, 1)) * r1;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (avoid && avoid(x, z)) continue;
    fn(x, z, placed);
    placed++;
  }
}

function skyClouds(ctx, n = 8, y = 55) {
  for (let i = 0; i < n; i++) cloud(ctx, ctx.rng.range(-160, 160), y + ctx.rng.range(-8, 12), ctx.rng.range(-140, 60), ctx.rng.range(0.8, 1.6));
}

// ═════════════════════════ VỊNH (Hạ Long, Lan Hạ) ═════════════════════════
function bay(ctx, variant) {
  water(ctx, { color: variant === "lanha" ? 0x2fb3a3 : 0x2a8f92, size: 520, amp: 0.3 });
  const tops = [];
  scatter(ctx, 46, (x, z) => {
    const h = ctx.rng.range(12, 44);
    tops.push(karst(ctx, x, z, { h, r: ctx.rng.range(6, 13) }));
  }, { r0: 22, r1: 170, avoid: (x, z) => Math.abs(x) < 18 && z > -10 });
  tops.sort((a, b) => b.top.y - a.top.y);
  if (variant === "lanha") {
    tops.slice(0, 10).forEach(({ mesh: m }) => {
      const s = mesh(new THREE.CylinderGeometry(6, 8, 1.2, 10), mat(0xf1e2b8));
      s.position.set(m.position.x + 7, 0.2, m.position.z + 6);
      ctx.group.add(s);
    });
  }
  // du thuyền buồm nâu
  const cruises = [];
  for (let i = 0; i < 6; i++) cruises.push(boat(ctx, ctx.rng.range(-60, 60), ctx.rng.range(-30, 50), { len: 12, w: 3.5, sail: true, cabin: true, drift: 0.6 }));
  // kayak
  const kayaks = [];
  for (let i = 0; i < 5; i++) kayaks.push(boat(ctx, 10 + i * 3, 30 + ctx.rng.range(-3, 3), { len: 3.2, w: 0.8, color: ctx.rng.pick([0xffcc00, 0xff5a36, 0x2dd4bf]), drift: 0.4 }));
  // làng chài nổi
  const vx = -40, vz = 25;
  for (let i = 0; i < 7; i++) {
    const hx = vx + (i % 4) * 7, hz = vz + Math.floor(i / 4) * 9;
    const raft = mesh(new THREE.BoxGeometry(6.5, 0.6, 7), mat(0x7a5a3a));
    raft.position.set(hx, 0.3, hz);
    ctx.group.add(raft);
    house(ctx, hx, hz, { w: 4.5, d: 5, h: 3, y: 0.6, wall: ctx.rng.pick([0x5fa8d3, 0xe9e2cf, 0x9bc27a]), roof: 0x4a5a6a });
  }
  nightLight(ctx, vx + 10, 6, vz + 5, 0xffb35c, 60, 50);
  birds(ctx, 8, { y: 35 });
  skyClouds(ctx);
  // anchors: Sửng Sốt, Ti Tốp, kayak, Trống Mái, làng chài
  A(ctx, tops[1].mesh.position.clone().setY(8));
  A(ctx, tops[0].top);
  A(ctx, V(16, 3, 30));
  A(ctx, tops[4].top);
  A(ctx, V(vx + 10, 6, vz + 5));
  ctx.camera = { pos: V(0, 34, 95), target: V(0, 8, 0) };
}

// ═════════════════════════ SÔNG & NÚI ĐÁ VÔI (Tràng An) ═════════════════════════
function karstRiver(ctx) {
  const riverX = (z) => Math.sin(z * 0.03) * 22;
  const { noise } = ctx;
  terrain(ctx, {
    height: (x, z) => {
      const d = Math.abs(x - riverX(z));
      return d < 9 ? -1.5 : 0.6 + Math.min(1, (d - 9) * 0.3) * 0.4;
    },
    colors: (h, m, x, z) => {
      if (h < 0) return new THREE.Color(0x6b5b3a);
      const n = noise(Math.floor(x / 9) * 3.1, Math.floor(z / 7) * 2.3);
      return colorAt([[0, 0x6aa84f], [0.55, 0x9bc34a], [0.75, 0xd9c04a], [1, 0xe3b53a]], n);
    },
  });
  water(ctx, { color: 0x3c8f7a, size: 400, y: -0.3, amp: 0.08, opacity: 0.9 });
  const tops = [];
  scatter(ctx, 42, (x, z) => tops.push(karst(ctx, x, z, { h: ctx.rng.range(16, 42), r: ctx.rng.range(6, 12), y: -1 })), {
    r0: 10, r1: 150, avoid: (x, z) => Math.abs(x - riverX(z)) < 16,
  });
  tops.sort((a, b) => b.top.y - a.top.y);
  // hang xuyên thủy: vòm đá trên sông
  const arch = mesh(new THREE.TorusGeometry(10, 5, 8, 16, Math.PI), mat(0x8c8a7c));
  arch.position.set(riverX(-30), -1, -30);
  arch.rotation.y = Math.PI / 2 - 0.3;
  ctx.group.add(arch);
  const archTop = karst(ctx, riverX(-30), -30, { h: 14, r: 10, y: 8 });
  // thuyền nan trôi theo sông
  for (let i = 0; i < 7; i++) {
    const b = boat(ctx, 0, 0, { len: 4.5, w: 1.3, color: 0x4a6b7a, drift: 0 });
    const off = i * 30 + ctx.rng() * 10;
    ctx.anims.push((t) => {
      const z = 120 - ((t * 3 + off) % 240);
      b.position.x = riverX(z);
      b.position.z = z;
      b.rotation.y = Math.PI / 2 + Math.cos(z * 0.03) * 0.66 * 0.6;
    });
  }
  // Hang Múa: bậc đá + rồng (cờ)
  const mua = tops[0];
  const stairs = [];
  for (let i = 0; i <= 8; i++) {
    const a = i * 0.7;
    stairs.push(V(mua.mesh.position.x + Math.cos(a) * 11, (i / 8) * (mua.top.y - 1), mua.mesh.position.z + Math.sin(a) * 11));
  }
  pathTube(ctx, stairs, { r: 0.5, color: 0xd8d0b8 });
  flag(ctx, mua.top.x, mua.top.y - 1, mua.top.z, { h: 6 });
  // chùa Bái Đính & cố đô
  const temple = pavilion(ctx, 45, 0.6, 50, { w: 12, d: 9, tiers: 2, wall: 0x9b3b2b, roof: 0x6b4a3a });
  const tower3 = pavilion(ctx, 60, 0.6, 38, { w: 5, d: 5, h: 3.5, tiers: 5, wall: 0xb79a6a, roof: 0x5a4a3a });
  house(ctx, -50, 55, { w: 8, d: 10, h: 4, wall: 0xb79a6a, roof: 0x6b3a2a });
  house(ctx, -62, 50, { w: 6, d: 6, h: 3.5, wall: 0xb79a6a, roof: 0x6b3a2a });
  birds(ctx, 6);
  skyClouds(ctx);
  A(ctx, V(riverX(40), 2, 40));
  A(ctx, mua.top);
  A(ctx, tower3.top);
  A(ctx, V(-55, 8, 52));
  ctx.camera = { pos: V(20, 30, 110), target: V(0, 6, 0) };
  void temple; void archTop;
}

// ═════════════════════════ RUỘNG BẬC THANG ═════════════════════════
function terraces(ctx, variant) {
  const { noise } = ctx;
  const golden = variant === "golden";
  const valley = variant === "valley";
  const step = 1.6;
  terrain(ctx, {
    seg: 180,
    height: (x, z) => {
      let h = noise.fbm(x * 0.012 + 3, z * 0.012 + 7, 5) * 70 - 14;
      const d = Math.hypot(x, z);
      if (valley) h = Math.max(1, h * Math.min(1, d / 70) * 1.3);
      if (variant === "sapa") h += Math.max(0, 70 - Math.hypot(x + 60, z + 90)) * 1.1; // Fansipan
      return Math.max(0.5, Math.floor(h / step) * step);
    },
    colors: (h, m, x, z) => {
      const lvl = Math.floor(h / step);
      const n = noise(x * 0.05, z * 0.05);
      if (h > 75) return new THREE.Color(0x5a6b4a).lerp(new THREE.Color(0x8a9a8a), n);
      if (valley && h < 2.5) return new THREE.Color(0x7cbf4a).offsetHSL(0, 0, (n - 0.5) * 0.1);
      let base;
      if (golden) base = n > 0.35 ? 0xe0b43a : 0xc9c24a;
      else if (variant === "sapa") base = n > 0.7 ? 0xd7c24e : n > 0.25 ? 0x7fbf4a : 0x6aa8c8;
      else base = 0x8cc84b;
      const c = new THREE.Color(base);
      c.offsetHSL(0, 0, lvl % 2 ? -0.05 : 0.03);
      if (h > 48) c.lerp(new THREE.Color(0x2f5e33), Math.min(1, (h - 48) / 15));
      return c;
    },
  });
  // nhà người H'Mông/Thái
  const homes = [];
  for (let i = 0; i < 12; i++) {
    const x = ctx.rng.range(-50, 50), z = ctx.rng.range(-10, 60);
    homes.push(valley ? stiltHouse(ctx, x, z, { rot: ctx.rng() * 3 }) : house(ctx, x, z, { w: 4, d: 6, h: 3, wall: 0x9a7a55, roof: 0x5a4a3a, rot: ctx.rng() * 3 }));
  }
  scatter(ctx, 70, (x, z) => (ctx.heightAt(x, z) > 40 ? pine(ctx, x, z, { h: 8 }) : tree(ctx, x, z, { h: 6 })), { r1: 130 });
  // mây vờn núi
  for (let i = 0; i < 10; i++) cloud(ctx, ctx.rng.range(-150, 150), ctx.rng.range(30, 60), ctx.rng.range(-120, 40), ctx.rng.range(1, 2));
  particles(ctx, { count: 200, area: 200, y: [10, 40], size: 2.5, opacity: 0.25, speed: 0.6 });
  let peak = V(-60, ctx.heightAt(-60, -90) + 2, -90);
  if (variant === "sapa") {
    flag(ctx, peak.x, peak.y - 2, peak.z, { h: 6 });
    const cable = [V(30, ctx.heightAt(30, 40) + 6, 40), V(0, 50, -20), peak.clone().add(V(4, 4, 4))];
    pathTube(ctx, cable, { r: 0.15, color: 0x333333, segs: 60 });
    const curve = new THREE.CatmullRomCurve3(cable);
    for (let i = 0; i < 4; i++) {
      const cab = mesh(new THREE.BoxGeometry(2, 2, 2), mat(0xd62828));
      ctx.group.add(cab);
      ctx.anims.push((t) => cab.position.copy(curve.getPoint(((t * 0.02 + i / 4) % 1))).add(V(0, -1.4, 0)));
    }
  }
  // tìm đồi bậc thang cao vừa phải (đồi Mâm Xôi)
  let hill = V(0, 0, 0), best = 0;
  for (let i = 0; i < 300; i++) {
    const x = ctx.rng.range(-60, 60), z = ctx.rng.range(-40, 50), h = ctx.heightAt(x, z);
    if (h > best && h < 45) { best = h; hill = V(x, h + 2, z); }
  }
  if (valley) {
    // guồng nước
    const wheel = mesh(new THREE.TorusGeometry(3, 0.25, 6, 18), mat(0x8a6a3a));
    wheel.position.set(10, 4, 30);
    ctx.group.add(wheel);
    ctx.anims.push((t) => (wheel.rotation.z = t * 0.6));
  }
  A(ctx, peak);
  A(ctx, hill);
  A(ctx, homes[0].position.clone().add(V(0, 7, 0)));
  A(ctx, V(70, ctx.heightAt(70, -30) + 3, -30));
  A(ctx, homes[1].position.clone().add(V(0, 7, 0)));
  birds(ctx, 6, { y: 60 });
  ctx.camera = { pos: V(30, 70, 120), target: V(0, 15, 0) };
}

// ═════════════════════════ NÚI / ĐÈO ═════════════════════════
function mountain(ctx, variant) {
  const { noise } = ctx;
  const hagiang = variant === "hagiang";
  const frost = variant === "frost";
  terrain(ctx, {
    seg: 180,
    height: (x, z) => {
      const ridge = 1 - Math.abs(noise.fbm(x * 0.01, z * 0.01, 4) * 2 - 1);
      let h = ridge * 75 + noise.fbm(x * 0.04, z * 0.04, 3) * 12;
      const canyon = Math.abs(x - Math.sin(z * 0.025) * 25);
      if (hagiang) h *= Math.min(1, 0.15 + canyon / 40);
      return h;
    },
    colors: (h, m, x, z) => {
      const n = noise(x * 0.2, z * 0.2);
      if (frost && h / m > 0.8 && noise(x * 0.15, z * 0.15) > 0.4) return new THREE.Color(0xf4f8ff).lerp(new THREE.Color(0x9aa89a), noise(x * 0.3, z * 0.3) * 0.5);
      if (hagiang && n > 0.62 && h > 15) return new THREE.Color(0x8d8f86); // đá tai mèo
      return colorAt([[0, 0x55803f], [0.45, 0x3d6b38], [0.8, 0x6b7a55], [1, 0x9a9a8a]], h / m);
    },
  });
  if (hagiang) water(ctx, { color: 0x1fa89a, y: 4, size: 400, amp: 0.1, opacity: 0.95 });
  // con đèo uốn lượn trên sườn núi
  const road = [];
  for (let i = 0; i <= 26; i++) {
    const z = -110 + i * 8.5;
    const x = 40 + Math.sin(i * 0.55) * 14;
    road.push(V(x, ctx.heightAt(x, z) + 0.8, z));
  }
  pathTube(ctx, road, { r: 0.9, color: 0x55524d, segs: 200 });
  // xe máy di chuyển trên đèo
  const curve = new THREE.CatmullRomCurve3(road);
  for (let i = 0; i < 3; i++) {
    const bike = mesh(new THREE.BoxGeometry(1.6, 1.2, 0.6), mat(ctx.rng.pick([0xff4d4d, 0x2b6cb0, 0xf59e0b])));
    ctx.group.add(bike);
    ctx.anims.push((t) => {
      const p = curve.getPoint((t * 0.01 + i / 3) % 1);
      bike.position.copy(p).add(V(0, 1.2, 0));
    });
  }
  // đỉnh cao nhất
  let peak = V(0, 0, 0);
  for (let i = 0; i < 400; i++) {
    const x = ctx.rng.range(-110, 110), z = ctx.rng.range(-110, 40), h = ctx.heightAt(x, z);
    if (h > peak.y) peak = V(x, h, z);
  }
  flag(ctx, peak.x, peak.y - 0.5, peak.z, { h: hagiang ? 9 : 6 });
  const homes = [];
  for (let i = 0; i < 8; i++) {
    const x = -30 + ctx.rng.range(-15, 15), z = 50 + ctx.rng.range(-15, 15);
    homes.push(house(ctx, x, z, { w: 5, d: 7, h: 3, wall: 0xb89a72, roof: 0x5a4a3a, rot: ctx.rng() * 3 }));
  }
  scatter(ctx, 60, (x, z) => (frost ? pine(ctx, x, z) : tree(ctx, x, z, { h: 5, color: 0x3f7a3a })), { r1: 130 });
  if (!hagiang) {
    // biển mây
    const sea = mesh(new THREE.PlaneGeometry(500, 500), mat(0xffffff, { opacity: 0.55, roughness: 1 }), { cast: false, receive: false });
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = 22;
    ctx.group.add(sea);
    ctx.anims.push((t) => (sea.position.y = 22 + Math.sin(t * 0.2) * 1.5));
  }
  skyClouds(ctx, 10, 90);
  birds(ctx, 5, { y: 90 });
  A(ctx, road[12].clone().add(V(0, 3, 0)));
  A(ctx, peak.clone().add(V(0, 9, 0)));
  A(ctx, homes[0].position.clone().add(V(0, 7, 0)));
  A(ctx, homes[3].position.clone().add(V(0, 7, 0)));
  A(ctx, V(Math.sin(0) * 25, 8, 0));
  ctx.camera = { pos: V(-60, 95, 140), target: V(10, 25, -10) };
}

// ═════════════════════════ THÁC NƯỚC ═════════════════════════
function waterfall(ctx) {
  const { noise } = ctx;
  terrain(ctx, {
    height: (x, z) => {
      const n = noise.fbm(x * 0.03, z * 0.03, 3) * 6;
      if (z < -30) return 26 + n + (z < -60 ? noise.fbm(x * 0.01, z * 0.01) * 50 : 0);
      if (z < -18) return 16 + n * 0.5;
      if (z < -8) return 8 + n * 0.4;
      return Math.max(-3, n - 3 + Math.max(0, Math.abs(x) - 60) * 0.5);
    },
    colors: (h, m, x, z) => (h < 0 ? new THREE.Color(0x5b6b4a) : colorAt([[0, 0x6c8a4a], [0.3, 0x3f7a3a], [1, 0x2f5a33]], h / m).offsetHSL(0, 0, (noise(x * 0.3, z * 0.3) - 0.5) * 0.1)),
  });
  water(ctx, { color: 0x2fa6a0, y: 0, size: 400, amp: 0.15 });
  // dải thác: plane có texture cuộn
  const tex = canvasTexture(128, 256, (c, w, h) => {
    c.fillStyle = "rgba(200,235,245,0.6)";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      c.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.6})`;
      c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 10 + Math.random() * 40);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const fallMat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, opacity: 0.9, roughness: 0.3, side: THREE.DoubleSide, depthWrite: false });
  const tiers = [[-30, 26, 16], [-18, 16, 8], [-8, 8, 0]];
  tiers.forEach(([z, top, bot]) => {
    for (let k = 0; k < 6; k++) {
      const x = -62 + k * 24 + ctx.rng.range(-3, 3);
      const w = ctx.rng.range(14, 22);
      const f = mesh(new THREE.PlaneGeometry(w, top - bot + 3, 1, 4), fallMat, { cast: false });
      f.position.set(x, (top + bot) / 2, z + 2.2);
      f.rotation.x = -0.12;
      ctx.group.add(f);
    }
  });
  ctx.anims.push((t) => (tex.offset.y = (t * 0.9) % 1));
  particles(ctx, { count: 500, area: 140, y: [0, 12], size: 1.4, opacity: 0.45 });
  for (let i = 0; i < 4; i++) boat(ctx, ctx.rng.range(-30, 30), ctx.rng.range(12, 30), { len: 5, w: 1.8, color: 0x9a8a5a, drift: 0.5 });
  scatter(ctx, 80, (x, z) => tree(ctx, x, z, { h: ctx.rng.range(5, 9) }), { r1: 140, avoid: (x, z) => z > -35 && z < 40 && Math.abs(x) < 70 });
  const cave = karst(ctx, 85, -10, { h: 30, r: 14, y: 0 });
  const temple = pavilion(ctx, -85, ctx.heightAt(-85, -45), -45, { w: 9, d: 7, tiers: 2, wall: 0xa0522d, roof: 0x8a6a3a });
  const lake = mesh(new THREE.CircleGeometry(10, 20), mat(0x1f9bb0, { roughness: 0.1 }));
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(-20, ctx.heightAt(-20, -80) + 0.6, -80);
  ctx.group.add(lake);
  skyClouds(ctx);
  birds(ctx, 6);
  A(ctx, V(0, 18, -18));
  A(ctx, V(85, 12, -10));
  A(ctx, temple.top);
  A(ctx, lake.position.clone().add(V(0, 4, 0)));
  ctx.camera = { pos: V(0, 30, 95), target: V(0, 10, -15) };
  void cave;
}

// ═════════════════════════ CAO NGUYÊN (Đà Lạt, Mộc Châu, BMT) ═════════════════════════
function highland(ctx, variant) {
  const { noise } = ctx;
  const lakeR = variant === "tea" ? 0 : 28;
  terrain(ctx, {
    seg: 160,
    height: (x, z) => {
      let h = noise.fbm(x * 0.015, z * 0.015, 4) * 34;
      const d = Math.hypot(x - 5, z - 10);
      if (lakeR && d < lakeR + 15) h = Math.min(h, -2 + Math.max(0, d - lakeR) * 0.5);
      return h;
    },
    colors: (h, m, x, z) => {
      if (h < 0) return new THREE.Color(0x7a6a4a);
      const n = noise(x * 0.1, z * 0.1);
      if (variant === "coffee") return colorAt([[0, 0x8a5a3a], [0.4, 0x5a7a3a], [1, 0x3f6b33]], n * 0.5 + h / m * 0.5);
      if (variant === "tea") return colorAt([[0, 0x6fae3f], [1, 0x4f8f33]], n);
      return colorAt([[0, 0x6c9a45], [0.6, 0x4d7f3c], [1, 0x3a6b35]], h / m);
    },
  });
  if (lakeR) water(ctx, { color: 0x4f8fa8, y: 0, size: 300, amp: 0.08 });
  // Hàng chè / cà phê (instanced)
  if (variant === "tea" || variant === "coffee") {
    const geo = variant === "tea" ? new THREE.SphereGeometry(1, 6, 4) : new THREE.IcosahedronGeometry(1.1, 0);
    const im = new THREE.InstancedMesh(geo, mat(variant === "tea" ? 0x2f7a2f : 0x2e5e2a), 2600);
    const m4 = new THREE.Matrix4();
    let k = 0;
    for (let z = -110; z < 110 && k < 2600; z += 3.2) {
      for (let x = -110; x < 110 && k < 2600; x += 2.2) {
        const xx = x + Math.sin(z * 0.08) * 6;
        const h = ctx.heightAt(xx, z);
        if (h < 1) continue;
        m4.compose(V(xx, h + 0.5, z), new THREE.Quaternion(), V(1.1, 0.8, 1.4));
        im.setMatrixAt(k++, m4);
      }
    }
    im.count = k;
    im.castShadow = true;
    im.receiveShadow = true;
    ctx.group.add(im);
  }
  // rừng thông
  scatter(ctx, variant === "pine" || variant === "dalat" ? 160 : 50, (x, z) => pine(ctx, x, z, { h: ctx.rng.range(8, 14) }), {
    r1: 130, avoid: (x, z) => Math.hypot(x - 5, z - 10) < lakeR + 6,
  });
  // nhà, biệt thự
  const homes = [];
  const pastel = [0xf7d6e0, 0xfff1c1, 0xc9e4de, 0xf2c6a0, 0xe8e8ff];
  for (let i = 0; i < (variant === "dalat" ? 18 : 8); i++) {
    const a = ctx.rng() * Math.PI * 2, r = ctx.rng.range(lakeR + 12, lakeR + 45);
    const x = 5 + Math.cos(a) * r, z = 10 + Math.sin(a) * r;
    homes.push(variant === "coffee" && i === 0
      ? stiltHouse(ctx, x, z)
      : house(ctx, x, z, { w: 5, d: 6, h: 4, floors: variant === "dalat" ? 2 : 1, wall: ctx.rng.pick(pastel), roof: ctx.rng.pick([0xb5452e, 0x3a5a7a, 0x6b4a3a]), rot: -a + Math.PI / 2 }));
  }
  // vườn hoa
  if (variant === "dalat" || variant === "tea") {
    const geo = new THREE.BufferGeometry();
    const pts = [], cols = [];
    const palette = [0xff5fa2, 0xffd23f, 0xffffff, 0xb388ff, 0xff7f50];
    for (let i = 0; i < 2500; i++) {
      const x = ctx.rng.range(-90, -40), z = ctx.rng.range(30, 80);
      pts.push(x, ctx.heightAt(x, z) + 0.6, z);
      const c = new THREE.Color(ctx.rng.pick(palette));
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    ctx.group.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.3, vertexColors: true })));
  }
  if (variant === "dalat") {
    // ga Đà Lạt
    const st = house(ctx, 60, -40, { w: 18, d: 8, h: 5, wall: 0xf6e7b0, roof: 0x7a3b2e });
    for (let i = 0; i < 3; i++) {
      const g = gableRoof(5, 8, 5, 0x7a3b2e);
      g.position.set(-6 + i * 6, 5, 0);
      st.add(g);
    }
    for (let i = 0; i < 12; i++) nightLight(ctx, 5 + Math.cos(i / 2) * 32, 4, 10 + Math.sin(i / 2) * 32, 0xffcf8a, 20, 25);
  }
  for (let i = 0; i < 8; i++) cloud(ctx, ctx.rng.range(-150, 150), ctx.rng.range(20, 40), ctx.rng.range(-120, 40), 1.4);
  particles(ctx, { count: 200, area: 200, y: [2, 15], size: 3, opacity: 0.2 });
  let hill = V(0, 0, 0);
  for (let i = 0; i < 300; i++) {
    const x = ctx.rng.range(-100, 100), z = ctx.rng.range(-100, 60), h = ctx.heightAt(x, z);
    if (h > hill.y) hill = V(x, h, z);
  }
  A(ctx, lakeR ? V(5, 3, 10) : homes[0].position.clone().add(V(0, 8, 0)));
  A(ctx, hill.clone().add(V(0, 4, 0)));
  A(ctx, variant === "dalat" ? V(60, 12, -40) : homes[1].position.clone().add(V(0, 8, 0)));
  A(ctx, homes[2].position.clone().add(V(0, 8, 0)));
  A(ctx, homes[3].position.clone().add(V(0, 8, 0)));
  birds(ctx, 5);
  ctx.camera = { pos: V(40, 55, 120), target: V(0, 5, 0) };
}

// ═════════════════════════ HỒ GIỮA NÚI (Ba Bể) ═════════════════════════
function lake(ctx) {
  const { noise } = ctx;
  terrain(ctx, {
    height: (x, z) => {
      const d = Math.hypot(x * 0.8, z * 1.2);
      return d < 60 ? -4 : (d - 60) * 0.25 + noise.fbm(x * 0.02, z * 0.02) * 20;
    },
    colors: (h, m) => colorAt([[0, 0x6b8a45], [0.3, 0x3f7a3a], [1, 0x2f5e33]], h / m),
  });
  water(ctx, { color: 0x2f7f7a, y: 0, size: 400, amp: 0.1 });
  const tops = [];
  scatter(ctx, 24, (x, z) => tops.push(karst(ctx, x, z, { h: ctx.rng.range(18, 40), r: ctx.rng.range(8, 13), y: 0 })), { r0: 70, r1: 140 });
  const islet = karst(ctx, 12, -8, { h: 8, r: 6, y: -1 });
  const arch = mesh(new THREE.TorusGeometry(8, 4, 8, 16, Math.PI), mat(0x8c8a7c));
  arch.position.set(-55, -1, -20);
  arch.rotation.y = Math.PI / 2;
  ctx.group.add(arch);
  karst(ctx, -55, -20, { h: 12, r: 9, y: 6 });
  const homes = [];
  for (let i = 0; i < 9; i++) homes.push(stiltHouse(ctx, 50 + (i % 3) * 9, 40 + Math.floor(i / 3) * 10, { rot: ctx.rng() * 0.6 }));
  for (let i = 0; i < 5; i++) boat(ctx, ctx.rng.range(-30, 30), ctx.rng.range(-20, 30), { len: 6, w: 1.5, color: 0x5a4a3a, drift: 0.7 });
  scatter(ctx, 60, (x, z) => tree(ctx, x, z), { r0: 75, r1: 140 });
  const pond = mesh(new THREE.CircleGeometry(6, 16), mat(0x2a9fb0, { roughness: 0.1 }));
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(-30, ctx.heightAt(-30, 75) + 0.6, 75);
  ctx.group.add(pond);
  particles(ctx, { count: 200, area: 160, y: [1, 10], size: 3, opacity: 0.2 });
  skyClouds(ctx);
  birds(ctx);
  A(ctx, V(-55, 6, -20));
  A(ctx, pond.position.clone().add(V(0, 4, 0)));
  A(ctx, islet.top);
  A(ctx, homes[4].position.clone().add(V(0, 8, 0)));
  ctx.camera = { pos: V(0, 45, 110), target: V(0, 3, 0) };
}

// ═════════════════════════ PHỐ CỔ (Hội An, Hà Nội) ═════════════════════════
function oldtown(ctx, variant) {
  const hoian = variant === "hoian";
  const ground = mesh(new THREE.PlaneGeometry(1600, 1600), mat(hoian ? 0xb8a585 : 0x9a958c), { cast: false });
  ground.rotation.x = -Math.PI / 2;
  ctx.group.add(ground);
  ctx.heightAt = () => 0;
  const walls = hoian ? [0xf2c94c, 0xe9b949, 0xf5d77a, 0xe8c46a] : [0xe8d7b9, 0xd9c19a, 0xc9a97a, 0xf0e0c0, 0xb7c9c7];
  const roofs = hoian ? [0x7a3b26, 0x6b3a2a] : [0x5a3a2a, 0x7a4a3a, 0x444444];
  const houses = [];
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 12; i++) {
      const x = -66 + i * 11;
      const floors = hoian ? ctx.rng.int(1, 2) : ctx.rng.int(2, 4);
      houses.push(house(ctx, x, side * 10, { w: hoian ? 9 : 5, d: 10, h: 4, floors, wall: ctx.rng.pick(walls), roof: ctx.rng.pick(roofs), rot: side > 0 ? Math.PI : 0, lanterns: true }));
    }
  }
  // dây đèn lồng ngang phố
  const colors = [0xff3b30, 0xffcc00, 0xff6f3c, 0x9b5de5, 0x00c2ff, 0x2ecc71];
  for (let k = 0; k < 9; k++) {
    const x = -60 + k * 15;
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const c = ctx.rng.pick(colors);
      const m = mat(c, { emissive: c, emissiveIntensity: 0.3, unique: true });
      ctx.nightMats.push(m);
      const l = mesh(new THREE.SphereGeometry(0.5, 8, 6), m, { cast: false });
      l.scale.y = 1.3;
      l.position.set(x, 8 - Math.sin(t * Math.PI) * 2, -8 + t * 16);
      ctx.group.add(l);
    }
    nightLight(ctx, x, 6, 0, 0xffa14a, 30, 30);
  }
  let bridgeAnchor, lakeAnchor;
  if (hoian) {
    water(ctx, { color: 0x4a7a6a, y: 0, size: 400, amp: 0.05 });
    ground.geometry.dispose();
    ground.geometry = new THREE.PlaneGeometry(1600, 800);
    ground.position.set(0, 0.3, -378); // phủ z ∈ [-178, 22], phía trước là sông Hoài
    // Chùa Cầu
    const br = new THREE.Group();
    const deck = mesh(new THREE.BoxGeometry(6, 1, 18), mat(0x8a4a2a));
    deck.position.y = 2;
    br.add(deck);
    const cover = mesh(new THREE.BoxGeometry(5.5, 3, 16), mat(0xb5452e));
    cover.position.y = 4;
    br.add(cover);
    const r = gableRoof(5.5, 16, 2.6, 0x5a3a2a);
    r.rotation.y = 0;
    r.position.y = 5.5;
    br.add(r);
    br.position.set(-80, 0, 0);
    br.rotation.y = Math.PI / 2;
    ctx.group.add(br);
    bridgeAnchor = V(-80, 10, 0);
    // kênh nhỏ chảy ra sông dưới Chùa Cầu
    const canal = mesh(new THREE.PlaneGeometry(12, 120), mat(0x4a7a6a, { roughness: 0.15 }), { cast: false });
    canal.rotation.x = -Math.PI / 2;
    canal.position.set(-80, 0.35, -38);
    ctx.group.add(canal);
    // dãy phố phía sau + cây xanh
    for (let i = 0; i < 12; i++) house(ctx, -66 + i * 11, -34, { w: 9, d: 10, h: 4, floors: ctx.rng.int(1, 2), wall: ctx.rng.pick(walls), roof: ctx.rng.pick(roofs), lanterns: ctx.rng() > 0.5 });
    scatter(ctx, 50, (x, z) => tree(ctx, x, z, { h: ctx.rng.range(6, 10), y: 0.3 }), { r0: 60, r1: 170, avoid: (x, z) => z > 18 || Math.abs(x + 80) < 10 });
    // thuyền + đèn hoa đăng
    for (let i = 0; i < 6; i++) boat(ctx, ctx.rng.range(-60, 60), ctx.rng.range(30, 50), { len: 6, w: 1.8, color: 0x2a5a4a, drift: 0.6 });
    for (let i = 0; i < 60; i++) {
      const c = ctx.rng.pick([0xffb347, 0xff6b6b, 0xffe066]);
      const m = mat(c, { emissive: c, emissiveIntensity: 0.6, unique: true });
      ctx.nightMats.push(m);
      const fl = mesh(new THREE.ConeGeometry(0.4, 0.5, 5), m, { cast: false });
      const x0 = ctx.rng.range(-90, 90), z0 = ctx.rng.range(30, 70), ph = ctx.rng() * 10;
      fl.position.set(x0, 0.5, z0);
      ctx.group.add(fl);
      ctx.anims.push((t) => {
        fl.position.x = ((x0 + t * 1.2 + 100) % 200) - 100;
        fl.position.y = 0.5 + Math.sin(t * 2 + ph) * 0.08;
      });
    }
    // rừng dừa Bảy Mẫu
    for (let i = 0; i < 18; i++) palm(ctx, 80 + ctx.rng.range(-12, 12), 40 + ctx.rng.range(-8, 20), { h: 6, y: 0 });
    pavilion(ctx, 25, 0, -26, { w: 10, d: 6, h: 4, tiers: 2, wall: 0xc0392b, roof: 0x2e7d32 });
  } else {
    // Hồ Gươm, cầu Thê Húc, Tháp Rùa
    const lakeM = mesh(new THREE.CircleGeometry(40, 40), mat(0x4f7f6a, { roughness: 0.15, metalness: 0.2 }), { cast: false });
    lakeM.scale.set(1, 1.6, 1);
    lakeM.rotation.x = -Math.PI / 2;
    lakeM.position.set(0, 0.05, 70);
    ctx.group.add(lakeM);
    const bridgePts = [];
    for (let i = 0; i <= 10; i++) bridgePts.push(V(-30 + i * 2.5, 0.6 + Math.sin((i / 10) * Math.PI) * 3, 40 + i * 1.2));
    pathTube(ctx, bridgePts, { r: 0.9, color: 0xd62828, emissive: 0xff3b30 });
    pavilion(ctx, -2, 0, 53, { w: 6, d: 6, h: 3, tiers: 1, wall: 0xa0522d, roof: 0x5a3a2a });
    const turtle = pavilion(ctx, 8, 0, 85, { w: 3.5, d: 3, h: 3, tiers: 3, wall: 0xcfc6a8, roof: 0x6b6b5a });
    lakeAnchor = turtle.top;
    bridgeAnchor = V(-18, 7, 46);
    // đường tàu
    for (const off of [-0.7, 0.7]) {
      const rail = mesh(new THREE.BoxGeometry(160, 0.3, 0.2), mat(0x777777, { metalness: 0.7 }));
      rail.position.set(0, 0.2, -45 + off);
      ctx.group.add(rail);
    }
    for (let i = 0; i < 12; i++) house(ctx, -66 + i * 11, -54, { w: 5, d: 8, h: 4, floors: 3, wall: ctx.rng.pick(walls), roof: 0x5a3a2a });
    for (let i = 0; i < 16; i++) tree(ctx, ctx.rng.range(-45, 45), 70 + ctx.rng.range(-65, -45) * (ctx.rng() > 0.5 ? 1 : -1) * -1, { h: 9, y: 0 });
  }
  // người đi bộ (khối nhỏ)
  for (let i = 0; i < 30; i++) {
    const p = mesh(new THREE.CapsuleGeometry(0.35, 1, 2, 6), mat(ctx.rng.pick([0xffffff, 0x1d4ed8, 0xef4444, 0x10b981, 0xf59e0b])));
    const x0 = ctx.rng.range(-60, 60), z0 = ctx.rng.range(-3, 3), sp = ctx.rng.range(-2, 2);
    p.position.set(x0, 0.9, z0);
    ctx.group.add(p);
    ctx.anims.push((t) => (p.position.x = ((x0 + t * sp + 200) % 140) - 70));
  }
  if (hoian) {
    A(ctx, bridgeAnchor);
    A(ctx, V(0, 4, 40));
    A(ctx, houses[3].position.clone().add(V(0, 10, 0)));
    A(ctx, V(25, 12, -26));
    A(ctx, V(80, 9, 45));
  } else {
    A(ctx, lakeAnchor);
    A(ctx, V(0, 4, 0));
    A(ctx, houses[5].position.clone().add(V(0, 14, 0)));
    A(ctx, V(-20, 4, -45));
    A(ctx, houses[16].position.clone().add(V(0, 14, 0)));
  }
  ctx.camera = { pos: V(-50, 32, 70), target: V(0, 3, 0) };
  ctx.lowFog = true;
}

// ═════════════════════════ KINH THÀNH (Huế) ═════════════════════════
function citadel(ctx) {
  const ground = mesh(new THREE.PlaneGeometry(1600, 1600), mat(0x7a9a55), { cast: false });
  ground.rotation.x = -Math.PI / 2;
  ctx.group.add(ground);
  ctx.heightAt = () => 0;
  // sông Hương phía trước
  const river = mesh(new THREE.PlaneGeometry(1600, 40), mat(0x3f8a8a, { roughness: 0.1, metalness: 0.2 }), { cast: false });
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0.08, 85);
  ctx.group.add(river);
  // hào + tường thành
  const moat = mesh(new THREE.RingGeometry(46, 52, 4, 1), mat(0x3f7a7a, { roughness: 0.1 }), { cast: false });
  moat.rotation.x = -Math.PI / 2;
  moat.rotation.z = Math.PI / 4;
  moat.position.y = 0.06;
  ctx.group.add(moat);
  const wallMat = mat(0x8a7a6a);
  for (const [x, z, w, d] of [[0, -33, 70, 3], [-33, 0, 3, 70], [33, 0, 3, 70], [-22, 33, 26, 3], [22, 33, 26, 3]]) {
    const wl = mesh(new THREE.BoxGeometry(w, 5, d), wallMat);
    wl.position.set(x, 2.5, z);
    ctx.group.add(wl);
  }
  // Ngọ Môn
  const gate = new THREE.Group();
  const base = mesh(new THREE.BoxGeometry(22, 7, 6), mat(0x7d6b5a));
  base.position.y = 3.5;
  gate.add(base);
  for (const ax of [-6, 0, 6]) {
    const ar = mesh(new THREE.BoxGeometry(2.6, 4, 6.2), mat(0x2a2018));
    ar.position.set(ax, 2, 0);
    gate.add(ar);
  }
  gate.position.set(0, 0, 33);
  ctx.group.add(gate);
  pavilion(ctx, 0, 7, 33, { w: 18, d: 6, h: 3.2, tiers: 2, wall: 0xb3312b, roof: 0xe3b23c });
  // Điện Thái Hòa
  pavilion(ctx, 0, 0, 5, { w: 22, d: 12, h: 4, tiers: 2, wall: 0xb3312b, roof: 0xe3b23c });
  pavilion(ctx, -16, 0, -16, { w: 10, d: 8, h: 3.5, tiers: 1, wall: 0xb3312b, roof: 0xe3b23c });
  pavilion(ctx, 16, 0, -16, { w: 10, d: 8, h: 3.5, tiers: 1, wall: 0xb3312b, roof: 0xe3b23c });
  // Kỳ Đài
  const ky = mesh(new THREE.BoxGeometry(10, 6, 8), mat(0x7d6b5a));
  ky.position.set(0, 3, 60);
  ctx.group.add(ky);
  flag(ctx, 0, 6, 60, { h: 16 });
  // Chùa Thiên Mụ — tháp 7 tầng bát giác bên sông
  const tm = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const s = 1 - i * 0.09;
    const fl = mesh(new THREE.CylinderGeometry(2.6 * s, 2.9 * s, 2.4, 8), mat(0xd8c7a3));
    fl.position.y = i * 2.8 + 1.2;
    tm.add(fl);
    const rf = mesh(new THREE.CylinderGeometry(2.4 * s, 3.4 * s, 0.4, 8), mat(0x6b5a4a));
    rf.position.y = i * 2.8 + 2.6;
    tm.add(rf);
  }
  tm.position.set(-80, 0, 60);
  ctx.group.add(tm);
  // lăng Khải Định trên đồi
  const hill = mesh(new THREE.ConeGeometry(35, 18, 16), mat(0x4f7a3f));
  hill.position.set(70, 9, -70);
  ctx.group.add(hill);
  pavilion(ctx, 70, 16, -70, { w: 9, d: 7, h: 3.5, tiers: 2, wall: 0x6b6b6b, roof: 0x4a4a4a });
  // lăng Tự Đức: hồ + thủy tạ
  const ld = mesh(new THREE.CircleGeometry(12, 24), mat(0x4a8a7a, { roughness: 0.1 }), { cast: false });
  ld.rotation.x = -Math.PI / 2;
  ld.position.set(-70, 0.1, -60);
  ctx.group.add(ld);
  pavilion(ctx, -70, 0.2, -60, { w: 6, d: 5, h: 3, tiers: 1, wall: 0xa0522d, roof: 0x5a4a3a });
  scatter(ctx, 60, (x, z) => pine(ctx, x, z, { h: 9 }), { r0: 60, r1: 150, avoid: (x, z) => z > 60 && z < 110 });
  // thuyền rồng
  const dragon = boat(ctx, 30, 85, { len: 12, w: 3, color: 0xd4a017, cabin: true, drift: 1.2, rot: 0 });
  const head = mesh(new THREE.ConeGeometry(1, 3, 6), mat(0xd4a017));
  head.rotation.z = -Math.PI / 2;
  head.position.set(7, 2, 0);
  dragon.add(head);
  for (let i = 0; i < 10; i++) nightLight(ctx, -30 + i * 7, 3, 30, 0xffc070, 18, 20);
  skyClouds(ctx);
  birds(ctx);
  A(ctx, V(0, 22, 33));
  A(ctx, V(-80, 24, 60));
  A(ctx, V(70, 28, -70));
  A(ctx, V(-70, 8, -60));
  A(ctx, V(30, 6, 85));
  ctx.camera = { pos: V(60, 55, 130), target: V(0, 5, 20) };
}

// ═════════════════════════ BIỂN ═════════════════════════
function beach(ctx, variant) {
  const { noise } = ctx;
  const volcanic = variant === "volcanic";
  terrain(ctx, {
    height: (x, z) => {
      let h = (20 - z) * 0.08 + noise.fbm(x * 0.02, z * 0.02) * 3;
      if (z < -40) h += (-40 - z) * 0.5 * noise.fbm(x * 0.02 + 5, z * 0.02);
      if (volcanic) h += Math.max(0, 40 - Math.hypot(x - 30, z + 70)) * 0.9;
      return h;
    },
    colors: (h, m, x, z) => {
      if (h < 1.6) return new THREE.Color(volcanic ? 0xcfc4a8 : 0xf3e4bc).offsetHSL(0, 0, (noise(x, z) - 0.5) * 0.05);
      if (h < 3) return new THREE.Color(0xd9cc9a);
      if (volcanic && h > 12) return new THREE.Color(0x5a5048);
      return colorAt([[0, 0x6aa84f], [1, 0x3a6b35]], h / m);
    },
  });
  water(ctx, { color: ["resort", "island", "wild"].includes(variant) ? 0x1fb5c9 : 0x2a9fc0, y: 0.4, size: 520, amp: 0.4 });
  // ngọn sóng trắng
  const foam = mesh(new THREE.PlaneGeometry(300, 2), mat(0xffffff, { opacity: 0.6 }), { cast: false });
  foam.rotation.x = -Math.PI / 2;
  ctx.group.add(foam);
  ctx.anims.push((t) => {
    foam.position.set(0, 0.7, 14 + Math.sin(t * 0.8) * 2);
    foam.material.opacity = 0.35 + Math.sin(t * 0.8) * 0.25;
  });
  for (let i = 0; i < 40; i++) {
    const x = ctx.rng.range(-120, 120), z = ctx.rng.range(-35, 5);
    palm(ctx, x, z, { h: ctx.rng.range(7, 11) });
  }
  scatter(ctx, 40, (x, z) => tree(ctx, x, z), { r1: 140, avoid: (x, z) => z > -45 });
  // đảo ngoài khơi
  const islands = [];
  for (let i = 0; i < (variant === "island" || variant === "wild" ? 5 : 3); i++) {
    const ix = -100 + i * 55 + ctx.rng.range(-10, 10), iz = 110 + ctx.rng.range(-20, 30);
    const isl = mesh(new THREE.SphereGeometry(ctx.rng.range(12, 22), 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x3f7a3a));
    isl.scale.y = 0.5;
    isl.position.set(ix, 0, iz);
    ctx.group.add(isl);
    islands.push(isl.position);
  }
  let feature = V(-60, 6, 10);
  if (variant === "rocky" || variant === "volcanic") {
    for (let i = 0; i < 30; i++) {
      const r = mesh(new THREE.DodecahedronGeometry(ctx.rng.range(1.5, 5), 0), mat(volcanic ? 0x3d3632 : 0x9a8a7a));
      r.position.set(-70 + ctx.rng.range(-15, 15), ctx.rng.range(0, 2), 10 + ctx.rng.range(-8, 12));
      r.rotation.set(ctx.rng() * 3, ctx.rng() * 3, 0);
      ctx.group.add(r);
    }
  }
  if (volcanic) {
    const arch = mesh(new THREE.TorusGeometry(7, 2.5, 8, 16, Math.PI), mat(0x3d3632));
    arch.position.set(-70, 0, 18);
    ctx.group.add(arch);
    feature = V(-70, 12, 18);
  }
  if (variant === "basalt") {
    for (let i = 0; i < 160; i++) {
      const h = ctx.rng.range(1, 7);
      const c = mesh(new THREE.CylinderGeometry(1, 1, h, 6), mat(0x3a3a3f));
      const gx = Math.floor(i / 16), gz = i % 16;
      c.position.set(-80 + gx * 1.75 + (gz % 2) * 0.87, h / 2 - 0.5, 4 + gz * 1.5);
      ctx.group.add(c);
    }
    feature = V(-72, 10, 15);
    // hải đăng Mũi Điện
    const lh = mesh(new THREE.CylinderGeometry(1.4, 2, 14, 10), mat(0xffffff));
    lh.position.set(80, ctx.heightAt(80, -50) + 7, -50);
    ctx.group.add(lh);
    const lamp = mat(0xfff2a8, { emissive: 0xffe066, emissiveIntensity: 0.5, unique: true });
    ctx.nightMats.push(lamp);
    const top = mesh(new THREE.SphereGeometry(1.6, 10, 8), lamp);
    top.position.set(80, lh.position.y + 8, -50);
    ctx.group.add(top);
  }
  if (variant === "resort" || variant === "island") {
    for (let i = 0; i < 12; i++) {
      const x = -50 + i * 9;
      const pole = mesh(new THREE.CylinderGeometry(0.08, 0.08, 3), mat(0xffffff));
      pole.position.set(x, ctx.heightAt(x, 2) + 1.5, 2);
      ctx.group.add(pole);
      const um = mesh(new THREE.ConeGeometry(2, 0.8, 8), mat(ctx.rng.pick([0xff6b6b, 0xffd166, 0x06d6a0, 0xffffff])));
      um.position.set(x, pole.position.y + 1.6, 2);
      ctx.group.add(um);
    }
    for (let i = 0; i < 6; i++) {
      const t = tower(ctx, -90 + i * 16, -55, { w: 8, d: 8, h: ctx.rng.range(14, 30), color: 0xf0f0f0, y: ctx.heightAt(-90 + i * 16, -55) });
      void t;
    }
  }
  if (variant === "island") {
    // cáp treo vượt biển
    const target = islands[2] ?? V(0, 0, 120);
    const cable = [V(60, 30, -10), V(40, 40, 50), target.clone().add(V(0, 14, 0))];
    pathTube(ctx, cable, { r: 0.15, color: 0x333333, segs: 60 });
    const curve = new THREE.CatmullRomCurve3(cable);
    for (let i = 0; i < 5; i++) {
      const cab = mesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), mat(ctx.rng.pick([0xff6b6b, 0x4dabf7, 0xffd43b])));
      ctx.group.add(cab);
      ctx.anims.push((t) => cab.position.copy(curve.getPoint((t * 0.015 + i / 5) % 1)).add(V(0, -1.6, 0)));
    }
  }
  for (let i = 0; i < 6; i++) boat(ctx, ctx.rng.range(-80, 80), ctx.rng.range(30, 90), { len: ctx.rng.range(5, 9), w: 2, color: ctx.rng.pick([0x1d4e89, 0x2a9d8f, 0xe76f51]), cabin: ctx.rng() > 0.5, drift: 0.8 });
  for (let i = 0; i < 6; i++) basketBoat(ctx, 50 + ctx.rng.range(-8, 8), 22 + ctx.rng.range(-4, 6), { y: 0.3 });
  // phao lặn
  const buoy = mesh(new THREE.SphereGeometry(0.8, 8, 6), mat(0xff6b00));
  buoy.position.set(-20, 0.6, 60);
  ctx.group.add(buoy);
  for (let i = 0; i < 8; i++) nightLight(ctx, -60 + i * 16, 4, -8, 0xffc27a, 20, 25);
  skyClouds(ctx);
  birds(ctx, 6, { y: 30 });
  // làng ven biển + đền/tháp trên đồi
  const vil = [];
  for (let i = 0; i < 7; i++) {
    const x = 35 + (i % 4) * 9 + ctx.rng.range(-2, 2), z = -40 - Math.floor(i / 4) * 11;
    vil.push(house(ctx, x, z, { w: 5, d: 7, h: 3.5, wall: ctx.rng.pick([0xf1e3c6, 0xd9e7f0, 0xf6d6b8]), roof: ctx.rng.pick([0x8a3b26, 0x3a5a7a]), rot: ctx.rng() * 0.4 }));
  }
  const tx = -35, tz = -75;
  const templeTop = ["rocky", "basalt", "resort"].includes(variant)
    ? chamTower(ctx, tx, tz, 0.7)
    : pavilion(ctx, tx, ctx.heightAt(tx, tz), tz, { w: 9, d: 7, h: 3.2, tiers: 2, wall: 0x9b3b2b, roof: 0x5a4a3a }).top;
  let hill = V(0, 0, 0);
  for (let i = 0; i < 300; i++) {
    const x = ctx.rng.range(-110, 110), z = ctx.rng.range(-120, -30), h = ctx.heightAt(x, z);
    if (h > hill.y) hill = V(x, h, z);
  }
  A(ctx, V(0, 4, 6));
  A(ctx, V(-20, 3, 60));
  A(ctx, feature);
  A(ctx, islands[0].clone().add(V(0, 10, 0)));
  A(ctx, V(50, 4, 22));
  A(ctx, V(0, 4, 6), "beach");
  A(ctx, V(-20, 3, 60), "reef");
  A(ctx, feature, "feature");
  A(ctx, islands[0].clone().add(V(0, 10, 0)), "island");
  A(ctx, V(50, 4, 22), "boats");
  A(ctx, vil[0].position.clone().add(V(0, 8, 0)), "village");
  A(ctx, vil[5].position.clone().add(V(0, 8, 0)), "village2");
  A(ctx, templeTop, "temple");
  A(ctx, hill.clone().add(V(0, 5, 0)), "hill");
  A(ctx, V(110, 4, 8), "sunset");
  if (variant === "basalt") A(ctx, V(80, ctx.heightAt(80, -50) + 22, -50), "lighthouse");
  if (variant === "island") A(ctx, V(40, 44, 50), "cable");
  ctx.camera = { pos: V(30, 30, 110), target: V(0, 4, 10) };
}

// ═════════════════════════ ĐỒI CÁT (Mũi Né) ═════════════════════════
function dunes(ctx) {
  const { noise } = ctx;
  terrain(ctx, {
    seg: 180,
    height: (x, z) => {
      if (z > 50) return -1 - (z - 50) * 0.1;
      const ridge = 1 - Math.abs(Math.sin(x * 0.04 + noise.fbm(x * 0.01, z * 0.01) * 4));
      let h = ridge * 18 * noise.fbm(x * 0.008 + 2, z * 0.008, 3) * 2 + noise(x * 0.05, z * 0.05) * 2;
      const lk = Math.hypot(x + 50, z + 10);
      if (lk < 22) h = Math.min(h, -1 + lk * 0.05);
      return h * Math.min(1, (50 - z) / 20);
    },
    colors: (h, m, x, z) => {
      if (h < 0.5) return new THREE.Color(0xe8d9b0);
      const n = noise(x * 0.03, z * 0.03);
      return x > 40 ? colorAt([[0, 0xe0a060], [1, 0xc8693a]], n) : colorAt([[0, 0xf6ecd2], [1, 0xe8d3a3]], n * 0.6 + h / m * 0.4);
    },
  });
  water(ctx, { color: 0x2a9fc0, y: 0, size: 520, amp: 0.45 });
  const lotus = mat(0x3f8a3a);
  for (let i = 0; i < 40; i++) {
    const p = mesh(new THREE.CylinderGeometry(1, 1, 0.1, 10), lotus);
    p.position.set(-50 + ctx.rng.range(-14, 14), 0.15, -10 + ctx.rng.range(-14, 14));
    ctx.group.add(p);
  }
  // Suối Tiên: dải nước đỏ
  const stream = [];
  for (let i = 0; i <= 10; i++) stream.push(V(70 + Math.sin(i * 0.8) * 6, ctx.heightAt(70, -60 + i * 10) + 0.3, -60 + i * 10));
  pathTube(ctx, stream, { r: 1.6, color: 0xb5651d });
  // làng chài + thúng
  for (let i = 0; i < 40; i++) basketBoat(ctx, -20 + ctx.rng.range(-30, 30), 62 + ctx.rng.range(0, 25), { y: 0 });
  for (let i = 0; i < 8; i++) boat(ctx, ctx.rng.range(-60, 60), ctx.rng.range(70, 110), { len: 8, w: 2.4, color: 0x1d4e89, drift: 0.6 });
  // ván diều
  const kites = [];
  for (let i = 0; i < 5; i++) {
    const c = ctx.rng.pick([0xff3366, 0x00c2ff, 0xffd23f, 0x7cfc00]);
    const k = mesh(new THREE.TorusGeometry(4, 0.5, 4, 12, Math.PI), mat(c, { side: THREE.DoubleSide }));
    const x0 = 30 + i * 12, ph = ctx.rng() * 6;
    ctx.group.add(k);
    kites.push(k);
    ctx.anims.push((t) => {
      k.position.set(x0 + Math.sin(t * 0.4 + ph) * 8, 16 + Math.sin(t * 0.9 + ph) * 3, 80 + Math.cos(t * 0.3 + ph) * 6);
      k.rotation.z = Math.sin(t * 0.5 + ph) * 0.3;
    });
  }
  particles(ctx, { count: 600, area: 160, y: [0.5, 6], color: 0xf2deb0, size: 0.5, speed: 3, opacity: 0.6 });
  for (let i = 0; i < 6; i++) {
    const jeep = mesh(new THREE.BoxGeometry(3, 1.6, 1.8), mat(ctx.rng.pick([0xd62828, 0x2a9d8f, 0xf4a261])));
    const ph = ctx.rng() * 6;
    ctx.group.add(jeep);
    ctx.anims.push((t) => {
      const x = Math.cos(t * 0.1 + ph) * 45, z = -30 + Math.sin(t * 0.1 + ph) * 25;
      jeep.position.set(x, ctx.heightAt(x, z) + 1, z);
      jeep.rotation.y = -(t * 0.1 + ph);
    });
  }
  for (let i = 0; i < 20; i++) palm(ctx, ctx.rng.range(-110, 110), ctx.rng.range(40, 48), { h: 8 });
  let top = V(0, 0, 0);
  for (let i = 0; i < 300; i++) {
    const x = ctx.rng.range(-100, 30), z = ctx.rng.range(-100, 30), h = ctx.heightAt(x, z);
    if (h > top.y) top = V(x, h, z);
  }
  A(ctx, top.clone().add(V(0, 4, 0)));
  A(ctx, V(70, ctx.heightAt(70, -20) + 5, -20));
  A(ctx, V(-20, 4, 70));
  A(ctx, V(50, 22, 80));
  birds(ctx, 6, { y: 30 });
  skyClouds(ctx, 6, 70);
  ctx.camera = { pos: V(-40, 40, 130), target: V(0, 5, 0) };
}

// ═════════════════════════ SÔNG NƯỚC MIỀN TÂY ═════════════════════════
function delta(ctx, variant) {
  const { noise } = ctx;
  const lotus = variant === "lotus";
  const canals = variant === "coconut";
  terrain(ctx, {
    height: (x, z) => {
      if (lotus) return Math.hypot(x, z * 1.2) < 75 ? -1 : 1;
      if (canals) {
        const c1 = Math.abs(z - Math.sin(x * 0.04) * 10) < 6;
        const c2 = Math.abs(x - 20 - Math.sin(z * 0.05) * 8) < 5;
        return c1 || c2 ? -1.2 : 1.2;
      }
      return Math.abs(z) < 32 ? -1.5 : 1.2 + noise(x * 0.05, z * 0.05) * 0.5;
    },
    colors: (h, m, x, z) => (h < 0 ? new THREE.Color(0x6b5a3a) : new THREE.Color(0x6fa84a).offsetHSL(0, 0, (noise(x * 0.1, z * 0.1) - 0.5) * 0.12)),
  });
  water(ctx, { color: lotus ? 0x5f7f4a : canals ? 0x7a6a3a : 0x9a7a4a, y: 0, size: 400, amp: 0.08, opacity: 0.95, roughness: 0.3 });
  // dừa nước & dừa
  scatter(ctx, canals ? 140 : 70, (x, z) => palm(ctx, x, z, { h: ctx.rng.range(5, 10) }), {
    r1: 140, avoid: (x, z) => ctx.heightAt(x, z) < 0.5,
  });
  const anchorsExtra = [];
  if (variant === "market") {
    const marketBoats = [];
    for (let i = 0; i < 22; i++) {
      const b = boat(ctx, ctx.rng.range(-50, 50), ctx.rng.range(-18, 18), { len: ctx.rng.range(7, 11), w: 2.6, color: ctx.rng.pick([0x2f4f6f, 0x6b4a2e, 0x2e6f4f]), cabin: ctx.rng() > 0.4, drift: 0.15 });
      // cây bẹo
      const pole = mesh(new THREE.CylinderGeometry(0.08, 0.08, 7), mat(0x8a6a3a));
      pole.position.set(2, 4.5, 0);
      b.add(pole);
      const fruitC = ctx.rng.pick([0xff9f1c, 0x7cb518, 0xd00000, 0xffd60a, 0x9d4edd]);
      for (let k = 0; k < 4; k++) {
        const f = mesh(new THREE.SphereGeometry(0.45, 6, 5), mat(fruitC));
        f.position.set(2 + ctx.rng.range(-0.4, 0.4), 7.5 + ctx.rng.range(-0.6, 0.4), ctx.rng.range(-0.4, 0.4));
        b.add(f);
      }
      // trái cây chất trên ghe
      for (let k = 0; k < 6; k++) {
        const f = mesh(new THREE.SphereGeometry(0.5, 6, 5), mat(fruitC));
        f.position.set(ctx.rng.range(-3, 0), 1.2, ctx.rng.range(-0.6, 0.6));
        b.add(f);
      }
      marketBoats.push(b);
    }
    const restaurant = house(ctx, 60, -24, { w: 14, d: 8, h: 4, wall: 0xf0e0b0, roof: 0x8a3b26, y: 0.2, lanterns: true });
    void restaurant;
    // bến Ninh Kiều + cầu
    const pier = mesh(new THREE.BoxGeometry(60, 1, 6), mat(0xbfb59a));
    pier.position.set(-40, 1.2, 38);
    ctx.group.add(pier);
    for (let i = 0; i < 10; i++) nightLight(ctx, -65 + i * 6, 4, 38, 0xffd27a, 18, 20);
    const bridge = [];
    for (let i = 0; i <= 12; i++) bridge.push(V(100, 2 + Math.sin((i / 12) * Math.PI) * 12, -60 + i * 10));
    pathTube(ctx, bridge, { r: 1.2, color: 0xe0e0e0, emissive: 0x88ccff });
    house(ctx, -70, -50, { w: 10, d: 12, h: 4.5, wall: 0xf5f0e6, roof: 0x8a3b26 });
    anchorsExtra.push(marketBoats[0].position.clone().add(V(0, 9, 0)), marketBoats[1].position.clone().add(V(0, 9, 0)), V(60, 10, -24), V(-40, 6, 38), V(-70, 12, -50));
  } else if (canals) {
    for (let i = 0; i < 8; i++) boat(ctx, ctx.rng.range(-60, 60), Math.sin(ctx.rng.range(-60, 60) * 0.04) * 10, { len: 4, w: 1.1, color: 0x6b4a2e, drift: 0.5, rot: 0 });
    const kiln = house(ctx, -30, 30, { w: 10, d: 8, h: 4, wall: 0xc9b38a, roof: 0x6b5a3a, lanterns: true });
    const stage = house(ctx, 45, -35, { w: 8, d: 8, h: 3.5, wall: 0xf0e0b0, roof: 0x8a3b26, lanterns: true });
    const temple = pavilion(ctx, 60, 1.2, 40, { w: 10, d: 8, tiers: 2, wall: 0xe0c070, roof: 0x3a6a8a });
    anchorsExtra.push(V(-20, 5, 0), kiln.position.clone().add(V(0, 9, 0)), stage.position.clone().add(V(0, 9, 0)), temple.top);
  } else {
    // đồng sen
    const leaf = mat(0x2f7a3a, { side: THREE.DoubleSide });
    const leafIm = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.2, 1.2, 0.1, 10), leaf, 900);
    const flowerIm = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 0.9, 6), mat(0xff7eb6, { emissive: 0xff4f9a, emissiveIntensity: 0.1 }), 260);
    const m4 = new THREE.Matrix4();
    let li = 0, fi = 0;
    for (let i = 0; i < 900; i++) {
      const a = ctx.rng() * Math.PI * 2, r = Math.sqrt(ctx.rng()) * 70;
      const x = Math.cos(a) * r, z = Math.sin(a) * r / 1.2;
      if (Math.abs(x) < 3) continue;
      m4.compose(V(x, 0.3 + ctx.rng() * 0.6, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(ctx.rng() * 0.3, 0, ctx.rng() * 0.3)), V(1, 1, 1));
      leafIm.setMatrixAt(li++, m4);
      if (fi < 260 && ctx.rng() < 0.3) {
        m4.compose(V(x + 0.5, 1.6, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0)), V(1, 1, 1));
        flowerIm.setMatrixAt(fi++, m4);
      }
    }
    leafIm.count = li; flowerIm.count = fi;
    ctx.group.add(leafIm, flowerIm);
    // cầu tre & tháp ngắm chim
    const path = [];
    for (let i = 0; i <= 12; i++) path.push(V(0, 1.2, -60 + i * 10));
    pathTube(ctx, path, { r: 0.6, color: 0xb79a5a });
    const tw = mesh(new THREE.CylinderGeometry(2, 3, 14, 6), mat(0x9a7a4a));
    tw.position.set(30, 7, -70);
    ctx.group.add(tw);
    pavilion(ctx, 30, 14, -70, { w: 6, d: 6, h: 2.5, tiers: 1, wall: 0x9a7a4a, roof: 0x6b5a3a });
    for (let i = 0; i < 5; i++) boat(ctx, ctx.rng.range(-40, 40), ctx.rng.range(-40, 40), { len: 4, w: 1.2, color: 0x6b4a2e, drift: 0.4 });
    for (let i = 0; i < 10; i++) house(ctx, -90 + i * 12, 80, { w: 8, d: 6, h: 4, wall: ctx.rng.pick([0xffd6e0, 0xfff1c1, 0xe0f0d0]), roof: 0x8a3b26 });
    birds(ctx, 14, { y: 25, r: 60 });
    anchorsExtra.push(V(-20, 4, 10), V(30, 22, -70), V(-40, 10, 80), V(20, 4, 30));
  }
  anchorsExtra.forEach((a) => A(ctx, a));
  skyClouds(ctx);
  birds(ctx, 5);
  ctx.camera = { pos: V(30, 38, 110), target: V(0, 2, 0) };
}

// ═════════════════════════ RỪNG ═════════════════════════
function forest(ctx, variant) {
  const { noise } = ctx;
  const mg = variant === "mangrove";
  terrain(ctx, {
    height: (x, z) => (mg ? (noise(x * 0.03, z * 0.03) > 0.55 ? 0.8 : -1) : noise.fbm(x * 0.02, z * 0.02) * 8 - (Math.abs(z - Math.sin(x * 0.03) * 15) < 8 ? 4 : 0)),
    colors: (h) => (h < 0 ? new THREE.Color(0x4a4a2a) : new THREE.Color(0x4f7a35)),
  });
  water(ctx, { color: mg ? 0x6b9a3a : 0x4a7a5a, y: 0, size: 400, amp: 0.05, opacity: mg ? 0.98 : 0.9, roughness: mg ? 0.7 : 0.2 });
  if (mg) {
    scatter(ctx, 120, (x, z) => mangrove(ctx, x, z, { h: ctx.rng.range(5, 9) }), { r0: 10, r1: 140, avoid: (x, z) => Math.abs(x) < 6 });
    const bridge = [];
    for (let i = 0; i <= 14; i++) bridge.push(V(Math.sin(i * 0.5) * 3, 1.5, -70 + i * 10));
    pathTube(ctx, bridge, { r: 0.6, color: 0xc2a46a });
  } else {
    scatter(ctx, 160, (x, z) => tree(ctx, x, z, { h: ctx.rng.range(8, 16), color: ctx.rng.pick([0x2f6b2f, 0x3f7f35, 0x4f8a3a, 0x2a5a2a]) }), { r1: 140 });
  }
  // cây cổ thụ
  const giant = tree(ctx, -30, -20, { h: 28, color: 0x2f6b2f });
  const tw = mesh(new THREE.CylinderGeometry(1.8, 2.6, 16, 6), mat(0x8a6a3a));
  tw.position.set(40, 8, -40);
  ctx.group.add(tw);
  pavilion(ctx, 40, 16, -40, { w: 5, d: 5, h: 2.5, tiers: 1, wall: 0x8a6a3a, roof: 0x5a4a3a });
  for (let i = 0; i < 5; i++) boat(ctx, ctx.rng.range(-5, 5), ctx.rng.range(-60, 60), { len: 4, w: 1.1, color: 0x5a3a2a, drift: 0.3, rot: Math.PI / 2 });
  if (variant === "mangrove") {
    // biểu tượng con tàu + cột mốc ở mũi đất
    const ship = mesh(new THREE.ConeGeometry(4, 16, 4), mat(0xe0e0e0));
    ship.rotation.x = Math.PI / 2;
    ship.position.set(70, 4, 60);
    ctx.group.add(ship);
    flag(ctx, 60, 1, 60, { h: 10 });
  }
  particles(ctx, { count: 300, area: 140, y: [1, 8], color: 0xd4ff7a, size: 0.5, opacity: 0.9, night: true });
  birds(ctx, 10, { y: 30 });
  skyClouds(ctx);
  A(ctx, giant.position.clone().add(V(0, 26, 0)));
  A(ctx, V(0, 4, 0));
  A(ctx, V(40, 22, -40));
  A(ctx, V(mg ? 70 : 0, 8, 60));
  ctx.camera = { pos: V(20, 45, 115), target: V(0, 4, 0) };
}

// ═════════════════════════ HANG ĐỘNG (Phong Nha) ═════════════════════════
function cave(ctx) {
  const { noise } = ctx;
  ctx.env = { cave: true };
  const R = 130;
  const dome = new THREE.SphereGeometry(R, 64, 40, 0, Math.PI * 2, 0, Math.PI / 2);
  const pos = dome.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const v = V(pos.getX(i), pos.getY(i), pos.getZ(i));
    const n = noise.fbm(v.x * 0.03 + 9, v.z * 0.03 + v.y * 0.02, 4);
    v.multiplyScalar(0.85 + n * 0.3);
    v.y *= 0.55;
    pos.setXYZ(i, v.x, v.y, v.z);
    const c = colorAt([[0, 0x3d342c], [0.5, 0x6b5a48], [1, 0x9a8a72]], n);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  dome.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  dome.computeVertexNormals();
  ctx.group.add(mesh(dome, mat(0xffffff, { vertexColors: true, side: THREE.BackSide }), { cast: false }));
  terrain(ctx, {
    height: (x, z) => {
      const river = Math.abs(x - Math.sin(z * 0.03) * 20) < 12;
      return river ? -2 : noise.fbm(x * 0.03, z * 0.03) * 10;
    },
    colors: (h, m) => colorAt([[0, 0x4a4036], [1, 0x8a7a62]], h / m),
  });
  water(ctx, { color: 0x1f8f8a, y: -0.5, size: 300, amp: 0.05, opacity: 0.85 });
  // nhũ đá
  const sMat = mat(0xc9b89a, { roughness: 0.6 });
  for (let i = 0; i < 90; i++) {
    const x = ctx.rng.range(-100, 100), z = ctx.rng.range(-100, 100);
    if (Math.hypot(x, z) > 105) continue;
    const h = ctx.rng.range(6, 22);
    const st = mesh(new THREE.ConeGeometry(ctx.rng.range(0.8, 2.5), h, 7), sMat);
    const ceil = Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (R * R))) * R * 0.55 * 0.9;
    st.position.set(x, ceil - h / 2, z);
    st.rotation.x = Math.PI;
    ctx.group.add(st);
  }
  for (let i = 0; i < 50; i++) {
    const x = ctx.rng.range(-90, 90), z = ctx.rng.range(-90, 90);
    const h = ctx.rng.range(3, 16);
    const sm = mesh(new THREE.ConeGeometry(ctx.rng.range(1, 3), h, 7), sMat);
    sm.position.set(x, ctx.heightAt(x, z) + h / 2 - 0.5, z);
    ctx.group.add(sm);
  }
  // giếng trời + chùm sáng (Sơn Đoòng)
  const sky = mesh(new THREE.CircleGeometry(18, 24), new THREE.MeshBasicMaterial({ color: 0xdff4ff }), { cast: false });
  sky.rotation.x = Math.PI / 2;
  sky.position.set(-45, 64, -40);
  ctx.group.add(sky);
  const beam = mesh(new THREE.CylinderGeometry(16, 26, 70, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), { cast: false, receive: false });
  beam.position.set(-45, 30, -40);
  ctx.group.add(beam);
  const spot = new THREE.SpotLight(0xfff2d0, 3000, 200, 0.45, 0.5, 1.5);
  spot.position.set(-45, 64, -40);
  spot.target.position.set(-45, 0, -40);
  spot.castShadow = true;
  ctx.group.add(spot, spot.target);
  for (let i = 0; i < 25; i++) tree(ctx, -45 + ctx.rng.range(-16, 16), -40 + ctx.rng.range(-16, 16), { h: ctx.rng.range(6, 12), color: 0x3f8a35 });
  particles(ctx, { count: 400, area: 60, y: [5, 55], color: 0xfff6d8, size: 0.5, opacity: 0.7 });
  // đèn màu trong hang
  const colors = [0x4dabf7, 0xff6b6b, 0x69db7c, 0xffd43b, 0xda77f2];
  for (let i = 0; i < 9; i++) {
    const l = new THREE.PointLight(colors[i % colors.length], 400, 60, 2);
    l.position.set(ctx.rng.range(-70, 70), 6, ctx.rng.range(-70, 70));
    ctx.group.add(l);
  }
  // cầu gỗ (Thiên Đường)
  const walk = [];
  for (let i = 0; i <= 12; i++) {
    const x = 40 + Math.sin(i * 0.6) * 10, z = -60 + i * 10;
    walk.push(V(x, ctx.heightAt(x, z) + 3, z));
  }
  pathTube(ctx, walk, { r: 0.8, color: 0x8a6a3a, emissive: 0xffaa55 });
  for (let i = 0; i < 6; i++) boat(ctx, Math.sin(-50 + i * 20) * 0, -50 + i * 20, { len: 6, w: 1.8, color: 0x2a4a5a, drift: 0.2, rot: Math.PI / 2 });
  // lều trại Hang Én
  const tents = [0xff922b, 0x4dabf7, 0x51cf66];
  for (let i = 0; i < 6; i++) {
    const t = mesh(new THREE.ConeGeometry(1.6, 2.4, 4), mat(tents[i % 3]));
    t.position.set(-60 + i * 4, ctx.heightAt(-60 + i * 4, 50) + 1.2, 50);
    ctx.group.add(t);
  }
  const zip = [V(60, 30, 60), V(0, 12, 70), V(-30, 4, 75)];
  pathTube(ctx, zip, { r: 0.1, color: 0x222222, segs: 40 });
  A(ctx, V(0, 4, -20));
  A(ctx, walk[6].clone().add(V(0, 4, 0)));
  A(ctx, V(-45, 18, -40));
  A(ctx, V(-50, 6, 50));
  A(ctx, V(20, 14, 68));
  ctx.camera = { pos: V(60, 22, 90), target: V(-20, 14, -20) };
}

// ═════════════════════════ ĐỀN THÁP / CHÙA ═════════════════════════
function chamTower(ctx, x, z, s = 1) {
  const g = new THREE.Group();
  const brick = mat(0xa5533a);
  let y = 0;
  for (let i = 0; i < 4; i++) {
    const w = (8 - i * 1.6) * s, h = (i === 0 ? 9 : 3.2) * s;
    const b = mesh(new THREE.BoxGeometry(w, h, w), brick);
    b.position.y = y + h / 2;
    g.add(b);
    if (i > 0) for (const [cx, cz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const c = mesh(new THREE.ConeGeometry(0.5 * s, 1.4 * s, 4), brick);
      c.position.set((cx * w) / 2, y + h, (cz * w) / 2);
      g.add(c);
    }
    y += h;
  }
  const tip = mesh(new THREE.ConeGeometry(1.2 * s, 3 * s, 4), brick);
  tip.position.y = y + 1.5 * s;
  g.add(tip);
  const door = mesh(new THREE.BoxGeometry(2 * s, 4 * s, 0.4), mat(0x2a1a14));
  door.position.set(0, 2 * s, 4 * s);
  g.add(door);
  g.position.set(x, ctx.heightAt ? ctx.heightAt(x, z) : 0, z);
  ctx.group.add(g);
  return V(x, g.position.y + y + 4 * s, z);
}

function temple(ctx, variant) {
  const { noise } = ctx;
  const mtn = variant === "mountain";
  const shrine = variant === "shrine";
  terrain(ctx, {
    height: (x, z) => {
      let h = noise.fbm(x * 0.02, z * 0.02) * 6;
      if (mtn) h += Math.max(0, 95 - Math.hypot(x + 20, z + 60)) * 1.05;
      if (shrine) h += Math.max(0, 60 - Math.hypot(x, z + 20)) * 0.55;
      if (variant === "cham") h += Math.max(0, Math.hypot(x, z) - 70) * 0.5;
      return h;
    },
    colors: (h, m, x, z) => colorAt([[0, 0x6a9a45], [0.5, 0x3f7a3a], [1, 0x4a5a45]], h / m).offsetHSL(0, 0, (noise(x * 0.2, z * 0.2) - 0.5) * 0.08),
  });
  if (variant === "cham") {
    const a = [];
    a.push(chamTower(ctx, 0, -10, 1.1));
    chamTower(ctx, -14, -6, 0.6); chamTower(ctx, 14, -6, 0.6);
    a.push(chamTower(ctx, 35, 20, 0.8));
    chamTower(ctx, 45, 12, 0.5);
    // sân khấu múa
    const stage = mesh(new THREE.CylinderGeometry(8, 8, 1, 20), mat(0xb08a5a));
    stage.position.set(-35, ctx.heightAt(-35, 30) + 0.5, 30);
    ctx.group.add(stage);
    for (let i = 0; i < 5; i++) {
      const d = mesh(new THREE.CapsuleGeometry(0.4, 1.2, 2, 6), mat(0xe0b040));
      const ph = i;
      ctx.group.add(d);
      ctx.anims.push((t) => d.position.set(-35 + Math.cos(t * 0.6 + ph) * 4, stage.position.y + 1.4 + Math.abs(Math.sin(t * 3 + ph)) * 0.3, 30 + Math.sin(t * 0.6 + ph) * 4));
    }
    const museum = house(ctx, -40, -30, { w: 14, d: 8, h: 4, wall: 0xe0d0b0, roof: 0x8a5a3a });
    scatter(ctx, 120, (x, z) => tree(ctx, x, z, { h: ctx.rng.range(7, 14) }), { r0: 55, r1: 140 });
    A(ctx, a[0]); A(ctx, a[1]); A(ctx, V(-35, 8, 30)); A(ctx, museum.position.clone().add(V(0, 10, 0)));
  } else if (variant === "pagoda") {
    const gate = pavilion(ctx, 0, 0, 40, { w: 14, d: 5, h: 3.5, tiers: 2, wall: 0x9b3b2b, roof: 0x5a4a3a });
    const hall = pavilion(ctx, 0, 0, 5, { w: 20, d: 12, h: 4, tiers: 2, wall: 0x8a3b2b, roof: 0x4a3a2a });
    const st = pavilion(ctx, 22, 0, -20, { w: 5, d: 5, h: 3, tiers: 5, wall: 0x9a9a8a, roof: 0x6a6a5a });
    const pond = mesh(new THREE.CircleGeometry(12, 24), mat(0x4a8a7a, { roughness: 0.1 }), { cast: false });
    pond.rotation.x = -Math.PI / 2;
    pond.position.set(-30, ctx.heightAt(-30, 30) + 0.5, 30);
    ctx.group.add(pond);
    const village = house(ctx, -60, -30, { w: 8, d: 8, h: 4, wall: 0xd9c19a, roof: 0x7a3a2a });
    for (let i = 0; i < 6; i++) boat(ctx, -30 + ctx.rng.range(-6, 6), 30 + ctx.rng.range(-6, 6), { len: 4, w: 1.2, color: 0x6b4a2e, y: pond.position.y, drift: 0.2 });
    scatter(ctx, 60, (x, z) => tree(ctx, x, z), { r0: 50, r1: 140 });
    for (let i = 0; i < 8; i++) nightLight(ctx, -20 + i * 6, 4, 25, 0xffb35c, 18, 20);
    A(ctx, st.top); A(ctx, hall.top); A(ctx, V(-30, 6, 30)); A(ctx, village.position.clone().add(V(0, 10, 0)));
    void gate;
  } else if (shrine) {
    const steps = [];
    for (let i = 0; i <= 14; i++) {
      const a = i * 0.35, r = 55 - i * 3.6;
      const x = Math.cos(a) * r, z = -20 + Math.sin(a) * r;
      steps.push(V(x, ctx.heightAt(x, z) + 0.8, z));
    }
    pathTube(ctx, steps, { r: 1, color: 0xcfc6b0 });
    const p1 = steps[3], p2 = steps[8], p3 = steps[13];
    const lv = [p1, p2, p3].map((p) => pavilion(ctx, p.x, p.y - 0.5, p.z, { w: 8, d: 6, h: 3.2, tiers: 2, wall: 0x9b3b2b, roof: 0x5a4a3a }));
    const well = mesh(new THREE.CylinderGeometry(2, 2, 1.2, 16), mat(0x9a9a8a));
    well.position.set(steps[5].x + 5, steps[5].y, steps[5].z);
    ctx.group.add(well);
    scatter(ctx, 120, (x, z) => tree(ctx, x, z, { h: ctx.rng.range(7, 12) }), { r1: 140 });
    flag(ctx, 0, ctx.heightAt(0, -20), -20, { h: 10 });
    A(ctx, lv[0].top); A(ctx, V(0, ctx.heightAt(0, -20) + 12, -20)); A(ctx, well.position.clone().add(V(0, 4, 0))); A(ctx, lv[1].top);
  } else {
    // núi + tượng Phật + cáp treo
    const peak = V(-20, ctx.heightAt(-20, -60), -60);
    const statue = new THREE.Group();
    const body = mesh(new THREE.CylinderGeometry(3, 5, 14, 12), mat(0xc9a65a, { metalness: 0.6, roughness: 0.35 }));
    body.position.y = 7;
    const head = mesh(new THREE.SphereGeometry(2.4, 12, 10), mat(0xc9a65a, { metalness: 0.6, roughness: 0.35 }));
    head.position.y = 16;
    const lotusB = mesh(new THREE.CylinderGeometry(6, 4, 2, 16), mat(0xe8e0d0));
    lotusB.position.y = 0;
    statue.add(body, head, lotusB);
    statue.position.copy(peak);
    ctx.group.add(statue);
    const cable = [V(40, ctx.heightAt(40, 50) + 6, 50), V(20, 70, -10), peak.clone().add(V(10, 6, 8))];
    pathTube(ctx, cable, { r: 0.18, color: 0x333333, segs: 60 });
    const curve = new THREE.CatmullRomCurve3(cable);
    for (let i = 0; i < 5; i++) {
      const cab = mesh(new THREE.BoxGeometry(2.2, 2.2, 2.2), mat(0xf03e3e));
      ctx.group.add(cab);
      ctx.anims.push((t) => cab.position.copy(curve.getPoint((t * 0.02 + i / 5) % 1)).add(V(0, -1.5, 0)));
    }
    const pagoda = pavilion(ctx, 10, ctx.heightAt(10, -20), -20, { w: 10, d: 8, h: 3.5, tiers: 2, wall: 0xb3312b, roof: 0x5a4a3a });
    const caoDai = pavilion(ctx, 60, ctx.heightAt(60, 40), 40, { w: 14, d: 8, h: 4, tiers: 3, wall: 0xf5e6b0, roof: 0x3a7ab0 });
    const lk = mesh(new THREE.CircleGeometry(20, 24), mat(0x3f8aa0, { roughness: 0.1 }), { cast: false });
    lk.rotation.x = -Math.PI / 2;
    lk.position.set(-80, ctx.heightAt(-80, 60) + 0.6, 60);
    ctx.group.add(lk);
    scatter(ctx, 120, (x, z) => tree(ctx, x, z, { h: ctx.rng.range(6, 10) }), { r1: 140 });
    for (let i = 0; i < 6; i++) cloud(ctx, ctx.rng.range(-120, 120), 55, ctx.rng.range(-100, 20), 1.5);
    A(ctx, peak.clone().add(V(0, 22, 0))); A(ctx, pagoda.top); A(ctx, caoDai.top); A(ctx, lk.position.clone().add(V(0, 5, 0)));
  }
  skyClouds(ctx);
  birds(ctx);
  ctx.camera = mtn ? { pos: V(70, 80, 140), target: V(-10, 35, -30) } : { pos: V(30, 45, 105), target: V(0, 8, 0) };
}

// ═════════════════════════ DI TÍCH LỊCH SỬ (Điện Biên Phủ) ═════════════════════════
function monument(ctx) {
  const { noise } = ctx;
  terrain(ctx, {
    height: (x, z) => {
      let h = noise.fbm(x * 0.02, z * 0.02) * 5;
      h += Math.max(0, 30 - Math.hypot(x + 30, z + 10)) * 0.6; // A1
      h += Math.max(0, 35 - Math.hypot(x - 45, z + 40)) * 0.8; // D1
      h += Math.max(0, Math.hypot(x, z) - 90) * 0.7;
      return h;
    },
    colors: (h, m, x, z) => colorAt([[0, 0x7aa84f], [0.4, 0x5a8a3f], [1, 0x3f6b35]], h / m).offsetHSL(0, 0, (noise(x * 0.2, z * 0.2) - 0.5) * 0.08),
  });
  const a1 = V(-30, ctx.heightAt(-30, -10), -10);
  flag(ctx, a1.x, a1.y, a1.z, { h: 12 });
  const tank = new THREE.Group();
  const tb = mesh(new THREE.BoxGeometry(6, 2.2, 3.6), mat(0x4a5a3a));
  tb.position.y = 1.1;
  const tt = mesh(new THREE.CylinderGeometry(1.4, 1.6, 1.2, 10), mat(0x4a5a3a));
  tt.position.y = 2.8;
  const barrel = mesh(new THREE.CylinderGeometry(0.2, 0.2, 4.5), mat(0x3a4a2a));
  barrel.rotation.z = Math.PI / 2;
  barrel.position.set(2.5, 2.8, 0);
  tank.add(tb, tt, barrel);
  tank.position.set(a1.x + 8, ctx.heightAt(a1.x + 8, a1.z + 4), a1.z + 4);
  ctx.group.add(tank);
  // hầm chỉ huy
  const bunker = mesh(new THREE.CylinderGeometry(5, 5, 14, 16, 1, false, 0, Math.PI), mat(0x6b6b5a));
  bunker.rotation.z = Math.PI / 2;
  bunker.position.set(10, ctx.heightAt(10, 50), 50);
  ctx.group.add(bunker);
  // bảo tàng hình nón lá
  const mus = mesh(new THREE.ConeGeometry(16, 10, 32, 1, true), mat(0x8aa06a, { side: THREE.DoubleSide }));
  mus.position.set(-50, ctx.heightAt(-50, 50) + 5, 50);
  ctx.group.add(mus);
  const musBase = mesh(new THREE.CylinderGeometry(12, 12, 2, 32), mat(0xdedad0));
  musBase.position.set(-50, ctx.heightAt(-50, 50) + 1, 50);
  ctx.group.add(musBase);
  // tượng đài trên D1
  const d1 = V(45, ctx.heightAt(45, -40), -40);
  const st = new THREE.Group();
  const ped = mesh(new THREE.BoxGeometry(8, 4, 8), mat(0x8a8a80));
  ped.position.y = 2;
  const fig = mesh(new THREE.CapsuleGeometry(1.6, 9, 4, 10), mat(0x6b5a3a, { metalness: 0.6, roughness: 0.4 }));
  fig.position.y = 10;
  st.add(ped, fig);
  st.position.copy(d1);
  ctx.group.add(st);
  // hoa ban trắng
  scatter(ctx, 90, (x, z) => tree(ctx, x, z, { h: ctx.rng.range(5, 8), color: ctx.rng() > 0.4 ? 0xf3eef5 : 0x4f8a3a }), { r1: 140, avoid: (x, z) => Math.hypot(x + 30, z + 10) < 18 });
  for (let i = 0; i < 12; i++) house(ctx, ctx.rng.range(-20, 60), ctx.rng.range(10, 40), { w: 5, d: 7, h: 4, wall: 0xe8e0d0, roof: 0x8a3b26, rot: ctx.rng() * 3 });
  skyClouds(ctx);
  birds(ctx);
  A(ctx, a1.clone().add(V(0, 14, 0)));
  A(ctx, bunker.position.clone().add(V(0, 8, 0)));
  A(ctx, mus.position.clone().add(V(0, 9, 0)));
  A(ctx, d1.clone().add(V(0, 18, 0)));
  ctx.camera = { pos: V(20, 55, 120), target: V(0, 10, 0) };
}

// ═════════════════════════ ĐÔ THỊ ═════════════════════════
function city(ctx, variant) {
  const dn = variant === "danang";
  const ground = mesh(new THREE.PlaneGeometry(1600, 1600), mat(0x8a8a82), { cast: false });
  ground.rotation.x = -Math.PI / 2;
  ctx.group.add(ground);
  ctx.heightAt = () => 0;
  const riverX = (z) => (dn ? 0 : Math.sin(z * 0.02) * 30 + 30);
  const river = [];
  for (let i = 0; i <= 30; i++) {
    const z = -150 + i * 10;
    river.push(V(riverX(z), 0.1, z));
  }
  const rmesh = pathTube(ctx, river, { r: 14, color: 0x3f6f7a, segs: 200 });
  rmesh.mesh.scale.y = 0.02;
  rmesh.mesh.material = mat(0x3f6f7a, { roughness: 0.1, metalness: 0.3 });
  const towers = [];
  for (let gx = -6; gx <= 6; gx++) for (let gz = -6; gz <= 6; gz++) {
    const x = gx * 14 + ctx.rng.range(-2, 2), z = gz * 14 + ctx.rng.range(-2, 2);
    if (Math.abs(x - riverX(z)) < 22) continue;
    if (dn && x > 60) continue;
    if (ctx.rng() < 0.25) continue;
    const dist = Math.hypot(x, z);
    const h = Math.max(6, (90 - dist) * ctx.rng.range(0.2, 0.7));
    towers.push(tower(ctx, x, z, { w: ctx.rng.range(6, 10), d: ctx.rng.range(6, 10), h, color: ctx.rng.pick([0xc9d3de, 0xe8e2d4, 0xa9b8c8, 0xd6cfc4]) }));
  }
  const anchors = [];
  if (!dn) {
    const lm = tower(ctx, 75, -40, { w: 12, d: 12, h: 110, color: 0xbfd3e6, taper: true });
    // Nhà thờ Đức Bà
    const ch = new THREE.Group();
    const nave = mesh(new THREE.BoxGeometry(10, 8, 22), mat(0xb5523a));
    nave.position.y = 4;
    ch.add(nave);
    for (const sx of [-4, 4]) {
      const t = mesh(new THREE.BoxGeometry(4, 16, 4), mat(0xb5523a));
      t.position.set(sx, 8, 10);
      const sp = mesh(new THREE.ConeGeometry(2.6, 8, 4), mat(0x5a6a6a));
      sp.position.set(sx, 20, 10);
      ch.add(t, sp);
    }
    ch.position.set(-30, 0, 0);
    ctx.group.add(ch);
    house(ctx, -10, 5, { w: 20, d: 8, h: 6, wall: 0xf2d27a, roof: 0x7a3b26 });
    const palace = mesh(new THREE.BoxGeometry(30, 10, 12), mat(0xf5f5f0));
    palace.position.set(-50, 5, -40);
    ctx.group.add(palace);
    flag(ctx, -50, 10, -40, { h: 8 });
    const walk = mesh(new THREE.PlaneGeometry(12, 80), mat(0xd8d0c0), { cast: false });
    walk.rotation.x = -Math.PI / 2;
    walk.position.set(-15, 0.05, 40);
    ctx.group.add(walk);
    for (let i = 0; i < 10; i++) nightLight(ctx, -15, 4, 5 + i * 8, 0xffe0a0, 20, 18);
    const tunnelHill = mesh(new THREE.SphereGeometry(18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x4f7a3a));
    tunnelHill.scale.y = 0.3;
    tunnelHill.position.set(-110, 0, -110);
    ctx.group.add(tunnelHill);
    anchors.push(V(-30, 30, 10), V(-50, 20, -40), V(-15, 6, 40), lm.top, V(-110, 10, -110));
  } else {
    // biển Mỹ Khê
    const sea = mesh(new THREE.PlaneGeometry(800, 1600), mat(0x2a9fc0, { roughness: 0.1, metalness: 0.2 }), { cast: false });
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(490, 0.1, 0);
    ctx.group.add(sea);
    const sand = mesh(new THREE.PlaneGeometry(26, 1600), mat(0xf3e4bc), { cast: false });
    sand.rotation.x = -Math.PI / 2;
    sand.position.set(78, 0.08, 0);
    ctx.group.add(sand);
    for (let i = 0; i < 20; i++) palm(ctx, 70 + ctx.rng.range(-4, 4), -100 + i * 10, { h: 8, y: 0 });
    // Cầu Rồng
    const dragon = [];
    for (let i = 0; i <= 24; i++) dragon.push(V(-25 + i * 2.1, 4 + Math.sin(i * 0.55) * 4 + 2, 40));
    pathTube(ctx, dragon, { r: 1.2, color: 0xe0b020, emissive: 0xffc83a });
    const fire = mesh(new THREE.ConeGeometry(1.4, 6, 8), new THREE.MeshBasicMaterial({ color: 0xff7b00, transparent: true, opacity: 0.85 }));
    fire.rotation.z = -Math.PI / 2;
    fire.position.set(30, 8, 40);
    ctx.group.add(fire);
    ctx.anims.push((t) => {
      const on = Math.sin(t * 0.8) > 0.6;
      fire.visible = on;
      fire.scale.setScalar(on ? 1 + Math.sin(t * 20) * 0.15 : 1);
    });
    // núi Bà Nà + Cầu Vàng + bàn tay
    const mtn = mesh(new THREE.ConeGeometry(70, 80, 18), mat(0x3f6b35));
    mtn.position.set(-150, 40, -130);
    ctx.group.add(mtn);
    const gb = [];
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI * 0.2 + (i / 16) * Math.PI * 0.8;
      gb.push(V(-150 + Math.cos(a) * 46, 52, -130 + Math.sin(a) * 46));
    }
    pathTube(ctx, gb, { r: 1.1, color: 0xe8b923, emissive: 0xffd24a });
    for (const idx of [5, 11]) {
      const hand = mesh(new THREE.BoxGeometry(5, 9, 3), mat(0x8a8a7a));
      hand.position.copy(gb[idx]).add(V(0, -5.5, 0));
      ctx.group.add(hand);
    }
    // Ngũ Hành Sơn
    for (let i = 0; i < 5; i++) karst(ctx, 40 + i * 9, 110 + ctx.rng.range(-6, 6), { h: ctx.rng.range(10, 20), r: 5, y: 0 });
    // Sơn Trà + Lady Buddha
    const sonTra = mesh(new THREE.SphereGeometry(40, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x3f7a3a));
    sonTra.scale.y = 0.6;
    sonTra.position.set(130, 0, -150);
    ctx.group.add(sonTra);
    const lb = mesh(new THREE.CapsuleGeometry(1.6, 12, 4, 10), mat(0xffffff));
    lb.position.set(110, 28, -130);
    ctx.group.add(lb);
    anchors.push(gb[8].clone().add(V(0, 6, 0)), V(78, 4, 0), V(5, 14, 40), V(110, 40, -130), V(58, 24, 110));
  }
  for (let i = 0; i < 80; i++) {
    const car = mesh(new THREE.BoxGeometry(1.8, 1, 0.9), mat(ctx.rng.pick([0xff4d4d, 0xffffff, 0x2b6cb0, 0xf59e0b, 0x10b981])));
    const lane = ctx.rng.int(-6, 6) * 14 + 7, ph = ctx.rng() * 200, sp = ctx.rng.range(4, 10) * (ctx.rng() > 0.5 ? 1 : -1);
    const alongX = ctx.rng() > 0.5;
    ctx.group.add(car);
    ctx.anims.push((t) => {
      const p = ((ph + t * sp) % 180 + 180) % 180 - 90;
      if (alongX) car.position.set(p, 0.5, lane); else { car.position.set(lane, 0.5, p); car.rotation.y = Math.PI / 2; }
    });
  }
  for (let i = 0; i < 18; i++) nightLight(ctx, ctx.rng.range(-80, 80), 6, ctx.rng.range(-80, 80), 0xffd59a, 25, 30);
  anchors.forEach((a) => A(ctx, a));
  skyClouds(ctx, 8, 120);
  birds(ctx, 4, { y: 80 });
  ctx.camera = dn ? { pos: V(140, 70, 140), target: V(-20, 15, -30) } : { pos: V(-40, 80, 150), target: V(10, 15, -10) };
}

export const SCENES = {
  bay, karst: karstRiver, terraces, mountain, waterfall, highland, lake, oldtown, citadel,
  beach, dunes, delta, forest, cave, temple, monument, city,
};

export const SCENE_LABELS = {
  bay: "Vịnh biển & đảo đá vôi", karst: "Sông nước giữa núi đá", terraces: "Ruộng bậc thang",
  mountain: "Núi cao & đèo", waterfall: "Thác nước", highland: "Cao nguyên", lake: "Hồ giữa núi",
  oldtown: "Phố cổ", citadel: "Kinh thành", beach: "Biển đảo", dunes: "Đồi cát", delta: "Sông nước miền Tây",
  forest: "Rừng nhiệt đới", cave: "Hang động", temple: "Đền tháp – chùa", monument: "Di tích lịch sử", city: "Đô thị",
};

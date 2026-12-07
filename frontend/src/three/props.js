// Thư viện "đạo cụ" 3D dựng thủ tục (procedural) — không cần file mô hình ngoài.
import * as THREE from "three";
import { mat, mesh, colorAt, canvasTexture } from "./utils.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ── Terrain ───────────────────────────────────────────────────
export function terrain(ctx, { size = 560, seg = 170, height, colors, flat = true, y = 0 }) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  let maxH = 1;
  const hs = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = height(x, z);
    hs[i] = h;
    maxH = Math.max(maxH, h);
  }
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, hs[i] + y);
    const c = colors(hs[i], maxH, pos.getX(i), pos.getZ(i));
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const m = mesh(geo, mat(0xffffff, { vertexColors: true, flat, roughness: 0.95 }), { cast: false, receive: true });
  ctx.group.add(m);
  ctx.heightAt = (x, z) => height(x, z) + y;
  return m;
}

// ── Water with gentle waves ───────────────────────────────────
export function water(ctx, { size: _s = 400, y = 0, color = 0x2a8fa8, opacity = 0.88, amp = 0.35, seg = 90, roughness = 0.12 } = {}) {
  const size = Math.max(_s, 1000);
  seg = Math.max(seg, 110);
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const m = mesh(
    geo,
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.25, transparent: true, opacity, flatShading: true }),
    { cast: false, receive: true }
  );
  m.position.y = y;
  ctx.group.add(m);
  const pos = geo.attributes.position;
  const base = Float32Array.from(pos.array);
  let frame = 0;
  ctx.anims.push((t) => {
    if (amp <= 0) return;
    if (++frame % 2) return; // cập nhật mỗi 2 khung hình để nhẹ máy
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], z = base[i * 3 + 2];
      pos.array[i * 3 + 1] = Math.sin(x * 0.08 + t * 1.2) * amp * 0.6 + Math.cos(z * 0.11 + t * 0.9) * amp * 0.5;
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });
  return m;
}

// ── Limestone karst tower (Hạ Long, Tràng An) ─────────────────
export function karst(ctx, x, z, { h = 30, r = 10, y = -2, green = 0x3f7d3a, rock = 0x9a9a8c } = {}) {
  const { rng, noise } = ctx;
  const geo = new THREE.CylinderGeometry(r * 0.5, r, h, 16, 10, false);
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const seed = rng() * 100;
  for (let i = 0; i < pos.count; i++) {
    let px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    const t = (py + h / 2) / h; // 0 bottom → 1 top
    const ang = Math.atan2(pz, px);
    const n = noise(Math.cos(ang) * 2 + seed, py * 0.12 + seed);
    const bulge = 1 + (n - 0.5) * 0.7 + Math.sin(t * Math.PI) * 0.18;
    px *= bulge; pz *= bulge;
    if (t > 0.98) py += (n - 0.3) * r * 0.5; // dome top
    pos.setXYZ(i, px, py, pz);
    const greenness = Math.min(1, Math.max(0, (t - 0.35) * 1.6 + (n - 0.5) * 1.2));
    const c = new THREE.Color(rock).lerp(new THREE.Color(green), greenness);
    c.offsetHSL(0, 0, (n - 0.5) * 0.12);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const m = mesh(geo, mat(0xffffff, { vertexColors: true }));
  m.position.set(x, y + h / 2, z);
  m.rotation.y = rng() * Math.PI;
  ctx.group.add(m);
  return { mesh: m, top: V(x, y + h + 1, z) };
}

// ── Trees ─────────────────────────────────────────────────────
export function palm(ctx, x, z, { h = 9, y } = {}) {
  const { rng } = ctx;
  y = y ?? (ctx.heightAt ? ctx.heightAt(x, z) : 0);
  const g = new THREE.Group();
  const lean = V(rng.range(-2, 2), h, rng.range(-2, 2));
  const curve = new THREE.QuadraticBezierCurve3(V(0, 0, 0), V(lean.x * 0.2, h * 0.5, lean.z * 0.2), lean);
  g.add(mesh(new THREE.TubeGeometry(curve, 6, 0.28, 5), mat(0x8a6a45)));
  const leafMat = mat(0x2f8a3a, { side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const leaf = mesh(new THREE.ConeGeometry(0.9, 6, 4, 1), leafMat);
    leaf.scale.set(1, 1, 0.18);
    leaf.position.copy(lean);
    const a = (i / 7) * Math.PI * 2 + rng() * 0.3;
    leaf.rotation.set(0, -a, 0);
    leaf.rotateZ(Math.PI / 2 + 0.45);
    leaf.translateY(2.6);
    g.add(leaf);
  }
  for (let i = 0; i < 3; i++) {
    const nut = mesh(new THREE.SphereGeometry(0.35, 6, 5), mat(0x6b5a2a));
    nut.position.copy(lean).add(V(rng.range(-0.5, 0.5), -0.5, rng.range(-0.5, 0.5)));
    g.add(nut);
  }
  g.position.set(x, y, z);
  ctx.group.add(g);
  return g;
}

export function pine(ctx, x, z, { h = 10, y, color = 0x2c5e3a } = {}) {
  y = y ?? (ctx.heightAt ? ctx.heightAt(x, z) : 0);
  const g = new THREE.Group();
  const trunk = mesh(new THREE.CylinderGeometry(0.2, 0.35, h * 0.35, 5), mat(0x5d4430));
  trunk.position.y = h * 0.17;
  g.add(trunk);
  for (let i = 0; i < 3; i++) {
    const r = (h * 0.3) * (1 - i * 0.25);
    const cone = mesh(new THREE.ConeGeometry(r, h * 0.45, 7), mat(color));
    cone.position.y = h * 0.35 + i * h * 0.2;
    g.add(cone);
  }
  g.position.set(x, y, z);
  g.rotation.y = ctx.rng() * 6;
  ctx.group.add(g);
  return g;
}

export function tree(ctx, x, z, { h = 7, y, color = 0x3f8a3a } = {}) {
  y = y ?? (ctx.heightAt ? ctx.heightAt(x, z) : 0);
  const g = new THREE.Group();
  const trunk = mesh(new THREE.CylinderGeometry(0.25, 0.4, h * 0.5, 5), mat(0x6a4c33));
  trunk.position.y = h * 0.25;
  g.add(trunk);
  const c = new THREE.Color(color).offsetHSL(ctx.rng.range(-0.03, 0.03), 0, ctx.rng.range(-0.06, 0.06));
  const crown = mesh(new THREE.IcosahedronGeometry(h * 0.38, 0), mat(c.getHex()));
  crown.position.y = h * 0.7;
  crown.scale.set(1, 0.85, 1);
  g.add(crown);
  g.position.set(x, y, z);
  ctx.group.add(g);
  return g;
}

export function mangrove(ctx, x, z, { h = 6, y = 0 } = {}) {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const curve = new THREE.QuadraticBezierCurve3(V(Math.cos(a) * 2, -0.5, Math.sin(a) * 2), V(Math.cos(a) * 1.2, 2, Math.sin(a) * 1.2), V(0, 2.2, 0));
    g.add(mesh(new THREE.TubeGeometry(curve, 5, 0.12, 4), mat(0x5a4632)));
  }
  const trunk = mesh(new THREE.CylinderGeometry(0.2, 0.3, h * 0.5, 5), mat(0x5a4632));
  trunk.position.y = 2 + h * 0.2;
  g.add(trunk);
  const crown = mesh(new THREE.IcosahedronGeometry(h * 0.45, 0), mat(0x2f6b35));
  crown.position.y = 2 + h * 0.55;
  crown.scale.set(1.2, 0.7, 1.2);
  g.add(crown);
  g.position.set(x, y, z);
  ctx.group.add(g);
  return g;
}

// ── Boats ─────────────────────────────────────────────────────
function hullShape(len, w) {
  const s = new THREE.Shape();
  s.moveTo(-len / 2, 0);
  s.quadraticCurveTo(-len / 2 + 1, -w * 0.4, 0, -w / 2);
  s.quadraticCurveTo(len / 2 - 1, -w * 0.4, len / 2, 0);
  s.quadraticCurveTo(len / 2 - 1, w * 0.4, 0, w / 2);
  s.quadraticCurveTo(-len / 2 + 1, w * 0.4, -len / 2, 0);
  return s;
}

export function boat(ctx, x, z, { len = 6, w = 1.6, color = 0x6b4a2e, y = 0, sail = false, sailColor = 0xb5452e, cabin = false, drift = 0.3, rot } = {}) {
  const g = new THREE.Group();
  const geo = new THREE.ExtrudeGeometry(hullShape(len, w), { depth: 0.9, bevelEnabled: false });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0.6, 0);
  g.add(mesh(geo, mat(color)));
  if (cabin) {
    const c = mesh(new THREE.BoxGeometry(len * 0.45, 1.4, w * 0.7), mat(0xf3ead8));
    c.position.y = 1.2;
    g.add(c);
    const roof = mesh(new THREE.BoxGeometry(len * 0.5, 0.2, w * 0.85), mat(0x7a4a2a));
    roof.position.y = 2;
    g.add(roof);
    const win = mat(0xffd27a, { emissive: 0xffb347, emissiveIntensity: 0 , unique: true});
    ctx.nightMats.push(win);
    const wnd = mesh(new THREE.BoxGeometry(len * 0.46, 0.4, w * 0.72), win);
    wnd.position.y = 1.4;
    g.add(wnd);
  }
  if (sail) {
    const sailGeo = new THREE.PlaneGeometry(len * 0.5, len * 0.75, 1, 6);
    const sp = sailGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) sp.setZ(i, Math.sin((sp.getY(i) / (len * 0.75) + 0.5) * Math.PI) * 0.35);
    sailGeo.computeVertexNormals();
    const sMat = mat(sailColor, { side: THREE.DoubleSide });
    for (let i = 0; i < 2; i++) {
      const s = mesh(sailGeo, sMat);
      s.position.set(-len * 0.15 + i * len * 0.32, len * 0.42 + 0.8, 0);
      s.rotation.y = Math.PI / 2 + 0.25;
      s.scale.setScalar(1 - i * 0.2);
      g.add(s);
      const mast = mesh(new THREE.CylinderGeometry(0.07, 0.07, len * 0.85), mat(0x4a3220));
      mast.position.set(s.position.x, len * 0.42 + 0.6, 0);
      g.add(mast);
    }
  }
  g.position.set(x, y, z);
  g.rotation.y = rot ?? ctx.rng() * Math.PI * 2;
  ctx.group.add(g);
  const phase = ctx.rng() * 10;
  const baseX = x, baseZ = z;
  ctx.anims.push((t) => {
    g.position.y = y + Math.sin(t * 1.3 + phase) * 0.15;
    g.rotation.z = Math.sin(t * 1.1 + phase) * 0.03;
    if (drift) {
      g.position.x = baseX + Math.sin(t * 0.05 * drift + phase) * 6 * drift;
      g.position.z = baseZ + Math.cos(t * 0.04 * drift + phase) * 4 * drift;
    }
  });
  return g;
}

export function basketBoat(ctx, x, z, { y = 0 } = {}) {
  const b = mesh(new THREE.SphereGeometry(1.1, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(0x3a5a7a, { side: THREE.DoubleSide }));
  b.position.set(x, y + 0.6, z);
  ctx.group.add(b);
  const phase = ctx.rng() * 10;
  ctx.anims.push((t) => (b.position.y = y + 0.6 + Math.sin(t * 1.4 + phase) * 0.1));
  return b;
}

// ── Buildings ─────────────────────────────────────────────────
export function gableRoof(w, d, h, color) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 - 0.4, 0);
  shape.lineTo(0, h);
  shape.lineTo(w / 2 + 0.4, 0);
  shape.lineTo(-w / 2 - 0.4, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d + 0.8, bevelEnabled: false });
  geo.translate(0, 0, -(d + 0.8) / 2);
  return mesh(geo, mat(color));
}

export function house(ctx, x, z, { w = 4, d = 6, h = 4, wall = 0xe8c46a, roof = 0x8a3b26, y, rot = 0, lanterns = false, floors = 1 } = {}) {
  y = y ?? (ctx.heightAt ? ctx.heightAt(x, z) : 0);
  const g = new THREE.Group();
  const body = mesh(new THREE.BoxGeometry(w, h * floors, d), mat(wall));
  body.position.y = (h * floors) / 2;
  g.add(body);
  const r = gableRoof(w, d, h * 0.45, roof);
  r.position.y = h * floors;
  g.add(r);
  // door + windows
  const door = mesh(new THREE.BoxGeometry(w * 0.4, h * 0.6, 0.1), mat(0x5a3a22));
  door.position.set(0, h * 0.3, d / 2 + 0.05);
  g.add(door);
  const winMat = mat(0xffd58a, { emissive: 0xffa640, emissiveIntensity: 0, unique: true });
  ctx.nightMats.push(winMat);
  for (let f = 0; f < floors; f++) {
    const wn = mesh(new THREE.BoxGeometry(w * 0.6, h * 0.25, 0.1), winMat);
    wn.position.set(0, h * (f + 0.75), d / 2 + 0.06);
    g.add(wn);
  }
  if (lanterns) {
    const colors = [0xff3b30, 0xffcc00, 0xff6f3c, 0x9b5de5, 0x00bbf9];
    for (let i = -1; i <= 1; i += 2) {
      const c = ctx.rng.pick(colors);
      const lm = mat(c, { emissive: c, emissiveIntensity: 0.3, unique: true });
      ctx.nightMats.push(lm);
      const l = mesh(new THREE.SphereGeometry(0.45, 8, 6), lm, { cast: false });
      l.scale.y = 1.25;
      l.position.set(i * w * 0.35, h * floors - 0.6, d / 2 + 0.7);
      g.add(l);
    }
  }
  g.position.set(x, y, z);
  g.rotation.y = rot;
  ctx.group.add(g);
  return g;
}

export function stiltHouse(ctx, x, z, { y, rot = 0 } = {}) {
  y = y ?? (ctx.heightAt ? ctx.heightAt(x, z) : 0);
  const g = new THREE.Group();
  for (const sx of [-2, 2]) for (const sz of [-3, 3]) {
    const p = mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.5), mat(0x5a4030));
    p.position.set(sx, 1.25, sz);
    g.add(p);
  }
  const floor = mesh(new THREE.BoxGeometry(5, 2.2, 7.5), mat(0xa27a4f));
  floor.position.y = 3.6;
  g.add(floor);
  const r = gableRoof(5, 7.5, 3, 0x6b5a3a);
  r.position.y = 4.7;
  g.add(r);
  const winMat = mat(0xffd58a, { emissive: 0xffa640, emissiveIntensity: 0, unique: true });
  ctx.nightMats.push(winMat);
  const wn = mesh(new THREE.BoxGeometry(5.05, 0.6, 2), winMat);
  wn.position.y = 3.8;
  g.add(wn);
  g.position.set(x, y, z);
  g.rotation.y = rot;
  ctx.group.add(g);
  return g;
}

const windowTexCache = {};
function windowTexture(seed = 0) {
  if (windowTexCache[seed]) return windowTexCache[seed];
  const tex = canvasTexture(64, 128, (c, w, h) => {
    c.fillStyle = "#1a1f2b";
    c.fillRect(0, 0, w, h);
    for (let y = 4; y < h; y += 8) for (let x = 4; x < w; x += 8) {
      const on = Math.random() < 0.55;
      c.fillStyle = on ? (Math.random() < 0.8 ? "#ffd98a" : "#bfe3ff") : "#2a3242";
      c.fillRect(x, y, 5, 5);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  windowTexCache[seed] = tex;
  return tex;
}

export function tower(ctx, x, z, { w = 6, d = 6, h = 30, color = 0xc9d3de, y = 0, taper = false } = {}) {
  const g = new THREE.Group();
  const tex = windowTexture(ctx.rng.int(0, 3));
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.3, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0 });
  ctx.nightMats.push(m);
  if (taper) {
    // Landmark 81-like stepped tower
    const steps = 5;
    for (let i = 0; i < steps; i++) {
      const s = 1 - i * 0.14;
      const seg = mesh(new THREE.BoxGeometry(w * s, h / steps, d * s), m);
      seg.position.y = (h / steps) * (i + 0.5);
      g.add(seg);
    }
    const spire = mesh(new THREE.ConeGeometry(w * 0.2, h * 0.15, 4), mat(0xdfe6ee, { metalness: 0.5 }));
    spire.position.y = h + h * 0.07;
    g.add(spire);
  } else {
    const b = mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.y = h / 2;
    g.add(b);
  }
  g.position.set(x, y, z);
  ctx.group.add(g);
  return { group: g, top: V(x, y + h + 2, z) };
}

// ── Lights for night scenes ──────────────────────────────────
export function nightLight(ctx, x, y, z, color = 0xffb35c, intensity = 30, dist = 40) {
  const l = new THREE.PointLight(color, 0, dist, 2);
  l.position.set(x, y, z);
  l.userData.nightIntensity = intensity;
  ctx.group.add(l);
  ctx.nightLights.push(l);
  return l;
}

// ── Clouds & birds ───────────────────────────────────────────
export function cloud(ctx, x, y, z, s = 1) {
  const g = new THREE.Group();
  const m = mat(0xffffff, { opacity: 0.92, roughness: 1 });
  for (let i = 0; i < 6; i++) {
    const p = mesh(new THREE.IcosahedronGeometry(ctx.rng.range(3, 6) * s, 1), m, { cast: false, receive: false });
    p.position.set(ctx.rng.range(-8, 8) * s, ctx.rng.range(-1, 2) * s, ctx.rng.range(-3, 3) * s);
    g.add(p);
  }
  g.position.set(x, y, z);
  ctx.group.add(g);
  ctx.clouds.push(g);
  const speed = ctx.rng.range(0.6, 1.4);
  ctx.anims.push((t, dt) => {
    g.position.x += dt * speed;
    if (g.position.x > 180) g.position.x = -180;
  });
  return g;
}

export function birds(ctx, n = 6, { y = 40, r = 50 } = {}) {
  const m = mat(0x222222, { side: THREE.DoubleSide });
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group();
    const wingGeo = new THREE.PlaneGeometry(1.4, 0.4);
    wingGeo.translate(0.7, 0, 0);
    const l = mesh(wingGeo, m, { cast: false }), rr = mesh(wingGeo, m, { cast: false });
    rr.rotation.y = Math.PI;
    g.add(l, rr);
    ctx.group.add(g);
    const phase = ctx.rng() * 10, rad = r * ctx.rng.range(0.6, 1.1), yy = y + ctx.rng.range(-5, 5);
    ctx.anims.push((t) => {
      const a = t * 0.15 + phase;
      g.position.set(Math.cos(a) * rad, yy + Math.sin(t + phase) * 2, Math.sin(a) * rad);
      g.rotation.y = -a;
      const f = Math.sin(t * 8 + phase) * 0.6;
      l.rotation.x = f; rr.rotation.x = -f;
      l.rotation.z = f; rr.rotation.z = -f;
    });
  }
}

// Floating particles (mist, sand, fireflies)
export function particles(ctx, { count = 300, area = 120, y = [0, 30], color = 0xffffff, size = 0.6, speed = 0.3, opacity = 0.6, night = false } = {}) {
  const geo = new THREE.BufferGeometry();
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = ctx.rng.range(-area / 2, area / 2);
    arr[i * 3 + 1] = ctx.rng.range(y[0], y[1]);
    arr[i * 3 + 2] = ctx.rng.range(-area / 2, area / 2);
  }
  geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
  const m = new THREE.PointsMaterial({ color, size, transparent: true, opacity, depthWrite: false });
  const p = new THREE.Points(geo, m);
  ctx.group.add(p);
  if (night) ctx.nightOnly.push(p);
  ctx.anims.push((t) => {
    p.rotation.y = t * 0.01 * speed;
    p.position.y = Math.sin(t * 0.3) * speed;
  });
  return p;
}

// Hanging path along a curve (roads, bridges, cable cars)
export function pathTube(ctx, points, { r = 0.6, color = 0x555555, segs = 120, emissive } = {}) {
  const curve = new THREE.CatmullRomCurve3(points);
  const m = emissive ? mat(color, { emissive, emissiveIntensity: 0.4, unique: true }) : mat(color);
  if (emissive) ctx.nightMats.push(m);
  const t = mesh(new THREE.TubeGeometry(curve, segs, r, 6), m);
  ctx.group.add(t);
  return { mesh: t, curve };
}

export function flag(ctx, x, y, z, { h = 10, color = 0xda251d } = {}) {
  const g = new THREE.Group();
  const pole = mesh(new THREE.CylinderGeometry(0.12, 0.12, h), mat(0xdddddd, { metalness: 0.6 }));
  pole.position.y = h / 2;
  g.add(pole);
  const tex = canvasTexture(96, 64, (c, w, hh) => {
    c.fillStyle = "#" + color.toString(16).padStart(6, "0");
    c.fillRect(0, 0, w, hh);
    // ngôi sao vàng 5 cánh
    c.fillStyle = "#ffde00";
    c.beginPath();
    const cx = w / 2, cy = hh / 2, R = hh * 0.3, r = R * 0.382;
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 ? r : R;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      c.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    c.closePath();
    c.fill();
  });
  const geo = new THREE.PlaneGeometry(4.5, 3, 10, 1);
  geo.translate(2.25, 0, 0);
  const f = mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.9 }), { cast: true });
  f.position.y = h - 1.6;
  g.add(f);
  const pos = geo.attributes.position;
  const base = Float32Array.from(pos.array);
  ctx.anims.push((t) => {
    for (let i = 0; i < pos.count; i++) {
      const xx = base[i * 3];
      pos.array[i * 3 + 2] = Math.sin(xx * 1.2 - t * 4) * 0.25 * (xx / 4.5);
    }
    pos.needsUpdate = true;
  });
  g.position.set(x, y, z);
  ctx.group.add(g);
  return g;
}

export { V };
export const pal = colorAt;

// Engine hiển thị "phòng 3D" cho từng điểm đến.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { SCENES } from "./scenes.js";
import { makeRng, makeNoise, clearMatCache } from "./utils.js";

const TIMES = {
  day: { top: 0x3f8fe0, bottom: 0xd6ecff, sun: 0xfff3e0, sunI: 2.6, hemiI: 1.0, sunPos: [80, 140, 60], exposure: 1.0, night: 0 },
  sunset: { top: 0x2c3e7a, bottom: 0xffa66b, sun: 0xff9a55, sunI: 2.0, hemiI: 0.55, sunPos: [-160, 40, -60], exposure: 1.05, night: 0.55 },
  night: { top: 0x020617, bottom: 0x16244a, sun: 0x9db4ff, sunI: 0.45, hemiI: 0.32, sunPos: [60, 120, -80], exposure: 1.1, night: 1 },
};

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export class Viewer {
  constructor(container, { onHotspot } = {}) {
    this.container = container;
    this.onHotspot = onHotspot;
    this.time = "day";

    const w = container.clientWidth, h = container.clientHeight;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.labels = new CSS2DRenderer();
    this.labels.setSize(w, h);
    Object.assign(this.labels.domElement.style, { position: "absolute", inset: "0", pointerEvents: "none" });
    container.appendChild(this.labels.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, w / h, 0.5, 2500);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 320;
    this.controls.autoRotateSpeed = 0.5;
    this.controls.addEventListener("start", () => {
      this.flight = null;
      this.stopTour();
    });

    // bầu trời
    this.skyUniforms = { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } };
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(1200, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: this.skyUniforms,
        vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: "uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float t = clamp(vP.y*1.6+0.15,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, pow(t,0.8)),1.0); }",
      })
    );
    this.sky = sky;
    this.scene.add(sky);
    const starGeo = new THREE.BufferGeometry();
    const sp = [];
    for (let i = 0; i < 1800; i++) {
      const v = new THREE.Vector3().randomDirection();
      v.y = Math.abs(v.y);
      v.multiplyScalar(1000);
      sp.push(v.x, v.y, v.z);
    }
    starGeo.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true }));
    this.scene.add(this.stars);
    this.moon = new THREE.Mesh(new THREE.SphereGeometry(18, 20, 16), new THREE.MeshBasicMaterial({ color: 0xf5f3ce }));
    this.moon.position.set(-300, 380, -700);
    this.scene.add(this.moon);

    this.hemi = new THREE.HemisphereLight(0xdbefff, 0x5a6b3a, 1);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -170; sc.right = 170; sc.top = 170; sc.bottom = -170; sc.near = 1; sc.far = 600;
    this.sun.shadow.bias = -0.0005;
    this.scene.add(this.sun, this.sun.target);
    this.scene.fog = new THREE.Fog(0xd6ecff, 220, 900);

    this.clock = new THREE.Clock();
    this.raf = 0;
    this.loop = this.loop.bind(this);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.loop();
  }

  load(dest) {
    this.unload();
    const group = new THREE.Group();
    const ctx = {
      rng: makeRng(dest.id),
      noise: makeNoise(dest.id + "-n"),
      group,
      anims: [],
      nightMats: [],
      nightLights: [],
      nightOnly: [],
      clouds: [],
      anchors: [],
      named: {},
      heightAt: null,
      camera: null,
      env: {},
    };
    const build = SCENES[dest.scene] || SCENES.beach;
    build(ctx, dest.variant);
    this.ctx = ctx;
    this.group = group;
    this.scene.add(group);

    // điểm chạm (hotspot)
    this.hotspots = [];
    const hl = dest.highlights || [];
    hl.forEach((h, i) => {
      let p = (h.at && ctx.named[h.at]) || ctx.anchors[i];
      if (!p) {
        const a = (i / hl.length) * Math.PI * 2;
        const x = Math.cos(a) * 40, z = Math.sin(a) * 40;
        p = new THREE.Vector3(x, (ctx.heightAt ? ctx.heightAt(x, z) : 0) + 8, z);
      }
      const hs = new THREE.Group();
      hs.position.copy(p);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd400, transparent: true, opacity: 0.9, depthTest: false });
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.9, 32), ringMat);
      ring.renderOrder = 999;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false }));
      dot.renderOrder = 999;
      hs.add(ring, dot);
      const el = document.createElement("button");
      el.className = "hotspot-label";
      el.innerHTML = `<span class="hs-num">${i + 1}</span><span class="hs-name">${h.name}</span>`;
      el.style.pointerEvents = "auto";
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        this.focus(i);
        this.onHotspot?.(i);
      });
      const label = new CSS2DObject(el);
      label.position.set(0, 2.6, 0);
      hs.add(label);
      group.add(hs);
      this.hotspots.push({ group: hs, ring, el, pos: p.clone() });
    });

    const cam = ctx.camera || { pos: new THREE.Vector3(0, 50, 120), target: new THREE.Vector3(0, 5, 0) };
    this.home = { pos: cam.pos.clone(), target: cam.target.clone() };
    // bay vào từ xa
    this.camera.position.copy(cam.pos).multiplyScalar(1.8).add(new THREE.Vector3(0, 60, 0));
    this.controls.target.copy(cam.target);
    this.flyTo(cam.pos, cam.target, 2.6);
    this.setTime(this.time);
  }

  unload() {
    this.stopTour();
    if (!this.group) return;
    this.scene.remove(this.group);
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach((m) => {
          if (m.map) m.map.dispose();
          if (m.emissiveMap) m.emissiveMap.dispose();
          m.dispose();
        });
      }
      if (o.isCSS2DObject) o.element.remove();
    });
    clearMatCache();
    this.group = null;
    this.hotspots = [];
  }

  setTime(mode) {
    this.time = mode;
    const p = TIMES[mode];
    const cave = this.ctx?.env?.cave;
    this.skyUniforms.top.value.set(cave ? 0x0b0a08 : p.top);
    this.skyUniforms.bottom.value.set(cave ? 0x1a1611 : p.bottom);
    this.scene.fog.color.set(cave ? 0x15120e : p.bottom);
    this.scene.fog.near = cave ? 60 : 160;
    this.scene.fog.far = cave ? 320 : 480;
    this.sun.color.set(p.sun);
    this.sun.intensity = cave ? 0.15 : p.sunI;
    this.sun.position.set(...p.sunPos);
    this.hemi.intensity = cave ? 0.35 : p.hemiI;
    this.hemi.color.set(mode === "night" ? 0x6a7fb0 : mode === "sunset" ? 0xffc9a0 : 0xdbefff);
    this.renderer.toneMappingExposure = p.exposure;
    this.stars.visible = !cave && mode === "night";
    this.moon.visible = !cave && mode === "night";
    this.sky.visible = true;
    const nightK = cave ? 1 : p.night;
    if (this.ctx) {
      this.ctx.nightMats.forEach((m) => (m.emissiveIntensity = 0.15 + nightK * 1.6));
      this.ctx.nightLights.forEach((l) => (l.intensity = (l.userData.nightIntensity || 20) * nightK * 3));
      this.ctx.nightOnly.forEach((o) => (o.visible = nightK > 0.5));
      this.ctx.clouds.forEach((c) => c.traverse((o) => o.material && o.material.color?.set(mode === "night" ? 0x3a4560 : mode === "sunset" ? 0xffd2b0 : 0xffffff)));
    }
  }

  flyTo(pos, target, dur = 1.6) {
    this.flight = {
      t: 0, dur,
      fromPos: this.camera.position.clone(), toPos: pos.clone(),
      fromTarget: this.controls.target.clone(), toTarget: target.clone(),
    };
  }

  focus(i) {
    const hs = this.hotspots?.[i];
    if (!hs) return;
    this.hotspots.forEach((h, k) => h.el.classList.toggle("active", k === i));
    const target = hs.pos.clone();
    const dir = this.camera.position.clone().sub(target).setY(0).normalize();
    if (!isFinite(dir.x)) dir.set(0, 0, 1);
    const pos = target.clone().add(dir.multiplyScalar(34)).add(new THREE.Vector3(0, 16, 0));
    this.flyTo(pos, target);
  }

  resetView() {
    if (!this.home) return;
    this.hotspots?.forEach((h) => h.el.classList.remove("active"));
    this.flyTo(this.home.pos, this.home.target);
  }

  setAutoRotate(on) {
    this.controls.autoRotate = on;
  }

  startTour(onStep) {
    this.stopTour();
    let i = 0;
    const step = () => {
      if (!this.hotspots?.length) return;
      this.focus(i);
      onStep?.(i);
      i = (i + 1) % this.hotspots.length;
    };
    step();
    this.tourTimer = setInterval(step, 6000);
  }

  stopTour() {
    if (this.tourTimer) clearInterval(this.tourTimer);
    this.tourTimer = null;
  }

  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.labels.setSize(w, h);
  }

  loop() {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;
    if (this.flight) {
      const f = this.flight;
      f.t += dt / f.dur;
      const k = easeInOut(Math.min(1, f.t));
      this.camera.position.lerpVectors(f.fromPos, f.toPos, k);
      this.controls.target.lerpVectors(f.fromTarget, f.toTarget, k);
      if (f.t >= 1) this.flight = null;
    }
    this.ctx?.anims.forEach((fn) => fn(t, dt));
    this.hotspots?.forEach((h, i) => {
      h.ring.lookAt(this.camera.position);
      const s = 1 + Math.sin(t * 3 + i) * 0.18;
      h.ring.scale.setScalar(s);
    });
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.labels.render(this.scene, this.camera);
  }

  screenshot() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL("image/png");
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.unload();
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.labels.domElement.remove();
  }
}

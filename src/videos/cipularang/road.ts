// Tol Cipularang, Jakarta-bound, KM 100 -> KM 90: a long downhill (about 6 %) through green hills, built in code.
//   s = metres along the road from KM 100 (KM n sits at s = (100 - n) * 1000); d = metres to the right of the median
//   centre (the Jakarta carriageway is at d < 0: Indonesia drives on the left, the median is on the driver's right).
//   Each scene builds a ~1.4 km window of road + terrain around its own s, with coordinates relative to that point.
// Everything is a pure function of t (traffic, lights, smoke), so any render tab draws the same frame.
import * as THREE from "three";
import { canvasTex } from "../ketindihan2/sets";
import { hash, sm } from "../../lib/acting";
import { NOINK } from "../bridge/ink";
import { mdl, pbr, parts } from "./models";

export type V3 = [number, number, number];
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
export const shad = <T extends THREE.Object3D>(o: T, cast = true) => { o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
export const glowT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.22, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
export const glow = (g: THREE.Object3D, col: string, s: number, p: V3, op = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.scale.setScalar(s); sp.position.set(...p); sp.layers.set(NOINK); sp.renderOrder = 6; g.add(sp); return sp; };

// ---------------- the road's centre line (tables every 2 m) ----------------
const S0 = -3000, S1 = 12000, DS = 2, N = (S1 - S0) / DS + 1;
const TX = new Float64Array(N), TZ = new Float64Array(N), TY = new Float64Array(N), TH = new Float64Array(N);
/** downhill grade (positive = falling toward Jakarta): flat-ish before KM 100, then ~6 % */
export const grade = (s: number) => 0.006 + 0.056 * sm((s + 250) / 650) + 0.007 * Math.sin(s / 830 + 1.2) * sm((s + 250) / 650);
const heading = (s: number) => 0.34 * Math.sin(s / 860 + 0.4) + 0.14 * Math.sin(s / 390 + 2.1);
{ let x = 0, z = 0, y = 0; const i0 = Math.round(-S0 / DS);
  TX[i0] = 0; TZ[i0] = 0; TY[i0] = 0; TH[i0] = heading(0);
  for (let i = i0 + 1; i < N; i++) { const s = S0 + (i - 0.5) * DS, h = heading(s); x += Math.sin(h) * DS; z -= Math.cos(h) * DS; y -= grade(s) * DS; TX[i] = x; TZ[i] = z; TY[i] = y; TH[i] = heading(S0 + i * DS); }
  x = 0; z = 0; y = 0; for (let i = i0 - 1; i >= 0; i--) { const s = S0 + (i + 0.5) * DS, h = heading(s); x -= Math.sin(h) * DS; z += Math.cos(h) * DS; y += grade(s) * DS; TX[i] = x; TZ[i] = z; TY[i] = y; TH[i] = heading(S0 + i * DS); } }
const look = (A: Float64Array, s: number) => { const f = (Math.min(S1 - 0.001, Math.max(S0, s)) - S0) / DS, i = Math.floor(f), u = f - i; return A[i] + (A[i + 1] - A[i]) * u; };
/** absolute road frame at (s, d): position (median centre + d to the right), tangent T, right R, pitch */
export const roadAbs = (s: number, d = 0) => { const h = look(TH, s), T = V(Math.sin(h), 0, -Math.cos(h)), R = V(Math.cos(h), 0, Math.sin(h));
  return { p: V(look(TX, s), look(TY, s), look(TZ, s)).addScaledVector(R, d), T, R, yaw: -h, pitch: -Math.atan(grade(s)) }; };
export const kmS = (km: number) => (100 - km) * 1000;

// cross-section (d)
export const MED = 4, IN_SH = 5.5, LANE_R = -7.3, LANE_L = -10.9, OUT_EDGE = 12.7, SHOULDER = -14.2, EDGE = 15.7, VERGE = 17.6;
/** escape lanes (Jakarta side, branching left off the shoulder): KM 92+600 (sharp entry) and KM 91+400 (gravel bed) */
export const ESC = [{ s: kmS(92.6), ang: 0.36, len: 260, w: 8, rise: 0.1 }, { s: kmS(91.4), ang: 0.13, len: 380, w: 9, rise: 0.085 }];
export type Esc = (typeof ESC)[number];
const GORE_U = 22, VC = 30; // the paved fan between the road edge and the lane ends ~GORE_U + 30 m in; vertical curve length
/** escape lane frame (absolute): lane centre starts beside the shoulder at E.s, heading off to the left at E.ang */
export const escFrame = (E: Esc) => { const f = roadAbs(E.s, 0), dir = f.T.clone().multiplyScalar(Math.cos(E.ang)).addScaledVector(f.R, -Math.sin(E.ang)), side = V(-dir.z, 0, dir.x), p0 = f.p.clone().addScaledVector(f.R, -(EDGE + E.w / 2 + 0.3)); return { f, dir, side, p0, y0: f.p.y }; };
/** lane surface height (absolute) at u metres in: a vertical curve from the road's fall to the lane's climb */
export const escY = (E: Esc, u: number) => { const g = grade(E.s), y0 = roadAbs(E.s, 0).p.y; if (u <= 0) return y0 - g * u; if (u < VC) return y0 - g * u + ((E.rise + g) * u * u) / (2 * VC); return y0 - g * VC + ((E.rise + g) * VC) / 2 + E.rise * (u - VC); };
/** how far the paved fan reaches to the right of the lane's right edge at u (0 once the lane has left the road) */
export const goreW = (E: Esc, u: number) => (u < 0 ? 0 : ((0.3 + u * Math.sin(E.ang)) / Math.cos(E.ang)) * (1 - sm((u - GORE_U) / 30)));
/** absolute point on the lane: u metres in, v metres right of its centre line (the fan blends down to the road) */
export const escAbs = (E: Esc, u: number, v: number, h = 0) => { const F = escFrame(E), p = F.p0.clone().addScaledVector(F.dir, u).addScaledVector(F.side, v); let y = escY(E, u);
  const gw = goreW(E, u); if (v > E.w / 2 && gw > 0.01) { const k = Math.min(1, (v - E.w / 2) / gw), sr = E.s + p.clone().sub(F.f.p).dot(F.f.T); y = y + (roadAbs(sr, 0).p.y - y) * k * (1 - sm((u - GORE_U) / 30)); }
  p.y = y + h; return p; };

// ---------------- looks (sky, sun, haze) ----------------
export type LookName = "day" | "hot" | "dusk" | "night" | "fog" | "morning" | "dawn";
type TolLook = { sky: [number, string][]; sun: string; sunI: number; hemi: [string, string, number]; elev: number; az: number; mount: string; disc?: string; discS?: number; clouds: string; stars?: boolean };
export const TOL: Record<LookName, TolLook> = {
  day: { sky: [[0, "#2f6fd0"], [0.32, "#5f9fe8"], [0.47, "#a8d0f2"], [0.5, "#d8e8f2"], [0.52, "#8fa8b8"], [1, "#4a5a50"]], sun: "#fff1dc", sunI: 2.6, hemi: ["#a8c8f0", "#5a6a3a", 1.0], elev: 0.95, az: 0.6, mount: "#7d9cc0", clouds: "#ffffff" },
  hot: { sky: [[0, "#1f5cc8"], [0.3, "#4a8ee8"], [0.46, "#9cc8f4"], [0.5, "#e2eef6"], [0.52, "#8fa8b8"], [1, "#4a5a50"]], sun: "#fff4e0", sunI: 3.0, hemi: ["#9cc0f0", "#606a3a", 1.0], elev: 1.1, az: 0.9, mount: "#86a6cc", clouds: "#ffffff" },
  dusk: { sky: [[0, "#2a2a6a"], [0.25, "#5a3f8a"], [0.38, "#b4568a"], [0.45, "#f0806a"], [0.49, "#ffc070"], [0.51, "#ffd890"], [0.53, "#6a4a6a"], [1, "#2a2030"]], sun: "#ffb070", sunI: 2.4, hemi: ["#8a70b8", "#4a3040", 0.8], elev: 0.09, az: -1.05, mount: "#7a5a8a", disc: "#ffd2a0", discS: 120, clouds: "#ffb8a0" },
  night: { sky: [[0, "#060a1c"], [0.4, "#101a38"], [0.5, "#24305a"], [0.53, "#141a2a"], [1, "#05060a"]], sun: "#8aa4e0", sunI: 0.55, hemi: ["#30406e", "#0a0c14", 0.5], elev: 0.7, az: 2.2, mount: "#141c34", clouds: "#3a4468", stars: true },
  fog: { sky: [[0, "#18263a"], [0.4, "#2a3e52"], [0.5, "#4a6270"], [0.53, "#2a3a44"], [1, "#0c1216"]], sun: "#9ab8d0", sunI: 0.5, hemi: ["#4a6a80", "#10181c", 0.55], elev: 0.9, az: 2.0, mount: "#26384a", clouds: "#4a5a6a" },
  morning: { sky: [[0, "#3a7ad8"], [0.32, "#78b0ec"], [0.46, "#c4e0f4"], [0.49, "#fff0d0"], [0.51, "#ffe4b8"], [0.53, "#a0a890"], [1, "#4a5a40"]], sun: "#ffe0b0", sunI: 2.8, hemi: ["#b0d0f4", "#5a6a3a", 0.95], elev: 0.32, az: -0.5, mount: "#8eaed0", disc: "#fff4d8", discS: 90, clouds: "#fff4e8" },
  dawn: { sky: [[0, "#1c2a5a"], [0.3, "#3a4a8a"], [0.44, "#a06a8a"], [0.49, "#f0a080"], [0.52, "#ffc898"], [0.54, "#4a4050"], [1, "#1a1820"]], sun: "#ffc090", sunI: 1.4, hemi: ["#6a7ab0", "#3a3038", 0.7], elev: 0.08, az: 0.4, mount: "#4a4a78", disc: "#ffd8b0", discS: 80, clouds: "#e8a8a0" },
};
export const skyTex = (L: TolLook) => canvasTex(1024, 1024, (g) => { const gr = g.createLinearGradient(0, 0, 0, 1024); for (const [u, c] of L.sky) gr.addColorStop(u, c); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  if (L.stars) for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,240,${0.3 + 0.6 * hash(i * 6.6)})`; g.fillRect(hash(i * 1.9) * 1024, hash(i * 8.3) * 470, 1.6, 1.6); }
  for (let i = 0; i < 26; i++) { const x = hash(i * 3.1) * 1024, y = 380 + hash(i * 5.3) * 110, w = 50 + hash(i * 7.7) * 170; g.fillStyle = L.clouds + "22"; g.beginPath(); g.ellipse(x, y, w, 5 + 6 * hash(i * 4.1), 0, 0, 7); g.fill(); } });

// ---------------- terrain heights (relative to the road at the same s) ----------------
const n2 = (x: number, z: number, f: number, sd: number) => Math.sin(x * f + sd) * Math.cos(z * f * 1.3 + sd * 2) * 0.6 + Math.sin((x + z) * f * 0.7 + sd * 3) * 0.4;
/** cut (+) or fill (-) beside the road, by s: Cipularang alternates cuttings and embankments */
const cutL = (s: number) => 7 * Math.sin(s / 240 + 1) + 4 * Math.sin(s / 93 + 2) + 3;
const cutR = (s: number) => -4 + 5 * Math.sin(s / 310 + 4) + 2 * Math.sin(s / 77);
/** terrain height at road station s, offset d (|d| > VERGE), world x/z for noise */
const terrH = (s: number, d: number, x: number, z: number) => {
  const e = Math.abs(d) - VERGE, near = d < 0 ? cutL(s) : cutR(s);
  const slope = near * sm(e / (Math.abs(near) * 1.8 + 4));
  if (d < 0) { const hills = 22 * (0.6 + 0.4 * n2(x, z, 0.004, 1)) + 10 * n2(x, z, 0.011, 2) + 4 * n2(x, z, 0.03, 5); return slope + hills * sm((e - 14) / 110) + 0.4 * n2(x, z, 0.2, 7); }
  const valley = -26 * sm((e - 18) / 120) * (1 - sm((e - 260) / 200)) + 70 * sm((e - 240) / 260), rolls = 8 * n2(x, z, 0.009, 3) + 3 * n2(x, z, 0.035, 6);
  return slope + valley + rolls * sm((e - 10) / 60) + 0.4 * n2(x, z, 0.2, 8);
};

export type TolOpts = { s: number; look: LookName; from?: number; to?: number; traffic?: Traffic[]; km?: number[]; /** KM signs at chosen spots: [km, s] */ kmAt?: [number, number][]; warn?: boolean; gantry?: number; fogK?: number; shadowSize?: number; noTrees?: boolean; esc?: boolean };
/** a vehicle of the traffic: model, lane d, speed (m/s; negative = Bandung-bound, uphill on the far side), s at t = 0 */
export type Traffic = { m: "pickup" | "bus"; d: number; v: number; s0: number; seed?: number };

export class Tol {
  root = new THREE.Group(); sunDir = V(0, 1, 0); sun!: THREE.DirectionalLight; hemi!: THREE.HemisphereLight; base: THREE.Vector3; L: TolLook;
  sA: number; sB: number; private traffic: { o: THREE.Object3D; T: Traffic; lamps: THREE.Sprite[] }[] = []; private sunAt = V(0, 0, 0); private shadowS: number; private discSp?: THREE.Sprite;
  constructor(public o: TolOpts) {
    this.L = TOL[o.look]; this.base = roadAbs(o.s).p; this.sA = o.s + (o.from ?? -380); this.sB = o.s + (o.to ?? 1000); this.shadowS = o.shadowSize ?? 30;
    this.sky(); this.light(); this.surfaces(); this.terrain(); this.rails(); this.signs(); if (o.esc !== false) this.escapes(); if (!o.noTrees) this.plants(); this.backdrop();
    for (const T of o.traffic ?? []) { const v = mdl(T.m); const g = new THREE.Group(); g.add(v); v.rotation.y = (T.v < 0 ? Math.PI : 0) + (T.m === "bus" ? Math.PI : 0); this.root.add(g);
      const L = T.m === "bus" ? [6, 1.0, 1.0] : [2.45, 0.8, 0.72]; const lamps: THREE.Sprite[] = []; const fw = T.v < 0 ? 1 : -1;
      for (const sd of [-1, 1]) { lamps.push(glow(g, "#fff4dc", 1.3, [sd * L[2], L[1], fw * L[0]], 0.9)); lamps.push(glow(g, "#ff3020", 0.7, [sd * L[2], L[1] + 0.1, -fw * L[0]], 0.8)); }
      this.traffic.push({ o: g, T, lamps }); }
  }
  /** local position of road point (s, d), h metres above the surface */
  at(s: number, d = 0, h = 0) { return roadAbs(s, d).p.sub(this.base).add(V(0, h, 0)); }
  /** local height of the ground at (s, d): the road surface, or the terrain beyond the verge */
  gy(s: number, d: number) { if (Math.abs(d) <= VERGE) return this.at(s, d).y; const f = roadAbs(s, 0), w = f.p.clone().addScaledVector(f.R, d); return w.y + terrH(s, d, w.x, w.z) - this.base.y; }
  frame(s: number, d = 0) { const f = roadAbs(s, d); f.p.sub(this.base); return f; }
  /** put an object on the road: origin at (s, d), facing Jakarta (-z local), pitched with the grade */
  place(obj: THREE.Object3D, s: number, d: number, yaw = 0, lift = 0) { const f = this.frame(s, d); obj.position.copy(f.p).add(V(0, lift, 0)); obj.rotation.set(f.pitch * Math.cos(yaw), f.yaw + yaw, 0, "YXZ"); obj.updateMatrixWorld(true); return f; }
  /** move the sun's shadow box to p (snapped to its texels, so static shadows never crawl) */
  shadowAt(p: THREE.Vector3) { const S = this.sun, d = this.sunDir, size = (2 * this.shadowS) / S.shadow.mapSize.x;
    const up = Math.abs(d.y) > 0.95 ? V(1, 0, 0) : V(0, 1, 0), ax = up.clone().cross(d).normalize(), ay = d.clone().cross(ax).normalize();
    const a = Math.round(p.dot(ax) / size) * size, b = Math.round(p.dot(ay) / size) * size, c = p.dot(d); this.sunAt.copy(ax.multiplyScalar(a)).add(ay.multiplyScalar(b)).addScaledVector(d, c);
    S.target.position.copy(this.sunAt); S.position.copy(this.sunAt).addScaledVector(d, 150); S.target.updateMatrixWorld(); S.updateMatrixWorld(); }
  update(t: number) {
    for (const { o, T, lamps } of this.traffic) { const s = T.s0 + T.v * t; o.visible = s > this.sA + 20 && s < this.sB - 20; if (!o.visible) continue; this.place(o, s, T.d, 0, 0); lamps.forEach((l) => (l.visible = this.o.look === "dusk" || this.o.look === "night" || this.o.look === "fog" || this.o.look === "dawn")); }
  }
  // ---------------- builders ----------------
  private sky() { const L = this.L;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(7600, 48, 24), new THREE.MeshBasicMaterial({ map: skyTex(L), side: THREE.BackSide, fog: false, depthWrite: false })); sky.layers.set(NOINK); sky.renderOrder = -5; this.root.add(sky); (this as unknown as { skyM: THREE.Mesh }).skyM = sky;
    this.sunDir.set(Math.cos(L.elev) * Math.sin(L.az), Math.sin(L.elev), -Math.cos(L.elev) * Math.cos(L.az)).normalize();
    if (L.disc) { const sp = glow(this.root, L.disc, (L.discS ?? 100) * 2, [0, 0, 0], 1); sp.position.copy(this.sunDir.clone().multiplyScalar(7000)); sp.material.fog = false; this.discSp = sp; const c = glow(this.root, L.disc, (L.discS ?? 100) * 0.36, [0, 0, 0], 1); c.position.copy(sp.position); c.material.fog = false; }
    for (let i = 0; i < 16; i++) { const c = mdl(i % 2 ? "cloud_1" : "cloud_2", 60 + 90 * hash(i * 2.7)); const a = hash(i * 1.3) * Math.PI * 2, r = 900 + 1300 * hash(i * 4.4); c.position.set(Math.cos(a) * r, 260 + 340 * hash(i * 3.3), Math.sin(a) * r); c.rotation.y = hash(i) * 6;
      c.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; m.material = new THREE.MeshBasicMaterial({ color: L.clouds, transparent: true, opacity: 0.85, fog: false }); m.layers.set(NOINK); } }); this.root.add(c); } }
  private light() { const L = this.L, R = this.root;
    this.hemi = new THREE.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2]); R.add(this.hemi);
    const sun = new THREE.DirectionalLight(L.sun, L.sunI); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); const S = this.shadowS;
    Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 20, far: 320 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3; R.add(sun, sun.target); this.sun = sun; this.shadowAt(V(0, 0, 0)); }
  /** a strip along the road between offsets d0..d1 (h = height above the road surface), uv in metres / tile */
  private strip(d0: number, d1: number, mat: THREE.Material, h = 0, tile = 4, step = 4, hFn?: (s: number) => number) {
    if (d1 < d0) [d0, d1] = [d1, d0]; const pos: number[] = [], uv: number[] = [], idx: number[] = []; let n = 0;
    for (let s = this.sA; s <= this.sB + 0.01; s += step) { for (const d of [d0, d1]) { const p = this.at(s, d, h + (hFn ? hFn(s) : 0)); pos.push(p.x, p.y, p.z); uv.push(d / tile, s / tile); } if (n) idx.push(2 * n - 2, 2 * n - 1, 2 * n, 2 * n - 1, 2 * n + 1, 2 * n); n++; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.root.add(m); return m; }
  private surfaces() {
    const asph = new THREE.MeshStandardMaterial({ ...pbr("asphalt_02", 1, 1), color: "#8a8c96", roughness: 0.85 }), sh = new THREE.MeshStandardMaterial({ ...pbr("asphalt_02", 1, 1), color: "#a8a6a4", roughness: 0.9 });
    for (const sd of [-1, 1]) { this.strip(sd * IN_SH, sd * OUT_EDGE, asph, 0, 4); this.strip(sd * OUT_EDGE, sd * EDGE, sh, 0.004, 4); this.strip(sd * MED, sd * IN_SH, sh, 0.004, 4);
      // verge: a concrete U-ditch then grass
      this.strip(sd * EDGE, sd * (EDGE + 0.5), std("#a8a49a", { roughness: 0.95 }), -0.05, 2); this.strip(sd * (EDGE + 0.5), sd * (EDGE + 1.1), std("#4a4a46", { roughness: 1 }), -0.42, 2); this.strip(sd * (EDGE + 1.1), sd * VERGE, std("#a8a49a", { roughness: 0.95 }), -0.05, 2); }
    const grass = new THREE.MeshStandardMaterial({ ...pbr("leafy_grass", 1, 1), color: "#7a9a5a", roughness: 1 }); this.strip(-MED, MED, grass, -0.12, 3);
    // markings: solid white outer edge, dashed white lane line, solid yellow inner edge (both carriageways)
    const white = new THREE.MeshStandardMaterial({ color: "#f2f0e8", roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), yellow = new THREE.MeshStandardMaterial({ color: "#f0c030", roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (const sd of [-1, 1]) { this.strip(sd * (OUT_EDGE - 0.1), sd * (OUT_EDGE + 0.1), white, 0.01, 1, 2); this.strip(sd * (IN_SH + 0.1), sd * (IN_SH - 0.1), yellow, 0.01, 1, 2);
      const dm = sd * 9.1;
      const P2: number[] = [], I2: number[] = []; let m = 0; for (let s = Math.ceil(this.sA / 13) * 13; s < this.sB; s += 13) { for (let k = 0; k <= 2; k++) { const q = s + k * 2.5; for (const dd of [dm - 0.08, dm + 0.08]) { const p = this.at(q, dd, 0.012); P2.push(p.x, p.y, p.z); } if (k) I2.push(2 * m - 2, 2 * m - 1, 2 * m, 2 * m - 1, 2 * m + 1, 2 * m); m++; } }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P2, 3)); g.setIndex(I2); g.computeVertexNormals(); const me = new THREE.Mesh(g, white); me.receiveShadow = true; this.root.add(me); }
  }
  private terrain() {
    const ds = 7, cols = [0, 0.6, 1.5, 3, 5, 8, 12, 17, 24, 33, 45, 60, 80, 105, 140, 185, 240, 310, 400, 520, 680, 900];
    for (const sd of [-1, 1]) { const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = []; let rows = 0; const C = new THREE.Color();
      for (let s = this.sA - 200; s <= this.sB + 400; s += ds) { const f = roadAbs(s, 0);
        for (const e of cols) { const d = sd * (VERGE + e), w = f.p.clone().addScaledVector(f.R, d); let h = terrH(s, d, w.x, w.z);
          if (sd < 0) for (const E of ESC) { const q = this.escLocal(E, w, s); if (q) h = Math.min(h, q.h - 0.35) * q.k + h * (1 - q.k); }
          const p = w.add(V(0, h - 0.06, 0)).sub(this.base); pos.push(p.x, p.y, p.z); uv.push(d / 6, s / 6);
          const k = 0.5 + 0.5 * n2(w.x, w.z, 0.05, 4), dry = sm((h - 30) / 40) * 0.3 + (Math.abs(h) > 3 && e < 25 ? 0.15 : 0); C.setRGB(0.66 + 0.2 * dry + 0.12 * k, 0.86 - 0.1 * dry + 0.08 * k, 0.5 - 0.05 * dry + 0.06 * k); col.push(C.r, C.g, C.b); }
        rows++; }
      const nc = cols.length; for (let r = 0; r < rows - 1; r++) for (let c = 0; c < nc - 1; c++) { const a = r * nc + c, b = a + 1, cc = a + nc, dd = cc + 1; if (sd < 0) idx.push(a, cc, b, b, cc, dd); else idx.push(a, b, cc, b, dd, cc); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ ...pbr("leafy_grass", 1, 1), color: "#88a868", vertexColors: true, roughness: 1 })); m.receiveShadow = true; m.castShadow = true; this.root.add(m); }
  }
  /** is world point w inside escape lane E's corridor? returns the lane height there (relative to the road at s) and a blend 0..1 */
  private escLocal(E: Esc, w: THREE.Vector3, s: number) { const F = escFrame(E), rel = w.clone().sub(F.p0), u = rel.dot(F.dir), v = rel.dot(F.side); if (u < -6 || u > E.len + 30) return null;
    const vr = E.w / 2 + goreW(E, u); const out = v < -E.w / 2 ? -E.w / 2 - v : v > vr ? v - vr : 0, k = 1 - sm((out - 2) / 12); if (k <= 0) return null;
    const uu = Math.max(0, Math.min(E.len, u)), y = escAbs(E, uu, Math.max(-E.w / 2, Math.min(vr, v))).y; return { h: y - roadAbs(s, 0).p.y, k: k * sm((u + 6) / 6) }; }
  /** W-beam guardrail along offset d between s0..s1 (posts every 4 m), skipping the [skip] ranges */
  private rail(d: number, s0: number, s1: number, skip: [number, number][] = []) {
    const prof: [number, number][] = [[0.0, 0.5], [0.05, 0.56], [0.0, 0.63], [0.05, 0.7], [0.0, 0.77]], side = Math.sign(d), pos: number[] = [], idx: number[] = []; let n = 0, run = false;
    const steel = new THREE.MeshStandardMaterial({ color: "#c8ccd0", roughness: 0.35, metalness: 0.7, side: THREE.DoubleSide }), post = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 0.85, 0.15), std("#8a8e92", { metalness: 0.5, roughness: 0.5 }), 600); let pn = 0; const M = new THREE.Matrix4();
    for (let s = s0; s <= s1; s += 4) { const sk = skip.some(([a, b]) => s > a && s < b); if (sk) { run = false; continue; }
      for (const [o, h] of prof) { const p = this.at(s, d - side * o, h); pos.push(p.x, p.y, p.z); } if (run) for (let k = 0; k < prof.length - 1; k++) { const a = (n - 1) * prof.length + k, b = n * prof.length + k; idx.push(a, b, a + 1, b, b + 1, a + 1); } n++; run = true;
      if (pn < 600) { const p = this.at(s, d + side * 0.12, 0.42); M.makeTranslation(p.x, p.y, p.z); post.setMatrixAt(pn++, M); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, steel); m.castShadow = m.receiveShadow = true; this.root.add(m);
    post.count = pn; post.castShadow = post.receiveShadow = true; this.root.add(post); }
  private rails() { const sk: [number, number][] = ESC.map((E) => [E.s - 12, E.s + 62] as [number, number]);
    for (const sd of [-1, 1]) this.rail(sd * (MED - 0.4), this.sA, this.sB); this.rail(-(EDGE + 1.6), this.sA, this.sB, sk); this.rail(EDGE + 1.6, this.sA, this.sB);
    // reflector posts (patok) every 50 m on the left verge, and hectometre stones every 100 m
    const pm = std("#f4f2ec", { roughness: 0.6 }), rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.9, 0.2), toneMapped: false });
    for (let s = Math.ceil(this.sA / 100) * 100; s < this.sB; s += 100) { const g = new THREE.Group(); const b = shad(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.9, 0.14), pm)); b.position.y = 0.45; g.add(b); const r = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), rm); r.position.set(0, 0.75, 0.072); g.add(r);
      const hm = canvasTex(64, 128, (q) => { q.fillStyle = "#f4f2ec"; q.fillRect(0, 0, 64, 128); q.fillStyle = "#1a2a1a"; q.font = "bold 30px Arial"; q.textAlign = "center"; q.fillText(String(Math.floor(100 - s / 1000)), 32, 50); q.font = "bold 26px Arial"; q.fillText(String(Math.round((1000 - (s % 1000)) % 1000 / 100)), 32, 92); });
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.4), new THREE.MeshStandardMaterial({ map: hm, roughness: 0.7 })); pl.position.set(0, 0.38, 0.072); g.add(pl); this.place(g, s, -(EDGE + 2.1), 0); g.rotation.set(0, g.rotation.y, 0); }
  }
  /** a green board on two posts at (s, d), facing oncoming (Jakarta-bound) drivers */
  board(s: number, d: number, w: number, h: number, y: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, col = "#0e6a3a") {
    const g = new THREE.Group(), tex = canvasTex(Math.round(w * 160), Math.round(h * 160), (q) => { const W = q.canvas.width, H = q.canvas.height; q.fillStyle = col; q.fillRect(0, 0, W, H); q.strokeStyle = "#f4f4ee"; q.lineWidth = H * 0.05; q.beginPath(); q.roundRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1, H * 0.06); q.stroke(); q.fillStyle = "#f8f8f2"; draw(q, W, H); });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: this.o.look === "night" || this.o.look === "fog" || this.o.look === "dusk" ? 0.35 : 0.06 })); face.position.y = y + h / 2; face.position.z = 0.03; g.add(face);
    // the same face on the back, so the sign reads from both directions (cameras look both ways along the road)
    const face2 = new THREE.Mesh(face.geometry, face.material); face2.position.set(0, y + h / 2, -0.13); face2.rotation.y = Math.PI; g.add(face2);
    const back = shad(new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, h + 0.04, 0.05), std("#8a8e92", { metalness: 0.5, roughness: 0.5 }))); back.position.y = y + h / 2; g.add(back);
    for (const sx of w > 2.4 ? [-w * 0.32, w * 0.32] : [-w * 0.3, w * 0.3]) { const p = shad(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, y + h, 10), std("#9a9ea2", { metalness: 0.6, roughness: 0.4 }))); p.position.set(sx, (y + h) / 2, -0.06); g.add(p); }
    this.place(g, s, d, 0); g.rotation.set(0, g.rotation.y, 0); this.root.add(g); return g; }
  private signs() { const o = this.o; const T = (q: CanvasRenderingContext2D, s: string, x: number, y: number, px: number) => { q.font = `bold ${px | 0}px Arial`; q.textAlign = "center"; const W = q.canvas.width * 0.86, m = q.measureText(s).width; // text never wider than the board (v1: "KM 100" was cut to "KM 10")
      if (m > W) { const f = px * W / m; q.font = `bold ${f | 0}px Arial`; y -= (px - f) * 0.36; } q.fillText(s, x, y); };
    for (const [km, s] of [...(o.km ?? []).map((km) => [km, kmS(km) - 40] as [number, number]), ...(o.kmAt ?? [])]) { if (s < this.sA || s > this.sB) continue; this.board(s, -(EDGE + 2.6), 1.9, 1.15, 1.7, (q, W, H) => T(q, `KM ${km}`, W / 2, H * 0.72, H * 0.6)); }
    if (o.warn) { const s = kmS(100.25); this.board(s, -(EDGE + 2.8), 3.6, 2.0, 1.8, (q, W, H) => { T(q, "TURUNAN PANJANG", W / 2, H * 0.36, H * 0.22); q.fillStyle = "#ffd24a"; T(q, "GUNAKAN GIGI RENDAH", W / 2, H * 0.72, H * 0.2); });
      // the yellow diamond: a truck on a slope
      const dm = canvasTex(256, 256, (q) => { q.fillStyle = "#1a1a1a"; q.beginPath(); q.moveTo(128, 4); q.lineTo(252, 128); q.lineTo(128, 252); q.lineTo(4, 128); q.closePath(); q.fill(); q.fillStyle = "#f6c40e"; q.beginPath(); q.moveTo(128, 16); q.lineTo(240, 128); q.lineTo(128, 240); q.lineTo(16, 128); q.closePath(); q.fill();
        q.fillStyle = "#1a1a1a"; q.beginPath(); q.moveTo(50, 150); q.lineTo(206, 182); q.lineTo(206, 194); q.lineTo(50, 162); q.fill(); q.save(); q.translate(110, 150); q.rotate(0.2); q.fillRect(-36, -40, 58, 34); q.fillRect(24, -32, 22, 26); q.beginPath(); q.arc(-22, -2, 9, 0, 7); q.arc(30, -2, 9, 0, 7); q.fill(); q.restore(); q.font = "bold 34px Arial"; q.textAlign = "center"; q.fillText("8%", 128, 96); });
      const g = new THREE.Group(); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshStandardMaterial({ map: dm, transparent: true, alphaTest: 0.5, roughness: 0.5 })); f.position.y = 2.6; g.add(f); const p = shad(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), std("#9a9ea2", { metalness: 0.6 }))); p.position.set(0, 1.3, -0.04); g.add(p);
      this.place(g, kmS(100.42), -(EDGE + 2.4), 0); g.rotation.set(0, g.rotation.y, 0); this.root.add(g); }
    if (o.gantry !== undefined) { const g = new THREE.Group(), steel = std("#a0a4a8", { metalness: 0.6, roughness: 0.4 }), dc = -(EDGE + 1.5 + MED - 0.8) / 2, half = (EDGE + 1.5 - (MED - 0.8)) / 2;
      for (const sx of [-half, half]) { const p = shad(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 8, 12), steel)); p.position.set(sx, 4, 0); g.add(p); }
      const beam = shad(new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 0.6, 0.5, 0.5), steel)); beam.position.set(0, 7.7, 0); g.add(beam);
      const tex = canvasTex(1600, 500, (q) => { q.fillStyle = "#0e6a3a"; q.fillRect(0, 0, 1600, 500); q.strokeStyle = "#f4f4ee"; q.lineWidth = 16; q.strokeRect(14, 14, 1572, 472); q.fillStyle = "#f8f8f2"; q.font = "bold 170px Arial"; q.textAlign = "left"; q.fillText("JAKARTA", 90, 250); q.font = "bold 110px Arial"; q.fillText("Purwakarta", 90, 420);
        q.beginPath(); q.moveTo(1330, 110); q.lineTo(1330, 230); q.lineTo(1440, 230); q.lineTo(1440, 110); q.lineTo(1500, 110); q.lineTo(1385, 20); q.lineTo(1270, 110); q.closePath(); q.fill(); q.fillRect(1355, 200, 60, 140); q.font = "bold 90px Arial"; q.textAlign = "right"; q.fillText("97 km", 1530, 450); });
      const face = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 3.0), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.06 })); face.position.set(0, 6.2, 0.33); g.add(face);
      const bk = shad(new THREE.Mesh(new THREE.BoxGeometry(9.7, 3.1, 0.12), steel)); bk.position.set(0, 6.2, 0.24); g.add(bk);
      this.place(g, o.gantry, dc, 0); g.rotation.set(0, g.rotation.y, 0); this.root.add(g); }
  }
  /** local point on escape lane i (u metres in, v right of centre, h above the surface) */
  esc(i: number, u: number, v = 0, h = 0) { return escAbs(ESC[i], u, v, h).sub(this.base); }
  private escapes() { const gravel = new THREE.MeshStandardMaterial({ ...pbr("sandy_gravel_02", 1, 1), color: "#dccfb4", roughness: 1 }), pave = new THREE.MeshStandardMaterial({ ...pbr("asphalt_02", 1, 1), color: "#9a9ca4", roughness: 0.85 });
    ESC.forEach((E, i) => { if (E.s < this.sA - 60 || E.s > this.sB + 60) return; const F = escFrame(E), lane = (u: number, v: number, h = 0) => this.esc(i, u, v, h);
      const grid = (u0: number, u1: number, mat: THREE.Material, bump: number) => { const pos: number[] = [], uv: number[] = [], idx: number[] = []; const nu = Math.ceil((u1 - u0) / 2), nv = 14;
        for (let a = 0; a <= nu; a++) { const u = u0 + ((u1 - u0) * a) / nu, vr = E.w / 2 + goreW(E, u); for (let b = 0; b <= nv; b++) { const v = -E.w / 2 + (vr + E.w / 2) * (b / nv), inBed = v <= E.w / 2 + 0.01 ? 1 : 0;
          const hb = bump * inBed * (0.1 * Math.sin(u * 0.9 + b) * Math.sin(b * 1.7 + u * 0.3) + 0.07 * hash(a * 13 + b * 7)); const p = lane(u, v, hb); pos.push(p.x, p.y, p.z); uv.push(v / 3, u / 3); } }
        for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const p0 = a * (nv + 1) + b; idx.push(p0, p0 + 1, p0 + nv + 1, p0 + 1, p0 + nv + 2, p0 + nv + 1); }
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.root.add(m); };
      grid(0, 36, pave, 0); grid(36, E.len, gravel, 1);
      // guardrails along both sides of the bed, a sand berm and a chevron board at the end
      const steel = new THREE.MeshStandardMaterial({ color: "#c8ccd0", roughness: 0.35, metalness: 0.7, side: THREE.DoubleSide }), postM = std("#8a8e92", { metalness: 0.5, roughness: 0.5 });
      for (const sv of [-1, 1]) { const u0 = sv < 0 ? 12 : GORE_U + 34; for (let u = u0; u < E.len; u += 4) { const po = shad(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.14), postM)); po.position.copy(lane(u, sv * (E.w / 2 + 0.6), 0.42)); this.root.add(po); }
        for (let u = u0; u < E.len - 4; u += 8) { const a = lane(u, sv * (E.w / 2 + 0.55), 0.64), b = lane(Math.min(E.len, u + 8), sv * (E.w / 2 + 0.55), 0.64); const bm = shad(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, a.distanceTo(b) + 0.05), steel)); bm.position.copy(a).lerp(b, 0.5); bm.lookAt(b); this.root.add(bm); } }
      const yawL = Math.atan2(-F.dir.x, -F.dir.z);
      const berm = shad(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ ...pbr("sandy_gravel_02", 3, 3), color: "#ecdcb4", roughness: 1 }))); berm.scale.set(E.w * 0.62, 2.0, 7); berm.position.copy(lane(E.len - 5, 0, -0.3)); berm.rotation.y = yawL; this.root.add(berm);
      const chev = canvasTex(512, 128, (q) => { q.fillStyle = "#f6c40e"; q.fillRect(0, 0, 512, 128); q.fillStyle = "#111"; for (let k = 0; k < 6; k++) { q.beginPath(); q.moveTo(k * 90 + 20, 10); q.lineTo(k * 90 + 70, 64); q.lineTo(k * 90 + 20, 118); q.lineTo(k * 90 + 50, 118); q.lineTo(k * 90 + 100, 64); q.lineTo(k * 90 + 50, 10); q.closePath(); q.fill(); } });
      const cg = new THREE.Group(); const cf = new THREE.Mesh(new THREE.PlaneGeometry(E.w * 0.8, 1.1), new THREE.MeshStandardMaterial({ map: chev, roughness: 0.5, emissive: "#ffffff", emissiveMap: chev, emissiveIntensity: 0.15 })); cf.position.y = 2.6; cg.add(cf);
      for (const sx of [-1, 1]) { const p = shad(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.1, 8), std("#9a9ea2"))); p.position.set(sx * E.w * 0.35, 1.55, -0.05); cg.add(p); }
      cg.position.copy(lane(E.len + 3, 0, 0)); cg.rotation.y = yawL; this.root.add(cg);
      // the signs before it (500 m, 300 m, 100 m) and a lane sign at the mouth
      const pict = (q: CanvasRenderingContext2D, W: number, H: number, dist: string) => { q.font = `bold ${(H * 0.2) | 0}px Arial`; const fit = Math.min(H * 0.2, (H * 0.2 * W * 0.56) / q.measureText("PENYELAMAT").width); q.font = `bold ${fit | 0}px Arial`; q.textAlign = "center"; q.fillText("JALUR", W * 0.63, H * 0.3); q.fillText("PENYELAMAT", W * 0.63, H * 0.53); q.font = `bold ${(H * 0.22) | 0}px Arial`; q.fillStyle = "#ffd24a"; q.fillText(dist, W * 0.63, H * 0.84);
        q.fillStyle = "#f8f8f2"; q.save(); q.translate(W * 0.17, H * 0.55); q.beginPath(); q.moveTo(-W * 0.11, H * 0.25); q.lineTo(W * 0.11, -H * 0.12); q.lineTo(W * 0.11, H * 0.25); q.closePath(); q.fill(); q.fillStyle = "#0e6a3a"; q.translate(0, H * 0.06); q.rotate(-0.6); q.fillRect(-W * 0.06, -H * 0.13, W * 0.11, H * 0.1); q.restore(); };
      for (const [ds, dist] of [[-500, "500 m"], [-300, "300 m"], [-110, "100 m"]] as [number, string][]) { const s = E.s + ds; if (s > this.sA && s < this.sB) this.board(s, -(EDGE + 2.8), 3.0, 1.9, 1.8, (q, W, H) => pict(q, W, H, dist)); }
      this.board(E.s - 8, -(EDGE + 2.6), 2.6, 1.5, 1.9, (q, W, H) => { pict(q, W, H, ""); q.beginPath(); q.moveTo(W * 0.5, H * 0.92); q.lineTo(W * 0.62, H * 0.66); q.lineTo(W * 0.74, H * 0.92); q.fill(); });
    });
  }
  /** banana trees, palms, tall sengon-like trees, bushes, ferns and grass tufts on the slopes (instanced) */
  private plants() { const pick: Record<string, THREE.Matrix4[]> = { banana: [], coco: [], poplar: [], bushes: [], bush: [], fern: [], grassg: [], rocks: [], house: [], coco2: [] }; const M = () => new THREE.Matrix4();
    for (let s = this.sA - 150; s < this.sB + 350; s += 5) for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const r = hash(s * 0.37 + sd * 11 + k * 3.3), r2 = hash(s * 0.71 + sd * 5 + k * 9.1), r3 = hash(s * 1.13 + k * 2.2 + sd);
      const e = 3 + Math.pow(r, 1.6) * 300, d = sd * (VERGE + e), f = roadAbs(s + r2 * 5, 0), w = f.p.clone().addScaledVector(f.R, d); let h = terrH(s, d, w.x, w.z);
      if (sd < 0 && ESC.some((E) => this.escLocal(E, w, s))) continue; if (e < 6 && r3 < 0.6) continue;
      const kind = e < 10 ? (r3 < 0.5 ? "grassg" : r3 < 0.8 ? "fern" : "bush") : e < 70 ? (r3 < 0.32 ? "banana" : r3 < 0.5 ? "bushes" : r3 < 0.64 ? "poplar" : r3 < 0.72 ? "coco" : r3 < 0.9 ? "bush" : "rocks") : (r3 < 0.35 ? "poplar" : r3 < 0.55 ? "banana" : r3 < 0.7 ? "coco2" : r3 < 0.92 ? "bushes" : sd > 0 && e > 90 && e < 260 ? "house" : "bush");
      if (kind === "house" && hash(s * 0.05) < 0.4) continue; const sc = (kind === "house" ? 1 : 0.75 + 0.5 * r2); const p = w.add(V(0, h - 0.1, 0)).sub(this.base);
      pick[kind].push(M().compose(p, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r * 40), V(sc, sc, sc))); }
    for (const [n, list] of Object.entries(pick)) { if (!list.length) continue; const P = parts(n); const S = new THREE.Matrix4().makeScale(P.scale, P.scale, P.scale);
      for (const [geo, mat, rel] of P.list) { const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((m, i) => im.setMatrixAt(i, m.clone().multiply(S).multiply(rel))); im.castShadow = n !== "grassg" && n !== "fern"; im.receiveShadow = true; im.frustumCulled = false; this.root.add(im); } } }
  /** far hills in layers, softened by the haze */
  private backdrop() { const L = this.L;
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + hash(i) * 0.2, r = 1400 + 800 * hash(i * 3.3), h = 180 + 420 * hash(i * 5.1); const m = new THREE.Mesh(new THREE.ConeGeometry(r * 0.5, h, 20, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(L.mount).multiplyScalar(0.75 + 0.35 * hash(i * 7)), fog: true }));
      m.position.set(Math.cos(a) * r * 1.9, h / 2 - 160, Math.sin(a) * r * 1.9); m.layers.set(NOINK); this.root.add(m); } }
}

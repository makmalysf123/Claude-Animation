// The tarkam field of "Petir di Lapangan", built in code around downloaded models (houses, banana and coconut trees,
// shrubs, chairs, crates, a vendor cart, chickens; credits in each public/ folder). Layout (metres, y up):
//   pitch: x -30..30, z -18..18 (long axis along x); the beringin north of it at BER; the sawah beyond (z < -48);
//   the kampung road along z = ROAD_Z with the houses south of it; the angkot parks in the open at ANG (far from the
//   tree and from the power poles along the road). Weather (rain, flashes, bolts) is a pure function of t.
import * as THREE from "three";
import { canvasTex, LiveTex } from "../ketindihan2/sets";
import { hash } from "../../lib/acting";
import { NOINK } from "../bridge/ink";
import { SpritePool, TEX } from "../kopi/fx";
import { Overlay } from "../cipularang/kit";
import { mdl, pbr } from "./models";
import { Beringin } from "./beringin";
import { Angkot, shad, std, box, cyl } from "./angkot";
import { Scenery, SceneryLook } from "./scenery";

export type V3 = [number, number, number];
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const BER: V3 = [-8, 0, -32], ANG: V3 = [15, 0, 30], ROAD_Z = 52, GATE_X = 40;
/** the angkot's yaw when parked: front to +x, so its LEFT side (the sliding door) faces the pitch (-z) */
export const ANG_YAW = -Math.PI / 2;

// ---------------- looks ----------------
export type LookName = "day" | "gather" | "storm" | "after" | "next" | "hot" | "dusk";
type FLook = { sky: [number, string][]; sun: string; sunI: number; hemi: [string, string, number]; elev: number; az: number; storm: number; clouds: string; dark: number; wet: number; disc?: string };
export const LOOKS: Record<LookName, FLook> = {
  day: { sky: [[0, "#2f6fd0"], [0.34, "#64a2ea"], [0.47, "#b4d6f4"], [0.5, "#e2eef4"], [0.52, "#9aa88a"], [1, "#4a5a3a"]], sun: "#fff1dc", sunI: 2.7, hemi: ["#a8c8f0", "#5a6a3a", 1.0], elev: 0.95, az: 2.4, storm: 0.55, clouds: "#ffffff", dark: 0, wet: 0 },
  hot: { sky: [[0, "#1f62d0"], [0.32, "#4a92ea"], [0.46, "#a4d0f6"], [0.5, "#eef4f4"], [0.52, "#9aa88a"], [1, "#4a5a3a"]], sun: "#fff0d0", sunI: 3.1, hemi: ["#a0c4f0", "#6a6a3a", 1.05], elev: 1.15, az: 2.6, storm: 0.35, clouds: "#ffffff", dark: 0, wet: 0 },
  gather: { sky: [[0, "#3a4a6a"], [0.3, "#5a6a88"], [0.45, "#8a98a8"], [0.5, "#b4bcc0"], [0.52, "#7a8a6a"], [1, "#3a4a30"]], sun: "#f4e8d4", sunI: 1.7, hemi: ["#8a9ab8", "#4a5236", 0.9], elev: 0.8, az: 2.4, storm: 1, clouds: "#c8ccd4", dark: 0.35, wet: 0 },
  storm: { sky: [[0, "#5a6676"], [0.3, "#7a8696"], [0.45, "#9aa4ae"], [0.5, "#aab2b6"], [0.53, "#5a6650"], [1, "#2a3022"]], sun: "#dce4ee", sunI: 1.5, hemi: ["#a4b0c4", "#4a5440", 1.25], elev: 0.85, az: 2.0, storm: 1, clouds: "#8a929e", dark: 0.6, wet: 1 },
  after: { sky: [[0, "#4a5e7a"], [0.3, "#6a7e98"], [0.45, "#a4b0bc"], [0.5, "#c8ccc8"], [0.52, "#7a8a6a"], [1, "#3a4a30"]], sun: "#f4ead8", sunI: 1.3, hemi: ["#9aaac0", "#4a5236", 0.9], elev: 0.7, az: 2.0, storm: 0.4, clouds: "#dcdee2", dark: 0.25, wet: 0.8 },
  next: { sky: [[0, "#3a7ad8"], [0.32, "#78b0ec"], [0.46, "#c4e0f4"], [0.49, "#fff0d0"], [0.52, "#a0a890"], [1, "#4a5a40"]], sun: "#ffe8c0", sunI: 2.8, hemi: ["#b0d0f4", "#5a6a3a", 0.95], elev: 0.5, az: 2.2, storm: 0.6, clouds: "#fff4e8", dark: 0.05, wet: 0 },
  dusk: { sky: [[0, "#2a2a5a"], [0.3, "#5a4a8a"], [0.44, "#c8708a"], [0.49, "#f8b080"], [0.52, "#6a5a5a"], [1, "#2a2420"]], sun: "#ffb880", sunI: 1.9, hemi: ["#8a78b0", "#4a3a3a", 0.8], elev: 0.2, az: 2.0, storm: 0.7, clouds: "#e8a8a0", dark: 0.2, wet: 0, disc: "#ffd8b0" },
};
/** the sky dome: gradient, a mountain band, and a dark storm bank painted on the north side (u ~ 0.75) */
const skyTex = (L: FLook) => canvasTex(2048, 1024, (g) => { const W = 2048, H = 1024; const gr = g.createLinearGradient(0, 0, 0, H); for (const [u, c] of L.sky) gr.addColorStop(u, c); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // far mountains (Gunung) on the horizon
  g.fillStyle = L.dark > 0.5 ? "#2a3238" : "#7d94b0"; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(0, 512); for (let x = 0; x <= W; x += 16) g.lineTo(x, 512 - 18 - 22 * Math.abs(Math.sin(x / 310 + 1)) - 40 * Math.max(0, Math.sin(x / 520 + 2)) ** 3); g.lineTo(W, 520); g.lineTo(0, 520); g.fill(); g.globalAlpha = 1;
  // the storm bank (cumulonimbus) toward the north: billows, darker base
  const k = L.storm; if (k > 0) { const cx = 0.75 * W; for (let i = 0; i < 70; i++) { const x = cx + (hash(i * 1.3) - 0.5) * W * (0.25 + 0.35 * L.dark), y = 500 - (60 + 300 * hash(i * 2.9)) * k, r = 40 + 90 * hash(i * 4.4);
      const gg = g.createRadialGradient(x, y - r * 0.3, 0, x, y, r); const top = L.dark > 0.5 ? "#5a6470" : "#e8eaee", base = L.dark > 0.5 ? "#1a2028" : "#5a6478"; gg.addColorStop(0, top); gg.addColorStop(0.7, base); gg.addColorStop(1, "rgba(0,0,0,0)"); g.globalAlpha = 0.55 * k; g.fillStyle = gg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.globalAlpha = 0.7 * k; g.fillStyle = L.dark > 0.5 ? "#141a20" : "#3a4458"; g.fillRect(cx - W * 0.2, 470, W * 0.4, 42); g.globalAlpha = 1; }
  if (L.dark > 0.6) { for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(20,26,34,${0.3 + 0.3 * hash(i)})`; g.beginPath(); g.ellipse(hash(i * 3.1) * W, 120 + 360 * hash(i * 5.7), 160 + 200 * hash(i), 30 + 40 * hash(i * 2), 0, 0, 7); g.fill(); } }
  if (L.dark < 0.7) for (let c = 0; c < 26; c++) { const cx0 = hash(c * 7.3) * W, cy0 = 250 + 200 * hash(c * 3.9), sc = 0.6 + 0.9 * hash(c * 5.1);
    for (let i = 0; i < 9; i++) { const x = cx0 + (hash(c * 40 + i * 1.7) - 0.5) * 220 * sc, y = cy0 - 40 * sc * hash(c * 40 + i * 2.9), r = (34 + 40 * hash(c * 40 + i * 4.3)) * sc;
      const gg = g.createRadialGradient(x, y - r * 0.35, r * 0.1, x, y, r); gg.addColorStop(0, L.dark > 0.3 ? "rgba(236,238,242,0.75)" : "rgba(255,255,255,0.92)"); gg.addColorStop(0.75, L.dark > 0.3 ? "rgba(170,178,190,0.55)" : "rgba(214,224,238,0.7)"); gg.addColorStop(1, "rgba(200,210,225,0)");
      g.fillStyle = gg; g.beginPath(); g.ellipse(x, y, r * 1.25, r, 0, 0, 7); g.fill(); } }
  for (let i = 0; i < 40; i++) { const x = hash(i * 3.1) * W, y = 380 + hash(i * 5.3) * 110, w = 50 + hash(i * 7.7) * 170; g.fillStyle = L.clouds + "2a"; g.beginPath(); g.ellipse(x, y, w, 5 + 6 * hash(i * 4.1), 0, 0, 7); g.fill(); } });

// ---------------- textures ----------------
const bambooT = canvasTex(64, 512, (g) => { const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, "#8a7a3a"); gr.addColorStop(0.5, "#d8c878"); gr.addColorStop(1, "#7a6a30"); g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  for (let y = 40; y < 512; y += 96) { g.fillStyle = "#5a4a20"; g.fillRect(0, y, 64, 6); g.fillStyle = "rgba(255,240,180,0.5)"; g.fillRect(0, y + 6, 64, 3); } });
bambooT.wrapS = bambooT.wrapT = THREE.RepeatWrapping;
const netT = canvasTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.strokeStyle = "rgba(245,245,240,0.85)"; g.lineWidth = 3; for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } });
netT.wrapS = netT.wrapT = THREE.RepeatWrapping;
const pitchT = canvasTex(1024, 640, (g) => { g.clearRect(0, 0, 1024, 640); // worn patches and mud in the goal mouths and the centre
  for (let i = 0; i < 90; i++) { const x = hash(i * 2.1) * 1024, y = hash(i * 3.7) * 640, r = 20 + 60 * hash(i * 5.3); const gg = g.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, "rgba(140,110,70,0.45)"); gg.addColorStop(1, "rgba(140,110,70,0)"); g.fillStyle = gg; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (const [x, y, r] of [[60, 320, 110], [964, 320, 110], [512, 320, 90]] as [number, number, number][]) { const gg = g.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, "rgba(110,84,52,0.8)"); gg.addColorStop(1, "rgba(110,84,52,0)"); g.fillStyle = gg; g.fillRect(x - r, y - r, 2 * r, 2 * r); } });
const sawahT = canvasTex(512, 512, (g) => { g.fillStyle = "#5e9440"; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 512; y += 16) { g.fillStyle = "rgba(40,80,20,0.10)"; g.fillRect(0, y, 512, 6); }
  for (let i = 0; i < 40; i++) { const x = hash(i * 1.3) * 512, y = hash(i * 2.9) * 512, r = 40 + 80 * hash(i * 4.1); const gg = g.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, hash(i * 7) > 0.5 ? "rgba(120,160,60,0.25)" : "rgba(60,110,40,0.22)"); gg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gg; g.fillRect(x - r, y - r, 2 * r, 2 * r); } });
sawahT.wrapS = sawahT.wrapT = THREE.RepeatWrapping;
const puddleT = canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.fillStyle = "#ffffff"; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, r = 46 + 12 * Math.sin(a * 3 + 1) + 8 * Math.sin(a * 5); g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r * 0.8); } g.fill(); });
/** the tournament banner; `year` = HUT RI number */
const bannerT = (year: number, final: boolean) => canvasTex(1536, 320, (g) => { g.fillStyle = "#f4f0e4"; g.fillRect(0, 0, 1536, 320); g.fillStyle = "#c81e28"; g.fillRect(0, 0, 1536, 70); g.fillRect(0, 250, 1536, 70);
  g.fillStyle = "#fff"; g.font = "900 50px 'Arial Black', Arial"; g.textAlign = "center"; g.fillText(final ? "PARTAI FINAL" : "DIRGAHAYU REPUBLIK INDONESIA", 768, 52);
  g.fillStyle = "#14281a"; g.font = "900 96px 'Arial Black', Arial"; g.fillText("TURNAMEN TARKAM", 768, 170); g.fillStyle = "#c81e28"; g.font = "900 58px 'Arial Black', Arial"; g.fillText(`SUKAMAJU CUP  •  HUT RI KE-${year}`, 768, 236);
  g.fillStyle = "#fff"; g.font = "bold 34px Arial"; g.fillText("Panitia 17-an RT 03 / RW 05", 768, 298); });
const umbulT = (i: number) => canvasTex(96, 640, (g) => { const cols = [["#c81e28", "#f4f0e4"], ["#f2c230", "#2a62b8"], ["#2f9a5a", "#f4f0e4"], ["#e85a2a", "#5a2a8a"]][i % 4];
  for (let y = 0; y < 640; y += 80) { g.fillStyle = cols[(y / 80) % 2]; g.fillRect(0, y, 96, 80); } g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 0, 8, 640); g.fillStyle = cols[0]; g.beginPath(); g.moveTo(0, 600); g.lineTo(48, 640); g.lineTo(96, 600); g.lineTo(96, 640); g.lineTo(0, 640); g.fill(); });
const flagT = canvasTex(96, 64, (g) => { g.fillStyle = "#d81e2a"; g.fillRect(0, 0, 96, 32); g.fillStyle = "#f6f4ee"; g.fillRect(0, 32, 96, 32); });
const scoreT = (a: number, b: number) => canvasTex(320, 240, (g) => { g.fillStyle = "#1e2a22"; g.fillRect(0, 0, 320, 240); g.strokeStyle = "#8a6a3a"; g.lineWidth = 14; g.strokeRect(0, 0, 320, 240); g.fillStyle = "#f4f2ea"; g.font = "bold 34px Arial"; g.textAlign = "center";
  g.fillText("SUKAMAJU  -  CIBEUREUM", 160, 62); g.font = "900 110px Arial"; g.fillText(`${a}  -  ${b}`, 160, 186); });
const ballT = canvasTex(256, 128, (g) => { g.fillStyle = "#f6f4ee"; g.fillRect(0, 0, 256, 128); g.fillStyle = "#1a1a1e"; for (let i = 0; i < 10; i++) { const x = (i % 5) * 52 + (i > 4 ? 26 : 0) + 12, y = i > 4 ? 88 : 34; g.beginPath(); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13); } g.fill(); } });

// ---------------- effect pools ----------------
const STREAK_T = canvasTex(128, 128, (g) => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,0.95)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(63, 0, 2, 128); }); // a thin streak in a square sprite
const RIPPLE_T = canvasTex(64, 64, (g) => { g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 3; g.beginPath(); g.ellipse(32, 32, 26, 26, 0, 0, 7); g.stroke(); });
const RING_T = canvasTex(256, 256, (g) => { g.translate(128, 128); g.lineCap = "round"; g.strokeStyle = "#ffffff"; for (let k = 0; k < 3; k++) { g.lineWidth = 16 - k * 3; g.beginPath(); g.arc(0, 0, 104 - k * 2, -0.3 + k * 2.15, -0.3 + k * 2.15 + 1.75); g.stroke(); } });
const MUD_T = canvasTex(64, 64, (g) => { g.fillStyle = "#ffffff"; g.beginPath(); for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2, r = 18 + 10 * hash(i * 3); g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.fill(); });
const CHIP_T = canvasTex(32, 32, (g) => { g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(4, 12); g.lineTo(26, 4); g.lineTo(28, 20); g.lineTo(10, 28); g.closePath(); g.fill(); });
export type PFX = { rain: SpritePool; ripple: SpritePool; ring: SpritePool; spark: SpritePool; flash: SpritePool; smoke: SpritePool; mud: SpritePool; chip: SpritePool; heart: SpritePool; dust: SpritePool; leaf: SpritePool; ov: Overlay };
const HEART_T = canvasTex(64, 64, (g) => { g.fillStyle = "#ff3a5a"; g.beginPath(); g.moveTo(32, 54); g.bezierCurveTo(4, 34, 6, 10, 22, 10); g.bezierCurveTo(28, 10, 32, 16, 32, 20); g.bezierCurveTo(32, 16, 36, 10, 42, 10); g.bezierCurveTo(58, 10, 60, 34, 32, 54); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 3; g.stroke(); });
const LEAF_T = canvasTex(32, 32, (g) => { g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(16, 16, 12, 6, 0.6, 0, 7); g.fill(); });
export const addPfx = (R: THREE.Object3D): PFX => ({ rain: new SpritePool(R, STREAK_T, 700, false, "#c8d4e0"), ripple: new SpritePool(R, RIPPLE_T, 160, false, "#dce6ee"), ring: new SpritePool(R, RING_T, 40, false, "#ffffff"),
  spark: new SpritePool(R, TEX.star, 140, true, "#ffd8a0"), flash: new SpritePool(R, TEX.flash, 20, true, "#e8f0ff"), smoke: new SpritePool(R, TEX.puff, 160, false, "#8a8a8a"), mud: new SpritePool(R, MUD_T, 160, false, "#5a4430"),
  chip: new SpritePool(R, CHIP_T, 120, false, "#c8b090"), heart: new SpritePool(R, HEART_T, 40, false, "#ffffff"), dust: new SpritePool(R, TEX.dust, 120, false, "#c8b090"), leaf: new SpritePool(R, LEAF_T, 160, false, "#3a5a2a"), ov: new Overlay(R) });
const POOLS = (F: PFX) => [F.rain, F.ripple, F.ring, F.spark, F.flash, F.smoke, F.mud, F.chip, F.heart, F.dust, F.leaf];
export const pfxBegin = (F: PFX) => { POOLS(F).forEach((p) => p.begin()); F.ov.m.visible = false; };
export const pfxEnd = (F: PFX) => POOLS(F).forEach((p) => p.end());

// ---------------- lightning ----------------
/** a jagged bolt from a (sky) to b (target) with side branches; seeded, built once; drawn as bright tubes (bloom) */
export const makeBolt = (a: THREE.Vector3, b: THREE.Vector3, seed: number, thick = 0.25, branches = 4) => { const g = new THREE.Group(), core = new THREE.MeshBasicMaterial({ color: new THREE.Color("#f4f8ff").multiplyScalar(3), toneMapped: false, transparent: true, fog: false }),
    halo = new THREE.MeshBasicMaterial({ color: new THREE.Color("#9ab8ff").multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: 0.35, depthWrite: false, fog: false });
  const seg = (p: THREE.Vector3, q: THREE.Vector3, n: number, sd: number, w: number) => { const pts: THREE.Vector3[] = [p.clone()], L = p.distanceTo(q); for (let i = 1; i < n; i++) { const u = i / n; pts.push(p.clone().lerp(q, u).add(V((hash(sd + i * 3.1) - 0.5) * L * 0.09, (hash(sd + i * 5.3) - 0.5) * L * 0.03, (hash(sd + i * 7.9) - 0.5) * L * 0.09))); } pts.push(q.clone());
    for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B = pts[i + 1], d = B.clone().sub(A), l = d.length(); for (const [m, r] of [[core, w], [halo, w * 4]] as [THREE.Material, number][]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 6, 1, true), m); c.position.copy(A).add(B).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); c.layers.set(NOINK); c.renderOrder = 9; g.add(c); } } return pts; };
  const main = seg(a, b, 22, seed, thick); for (let k = 0; k < branches; k++) { const i = 3 + Math.floor(hash(seed + k * 11) * (main.length - 8)), p = main[i], dir = b.clone().sub(a).normalize(), side = V(hash(seed + k) - 0.5, 0, hash(seed + k * 2) - 0.5).normalize();
    seg(p, p.clone().addScaledVector(dir, a.distanceTo(b) * (0.12 + 0.15 * hash(seed + k * 3))).addScaledVector(side, a.distanceTo(b) * 0.12), 8, seed + k * 100, thick * 0.45); }
  g.visible = false; return { g, core, halo }; };
export type Bolt = ReturnType<typeof makeBolt>;
export const showBolt = (B: Bolt, k: number) => { B.g.visible = k > 0.02; B.core.opacity = Math.min(1, k * 1.2); B.halo.opacity = 0.35 * k; };
/** a strike envelope: on at t0, flickers (re-strokes) and dies by t0 + len */
export const strikeK = (t: number, t0: number, len = 0.35) => { const a = t - t0; if (a < 0 || a > len) return 0; const f = Math.round(a * 30); return [1, 0.35, 1, 0.8, 0.2, 0.7, 0.4, 0.15, 0.3, 0.1, 0.05][Math.min(10, f)] ?? 0; };

// ---------------- the set ----------------
export type FieldOpts = { look: LookName; year?: number; final?: boolean; score?: [number, number]; scores?: [number, number][]; shadowAt?: V3; shadowSize?: number; puddles?: boolean; struck?: boolean; angkot?: boolean; trophy?: boolean; chairs?: boolean; tikar?: boolean; cars?: boolean };
export class Field {
  root = new THREE.Group(); sunDir = V(0, 1, 0); sun!: THREE.DirectionalLight; hemi!: THREE.HemisphereLight; flashL!: THREE.DirectionalLight; fill = new THREE.PointLight("#fff0dc", 0, 8, 2); L: FLook;
  tree: Beringin; A: Angkot; fx: PFX; ball: THREE.Mesh; umbul: THREE.Mesh[] = []; bolts: Bolt[] = []; cloudGlow: THREE.Sprite; pick?: THREE.Object3D; trophy?: THREE.Group; puddleM?: THREE.MeshStandardMaterial;
  ground!: THREE.MeshStandardMaterial; props: Record<string, THREE.Object3D> = {}; boards: THREE.Mesh[] = []; flags: THREE.Mesh[] = []; private shadowS: number;
  constructor(public o: FieldOpts) {
    this.L = LOOKS[o.look]; this.shadowS = o.shadowSize ?? 30;
    this.sky(); this.light(); this.groundB(); this.pitch(); this.sawah(); this.kampung(); this.decor();
    const SL: Record<LookName, SceneryLook> = { day: { dark: 0, haze: ["#a6bccf", "#7690ac"], hillCol: "#5a7a46" }, hot: { dark: 0, haze: ["#accadc", "#7a98b4"], hillCol: "#5a7a46" }, next: { dark: 0, haze: ["#b4c8d8", "#8aa0b8"], hillCol: "#5f8048" },
      gather: { dark: 0.3, haze: ["#98a2ac", "#76828e"], hillCol: "#4e6644" }, after: { dark: 0.2, haze: ["#a8b2bc", "#84909c"], hillCol: "#52704a" }, storm: { dark: 0.6, haze: ["#8a949e", "#6e7884"], hillCol: "#46583e" }, dusk: { dark: 0.2, haze: ["#a890a8", "#786888"], hillCol: "#4a5040" } };
    const sc = new Scenery({ road: ROAD_Z, look: SL[o.look], avoid: (x, z) => (Math.abs(x) < 64 && z > -62 && z < ROAD_Z + 26) || (Math.abs(z - ROAD_Z) < 9) || (Math.abs(x) < 104 && z > ROAD_Z - 4 && z < ROAD_Z + 30) || (Math.abs(Math.abs(x) - 95) < 12 && z > -40 && z < 60) }); this.root.add(sc.g);
    this.tree = new Beringin(); this.tree.g.position.set(...BER); this.tree.g.rotation.y = 0.3; this.root.add(this.tree.g); this.tree.struck(!!o.struck, 0, o.struck ? 1 : 0);
    this.A = new Angkot(); this.A.g.position.set(...ANG); this.A.g.rotation.y = ANG_YAW; this.root.add(this.A.g); this.A.g.visible = o.angkot !== false; this.A.setWin(0); this.A.setDoor(0);
    this.ball = shad(new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshStandardMaterial({ map: ballT, roughness: 0.5 }))); this.ball.position.set(0, 0.11, 0); this.root.add(this.ball);
    this.fx = addPfx(this.root); this.root.add(this.fill);
    this.cloudGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.flash, color: "#c8d8ff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); this.cloudGlow.scale.setScalar(900); this.cloudGlow.position.set(-40, 260, -1500); this.cloudGlow.layers.set(NOINK); this.root.add(this.cloudGlow);
    this.shadowAt(V(...(o.shadowAt ?? [0, 0, 0])));
  }
  // ---- builders ----
  private sky() { const L = this.L; const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 64, 32), new THREE.MeshBasicMaterial({ map: skyTex(L), side: THREE.BackSide, fog: false, depthWrite: false })); sky.layers.set(NOINK); sky.renderOrder = -5; this.root.add(sky);
    this.sunDir.set(Math.cos(L.elev) * Math.sin(L.az), Math.sin(L.elev), -Math.cos(L.elev) * Math.cos(L.az)).normalize();
    // 3D clouds: fair-weather puffs, and the storm tower to the north (darker as the look darkens)
    for (let i = 0; i < 40; i++) { const c = mdl(i % 2 ? "cloud_1" : "cloud_2", 50 + 70 * hash(i * 2.7)); const a = hash(i * 1.3) * Math.PI * 2, r = 650 + 1000 * hash(i * 4.4); c.position.set(Math.cos(a) * r, 150 + 220 * hash(i * 3.3), Math.sin(a) * r); c.rotation.y = hash(i) * 6;
      c.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; m.material = new THREE.MeshBasicMaterial({ color: L.clouds, transparent: true, opacity: 0.8 * (1 - 0.6 * L.dark), fog: false }); m.layers.set(NOINK); } }); this.root.add(c); }
    const tower = L.storm; if (tower > 0) for (let i = 0; i < 26; i++) { const c = mdl(i % 2 ? "cloud_2" : "cloud_1", (120 + 120 * hash(i * 5.1)) * (0.6 + 0.4 * tower)); c.position.set(-300 + 600 * (hash(i * 1.7) - 0.5) * (1 + L.dark), 120 + 420 * hash(i * 2.3) * tower, -1300 - 400 * hash(i * 3.9)); c.rotation.y = hash(i * 7) * 6;
      const sh = 0.3 + 0.7 * (c.position.y - 120) / 420, col = new THREE.Color(L.dark > 0.5 ? "#3a4450" : "#8a94a8").lerp(new THREE.Color(L.dark > 0.5 ? "#6a7480" : "#f0f2f6"), sh);
      c.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; m.material = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.92, fog: false }); m.layers.set(NOINK); } }); this.root.add(c); } }
  private light() { const L = this.L, R = this.root; this.hemi = new THREE.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2]); R.add(this.hemi);
    const sun = new THREE.DirectionalLight(L.sun, L.sunI); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); const S = this.shadowS;
    Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 20, far: 400 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3; R.add(sun, sun.target); this.sun = sun;
    this.flashL = new THREE.DirectionalLight("#dfe8ff", 0); this.flashL.position.set(-20, 120, -160); R.add(this.flashL); }
  private groundB() { const L = this.L; this.ground = new THREE.MeshStandardMaterial({ ...pbr("leafy_grass", 160, 160), color: L.wet > 0.5 ? "#5a7a42" : "#7a9a52", roughness: L.wet > 0.5 ? 0.55 : 1 });
    const gm = new THREE.Mesh(new THREE.PlaneGeometry(1200, 700), this.ground); gm.rotation.x = -Math.PI / 2; gm.position.z = -50 + 350; gm.receiveShadow = true; this.root.add(gm);
    this.ground.map!.repeat.set(160, 93); for (const k of ["normalMap", "roughnessMap", "aoMap"] as const) this.ground[k]?.repeat.set(160, 93);
    // worn pitch: a decal over the grass
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(66, 42), new THREE.MeshStandardMaterial({ map: pitchT, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, depthWrite: false })); pm.rotation.x = -Math.PI / 2; pm.position.y = 0.005; pm.receiveShadow = true; this.root.add(pm);
    // bare earth around the beringin roots and the parking spot
    const earth = new THREE.MeshStandardMaterial({ ...pbr("brown_mud_dry", 6, 6), color: L.wet > 0.5 ? "#6a5440" : "#a08a6a", roughness: L.wet > 0.5 ? 0.4 : 1, polygonOffset: true, polygonOffsetFactor: -2 });
    const soft = canvasTex(256, 256, (g) => { for (let i = 0; i < 26; i++) { const x = 128 + (hash(i * 1.3) - 0.5) * 120, y = 128 + (hash(i * 2.9) - 0.5) * 120, r = 50 + 40 * hash(i * 4.1); const gg = g.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, "rgba(255,255,255,0.9)"); gg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gg; g.fillRect(0, 0, 256, 256); } });
    const earthS = new THREE.MeshStandardMaterial({ ...pbr("brown_mud_dry", 4, 4), color: L.wet > 0.5 ? "#6a5440" : "#9a8466", roughness: L.wet > 0.5 ? 0.4 : 1, alphaMap: soft, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const [x, z, r] of [[BER[0], BER[2] + 2, 20], [ANG[0], ANG[2], 8]] as [number, number, number][]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(r, r), earthS); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.008, z); d.receiveShadow = true; this.root.add(d); }
    // the kampung road (asphalt, patched) with a dirt entrance into the field at GATE_X
    const asph = new THREE.MeshStandardMaterial({ ...pbr("asphalt_02", 60, 2), color: L.wet > 0.5 ? "#4a4c52" : "#7a7c84", roughness: L.wet > 0.5 ? 0.3 : 0.85 }); const rd = new THREE.Mesh(new THREE.PlaneGeometry(400, 6), asph); rd.rotation.x = -Math.PI / 2; rd.position.set(0, 0.012, ROAD_Z); rd.receiveShadow = true; this.root.add(rd);
    const dirt = new THREE.Mesh(new THREE.PlaneGeometry(6, 22), earth); dirt.rotation.x = -Math.PI / 2; dirt.position.set(GATE_X, 0.01, ROAD_Z - 13); dirt.receiveShadow = true; this.root.add(dirt);
    if (this.o.puddles || L.wet > 0.5) { this.puddleM = new THREE.MeshStandardMaterial({ color: "#8a9aa8", roughness: 0.04, metalness: 1, alphaMap: puddleT, transparent: true, polygonOffset: true, polygonOffsetFactor: -3, depthWrite: false });
      for (let i = 0; i < 26; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.puddleM); p.rotation.x = -Math.PI / 2; const s = 1.2 + 3 * hash(i * 2.2); p.scale.set(s, s * 0.7, 1); p.rotation.z = hash(i) * 6;
        const k = hash(i * 9.1); p.position.set(k < 0.3 ? BER[0] + (hash(i * 3) - 0.5) * 14 : k < 0.5 ? ANG[0] + (hash(i * 3) - 0.5) * 10 : (hash(i * 3) - 0.5) * 60, 0.015, k < 0.3 ? BER[2] + 2 + (hash(i * 5) - 0.5) * 12 : k < 0.5 ? ANG[2] + (hash(i * 5) - 0.5) * 8 : (hash(i * 5) - 0.5) * 34); this.root.add(p); } } }
  private pitch() { const line = new THREE.MeshStandardMaterial({ color: "#eeece2", roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -4 });
    const ln = (w: number, d: number, x: number, z: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), line); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, z); m.receiveShadow = true; this.root.add(m); };
    ln(60, 0.12, 0, -18); ln(60, 0.12, 0, 18); ln(0.12, 36, -30, 0); ln(0.12, 36, 30, 0); ln(0.12, 36, 0, 0);
    const c = new THREE.Mesh(new THREE.RingGeometry(4.9, 5.02, 64), line); c.rotation.x = -Math.PI / 2; c.position.y = 0.02; this.root.add(c);
    for (const s of [-1, 1]) { ln(0.12, 20, s * 22, 0); ln(8, 0.12, s * 26, -10); ln(8, 0.12, s * 26, 10); }
    // bamboo goals with nets
    const bam = new THREE.MeshStandardMaterial({ map: bambooT, roughness: 0.6 }); bam.map!.repeat.set(1, 2);
    for (const s of [-1, 1]) { const x = s * 30; for (const z of [-2.6, 2.6]) cyl(this.root, 0.07, 0.07, 2.2, bam, [x, 1.1, z]); cyl(this.root, 0.065, 0.065, 5.4, bam, [x, 2.2, 0], [Math.PI / 2, 0, 0]);
      const net = new THREE.MeshStandardMaterial({ map: netT, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1 }); net.map!.repeat.set(6, 3);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.3), net); back.position.set(x + s * 1.2, 1.0, 0); back.rotation.set(0, Math.PI / 2, s * 0.35); this.root.add(back);
      for (const z of [-2.6, 2.6]) { const sd = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.2), net); sd.position.set(x + s * 0.6, 1.05, z); this.root.add(sd); } } }
  private sawah() { const m = new THREE.MeshStandardMaterial({ map: sawahT, roughness: 0.5, metalness: 0.1, color: this.L.wet > 0.5 ? "#7a8a70" : "#ffffff" }); m.map!.repeat.set(60, 25); m.map!.anisotropy = 8;
    const s = new THREE.Mesh(new THREE.PlaneGeometry(2400, 1000), m); s.rotation.x = -Math.PI / 2; s.position.set(0, 0.0, -550); s.receiveShadow = true; this.root.add(s);
    const dike = std("#6a6a3a", { roughness: 1 }); for (let i = 0; i < 18; i++) box(this.root, 800, 0.3, 0.6, dike, [0, 0.1, -56 - i * 28]); for (let i = 0; i < 14; i++) box(this.root, 0.6, 0.3, 500, dike, [-420 + i * 60, 0.1, -300]);
    // a hedge of shrubs and banana trees separating the field from the sawah, low (well under the beringin)
    for (let i = 0; i < 24; i++) { const o = mdl(i % 3 ? "shrub" : "banana", i % 3 ? 1.2 + 0.6 * hash(i) : 0.9); o.position.set(-80 + i * 7 + 2 * hash(i * 3), 0, -50 - 2 * hash(i * 5)); o.rotation.y = hash(i) * 6; shad(o); this.root.add(o); }
    // two gubuk (farm huts) far out, and coconut palms far away on the dikes
    for (const [x, z] of [[-120, -180], [90, -260]] as [number, number][]) { const h = new THREE.Group(); box(h, 3, 0.2, 3, std("#8a6a3a"), [0, 1.1, 0]); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(h, 0.08, 0.08, 1.2, std("#6a4a2a"), [a * 1.3, 0.6, b * 1.3]); const r = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.6, 4), std("#9a8a5a")); r.position.y = 2.1; r.rotation.y = Math.PI / 4; h.add(r); h.position.set(x, 0, z); shad(h); this.root.add(h); }
    for (let i = 0; i < 10; i++) { const c = mdl(i % 2 ? "coco" : "coco2", 0.9 + 0.2 * hash(i)); c.position.set(-300 + 600 * hash(i * 1.1), 0, -180 - 300 * hash(i * 2.3)); c.rotation.y = hash(i) * 6; this.root.add(c); } }
  private kampung() { // houses south of the road (and a few to the east/west), banana trees, shrubs, coconut palms behind them
    for (let i = 0; i < 16; i++) { const h = mdl("house", 0.85 + 0.2 * hash(i * 3)); h.position.set(-140 + i * 19 + 4 * hash(i), 0, ROAD_Z + 13 + 5 * hash(i * 2)); h.rotation.y = Math.PI + (hash(i * 4) - 0.5) * 0.2; this.root.add(h);
      const f = new THREE.Group(); cyl(f, 0.03, 0.03, 4.2, new THREE.MeshStandardMaterial({ map: bambooT, roughness: 0.6 }), [0, 2.1, 0]); const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6, 8, 1), new THREE.MeshStandardMaterial({ map: flagT, side: THREE.DoubleSide, roughness: 0.8 })); fl.position.set(0.47, 3.85, 0); f.add(fl); this.flags.push(fl); f.position.set(-136 + i * 19, 0, ROAD_Z + 6); shad(f); this.root.add(f);
      if (i % 2) { const b = mdl("banana", 0.8 + 0.3 * hash(i)); b.position.set(-130 + i * 19, 0, ROAD_Z + 22); this.root.add(b); } const s = mdl("shrub", 1 + 0.5 * hash(i * 7)); s.position.set(-145 + i * 19, 0, ROAD_Z + 6.5); this.root.add(s); }
    for (let i = 0; i < 12; i++) { const c = mdl(i % 2 ? "coco" : "coco2", 0.9 + 0.2 * hash(i)); c.position.set(-150 + i * 27, 0, ROAD_Z + 32 + 10 * hash(i)); c.rotation.y = hash(i) * 6; this.root.add(c); }
    for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) { const h = mdl("house", 0.85); h.position.set(sx * (95 + 6 * hash(i)), 0, -30 + i * 18); h.rotation.y = sx * Math.PI / 2; this.root.add(h); const b = mdl("banana", 0.9); b.position.set(sx * 86, 0, -26 + i * 18); this.root.add(b); }
    // power poles along the north edge of the road with sagging wires (well away from the parking spot)
    const pole = std("#8a8a86", { roughness: 0.7 }); const xs: number[] = []; for (let x = -131; x <= 150; x += 38) xs.push(x); // (no pole in the gate: GATE_X = 40 sits between 21 and 59)
    xs.forEach((x) => { cyl(this.root, 0.12, 0.16, 9, pole, [x, 4.5, ROAD_Z - 4]); box(this.root, 1.4, 0.1, 0.1, std("#5a5a58"), [x, 8.6, ROAD_Z - 4]); });
    const wire = std("#1a1a1a", { roughness: 0.6 }); for (const dx of [-0.6, 0, 0.6]) for (let i = 0; i < xs.length - 1; i++) { const a = V(xs[i] + dx * 0, 8.66, ROAD_Z - 4 + dx), b = V(xs[i + 1], 8.66, ROAD_Z - 4 + dx), pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 10; k++) { const u = k / 10; pts.push(a.clone().lerp(b, u).add(V(0, -0.9 * 4 * u * (1 - u), 0))); } const tb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.015, 4), wire); this.root.add(tb); }
    // the gapura (17-an gate) at the field entrance: two bamboo-wrapped posts + a painted arch board
    const bam = new THREE.MeshStandardMaterial({ map: bambooT, roughness: 0.6 }); for (const s of [-1, 1]) { box(this.root, 0.5, 4.2, 0.5, std("#f4f0e4"), [GATE_X + s * 3.4, 2.1, ROAD_Z - 3.2]); box(this.root, 0.56, 0.6, 0.56, std("#c81e28"), [GATE_X + s * 3.4, 3.6, ROAD_Z - 3.2]); box(this.root, 0.56, 0.6, 0.56, std("#c81e28"), [GATE_X + s * 3.4, 1.2, ROAD_Z - 3.2]); }
    const gt = canvasTex(1024, 192, (g) => { g.fillStyle = "#c81e28"; g.fillRect(0, 0, 1024, 96); g.fillStyle = "#f6f4ee"; g.fillRect(0, 96, 1024, 96); g.font = "900 64px 'Arial Black', Arial"; g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText("DIRGAHAYU RI", 512, 74); g.fillStyle = "#c81e28"; g.fillText("LAPANGAN SUKAMAJU", 512, 168); });
    const gb = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.3, 0.2), [std("#f4f0e4"), std("#f4f0e4"), std("#f4f0e4"), std("#f4f0e4"), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.7 }), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.7 })]); gb.position.set(GATE_X, 4.7, ROAD_Z - 3.2); shad(gb); this.root.add(gb); void bam; }
  private decor() { const o = this.o, bam = new THREE.MeshStandardMaterial({ map: bambooT, roughness: 0.6 }); bam.map!.repeat.set(1, 3);
    // umbul-umbul along the road (curved bamboo, long cloth); 6.5 m: under the beringin, far from the parking spot
    for (let i = 0; i < 12; i++) { const x = -110 + i * 20, z = ROAD_Z - 6.5; cyl(this.root, 0.05, 0.07, 6.5, bam, [x, 3.25, z]); const cl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 4.2, 1, 12), new THREE.MeshStandardMaterial({ map: umbulT(i), side: THREE.DoubleSide, roughness: 0.8 })); cl.position.set(x + 0.33, 4.2, z); this.root.add(cl); this.umbul.push(cl); }
    // tournament banner on two bamboo poles at the south touchline
    for (const s of [-1, 1]) cyl(this.root, 0.06, 0.07, 3.6, bam, [-3 + s * 3.4, 1.8, 21.5]);
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.38), new THREE.MeshStandardMaterial({ map: bannerT(o.year ?? 81, !!o.final), roughness: 0.8 })); bn.position.set(-3, 2.8, 21.5); this.root.add(bn); this.props.banner = bn;
    { const bk = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.38), new THREE.MeshStandardMaterial({ map: bannerT(o.year ?? 81, !!o.final), roughness: 0.8 })); bk.rotation.y = Math.PI; bk.position.set(-3, 2.8, 21.49); this.root.add(bk); }
    // score board on an easel
    const sb = new THREE.Group(); (o.scores ?? [o.score ?? [1, 1]]).forEach((sc, i) => { const sm = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9), new THREE.MeshStandardMaterial({ map: scoreT(...sc), roughness: 0.9 })); sm.position.set(0, 1.45, 0.03); sm.visible = i === 0; sb.add(sm); this.boards.push(sm); }); box(sb, 1.3, 1.0, 0.04, std("#6a4a2a"), [0, 1.45, 0]);
    for (const s of [-1, 1]) cyl(sb, 0.03, 0.03, 2.0, std("#6a4a2a"), [s * 0.5, 1.0, -0.1], [-0.12, 0, 0]); sb.position.set(6, 0, 20.5); this.root.add(sb); this.props.score = sb;
    // spectators' chairs along the south touchline (west half), plastic crates, a vendor cart near the gate
    if (o.chairs !== false) for (let i = 0; i < 10; i++) { const c = mdl("chair"); c.position.set(-24 + i * 2.1 + 0.3 * hash(i), 0, 21.2 + 0.4 * hash(i * 3)); c.rotation.y = Math.PI + (hash(i * 2) - 0.5) * 0.4; this.root.add(c); }
    for (let i = 0; i < 4; i++) { const c = mdl("pcrate"); c.position.set(9 + i * 0.6, 0, 22 + 0.3 * hash(i)); c.rotation.y = hash(i) * 2; this.root.add(c); }
    const cart = mdl("cart"); cart.position.set(GATE_X - 7, 0, ROAD_Z - 9); cart.rotation.y = -Math.PI / 2; this.root.add(cart);
    // the tikar (mat) under the beringin with a kettle and cups, on the side facing the pitch
    if (o.tikar === true) { const tk = canvasTex(256, 256, (g) => { g.fillStyle = "#c8a860"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 256; i += 16) { g.fillStyle = (i / 16) % 2 ? "#a8323a" : "#2a6a4a"; g.fillRect(i, 0, 6, 256); g.fillRect(0, i, 256, 4); } });
      const t = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.6), new THREE.MeshStandardMaterial({ map: tk, roughness: 1, polygonOffset: true, polygonOffsetFactor: -5 })); t.rotation.x = -Math.PI / 2; t.position.set(BER[0] + 1.5, 0.025, BER[2] + 6.2); t.receiveShadow = true; this.root.add(t); this.props.tikar = t;
      const k = mdl("kettle"); k.position.set(BER[0] + 1.1, 0.03, BER[2] + 6.0); this.root.add(k); this.props.kettle = k; }
    if (o.trophy) { const tr = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: "#e8b830", metalness: 0.9, roughness: 0.22 }); box(tr, 1.6, 0.06, 0.8, std("#c81e28", { roughness: 0.9 }), [0, 0.78, 0]); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(tr, 0.03, 0.03, 0.76, std("#4a3a2a"), [a * 0.7, 0.38, b * 0.32]);
      cyl(tr, 0.12, 0.16, 0.12, std("#2a2a2e"), [0, 0.87, 0]); cyl(tr, 0.03, 0.05, 0.22, gold, [0, 1.04, 0]); const cup = new THREE.Mesh(new THREE.LatheGeometry([0, 0.3, 0.6, 0.8, 0.95, 1].map((u, i) => new THREE.Vector2(0.04 + 0.16 * Math.sin(u * 1.4) + (i === 5 ? 0.02 : 0), u * 0.34)), 32), gold); cup.position.y = 1.15; shad(cup); tr.add(cup);
      for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.014, 8, 20, Math.PI * 1.3), gold); h.position.set(s * 0.2, 1.36, 0); h.rotation.z = s > 0 ? -0.6 : Math.PI + 0.6; tr.add(h); }
      tr.position.set(2.5, 0, 20.2); this.root.add(tr); this.trophy = tr; }
    // kampung chickens near the houses
    for (let i = 0; i < 4; i++) { const c = mdl("chicken"); c.position.set(-20 + i * 9, 0, ROAD_Z + 5); c.rotation.y = hash(i) * 6; this.root.add(c); }
    if (o.cars) { this.pick = mdl("pickup"); this.pick.visible = false; this.root.add(this.pick); } }
  // ---- per-frame ----
  shadowAt(p: THREE.Vector3) { const S = this.sun, d = this.sunDir, size = (2 * this.shadowS) / S.shadow.mapSize.x; const up = Math.abs(d.y) > 0.95 ? V(1, 0, 0) : V(0, 1, 0), ax = up.clone().cross(d).normalize(), ay = d.clone().cross(ax).normalize();
    const a = Math.round(p.dot(ax) / size) * size, b = Math.round(p.dot(ay) / size) * size, c = p.dot(d); const at = ax.multiplyScalar(a).add(ay.multiplyScalar(b)).addScaledVector(d, c); S.target.position.copy(at); S.position.copy(at).addScaledVector(d, 200); S.target.updateMatrixWorld(); S.updateMatrixWorld(); }
  update(t: number) { this.umbul.forEach((u, i) => { const pa = u.geometry.attributes.position as THREE.BufferAttribute; for (let k = 0; k < pa.count; k++) { const y = pa.getY(k), d = (2.1 - y) / 4.2; pa.setZ(k, 0.12 * d * Math.sin(t * 2.2 + i + y * 1.3)); } pa.needsUpdate = true; });
    this.flags.forEach((f, i) => { const pa = f.geometry.attributes.position as THREE.BufferAttribute; for (let k = 0; k < pa.count; k++) { const x = pa.getX(k) + 0.45; pa.setZ(k, 0.08 * x * Math.sin(t * 5 + i + x * 5)); } pa.needsUpdate = true; }); }
  setScore(i: number) { this.boards.forEach((b, j) => (b.visible = j === i)); }
  /** lightning flash k (0..1): the world lights up blue-white (call every frame of the scene) */
  flash(k: number, cloud = 0) { this.flashL.intensity = 6 * k; this.hemi.intensity = this.L.hemi[2] * (1 + 1.6 * k); (this.cloudGlow.material as THREE.SpriteMaterial).opacity = Math.min(1, cloud); }
  /** rain around the camera: streaks falling (k = density 0..1), ripples on the ground near it */
  rain(cam: THREE.Camera, t: number, k: number, wind = 0.25) { if (k <= 0.01) return; const c = cam.position, n = Math.round(330 * k), // drizzle, not a downpour (v1 note)
      fw = V(0, 0, -1).applyQuaternion(cam.quaternion);
    const fl = V(fw.x, 0, fw.z).normalize(), sd = V(-fl.z, 0, fl.x);
    for (let i = 0; i < n; i++) { const d = 2.2 + 26 * hash(i * 1.37) ** 1.5, x = (hash(i * 2.71) - 0.5) * 1.5 * d, base = c.clone().addScaledVector(fl, d).addScaledVector(sd, x), H = 6 + 0.9 * d, sp = 16 + 6 * hash(i * 5.1), y = H - ((t * sp + hash(i * 3.3) * H) % H);
      this.fx.rain.add(V(base.x + wind * y, c.y - H * 0.5 + y, base.z), (0.35 + 0.06 * d) * (0.8 + 0.4 * hash(i * 7.7)), 0.35 + 0.3 * hash(i), 0); }
    for (let i = 0; i < Math.round(120 * k); i++) { const per = 0.5, ph = ((t + hash(i * 4.2) * per) % per) / per, cyc = Math.floor((t + hash(i * 4.2) * per) / per), a = hash(i * 1.9 + cyc * 7.7) * Math.PI * 2, r = 1 + 14 * hash(i * 6.1 + cyc * 3.3);
      const p = c.clone().addScaledVector(V(fw.x, 0, fw.z).normalize(), 5 + r).add(V(Math.cos(a) * r * 0.8, 0, Math.sin(a) * r * 0.8)); p.y = 0.04; this.fx.ripple.add(p, 0.1 + 0.3 * ph, 0.4 * (1 - ph), 0); } }
}

// Sets of "Baju Operasi Hijau" (reference study: docs/style-references/frame-by-frame-ly8IwD1fj-M.md):
//   Ruang   the 1914 operating room at St. Luke's: white glazed tiles, a hex-mosaic floor, two tall windows on the back
//           wall (the key light, finding 7), a dome lamp over a pedestal table, a glass cabinet, a sink, shelves.
//           mode "white" | "green" (Sherman's room: floor + lower 1.5 m spinach green, upper wall stays light cream) |
//           "paint" (being painted: the back wainscot and the floor turn green stroke by stroke, finding 27)
//   Lorong  the corridor outside: warm (finding 8), terrazzo floor, wooden wainscot, cream wall, hanging lamps, a big
//           end window; two operating-room doors side by side: the WHITE room (left, empty) and the GREEN room (right,
//           a queue); both rooms are built behind the doors so the portholes and open doors show the real rooms
//   Modern  an operating room today: white walls, a sage vinyl floor and one teal wall, multi-lens lamps, monitors
// No fake light cones (user rule): light comes from real lamps, windows, bloom and dust in the air.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { canvasTex, LiveTex } from "../ketindihan2/sets";
import { hash } from "../../lib/acting";
import { NOINK } from "../bridge/ink";
import { mdl, pbr, skyTex, toolMdl, ToolName } from "./models";
/** an instrument lying flat on a surface at height y, centred on (x, z), its long axis turned by yaw (0 = along +x, tip at -x) */
const lay = (g: THREE.Object3D, n: ToolName, x: number, y: number, z: number, yaw: number) => { const o = toolMdl(n), G = new THREE.Group(); G.add(o);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
  o.position.set(-o.userData.len / 2, o.userData.thick / 2, 0); G.position.set(x, y, z); G.rotation.y = yaw; g.add(G); return G; };
/** a steel tray with a row of instruments on it (centre x z, top at y, turned by yaw) */
const instrumentTray = (g: THREE.Object3D, x: number, y: number, z: number, yaw: number, set: ToolName[]) => { const T = new THREE.Group(); T.position.set(x, y, z); T.rotation.y = yaw; g.add(T);
  const tr = mdl("tray"); T.add(tr); set.forEach((n, i) => lay(T, n, 0, 0.012, -0.1 + (0.2 * i) / Math.max(1, set.length - 1), 0.08 * Math.sin(i * 2.3))); return T; };
import { shim } from "../wayan/life";
import { glow } from "../wayan/bali";

export type V3 = [number, number, number];
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
export const shad = <T extends THREE.Object3D>(o: T, cast = true) => { o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
export const at = <T extends THREE.Object3D>(g: THREE.Object3D, o: T, p: V3, ry = 0) => { o.position.set(...p); o.rotation.y = ry; g.add(o); return o; };
export const box = (g: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, p: V3, ry = 0) => at(g, shad(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)), p, ry);
export const rbox = (g: THREE.Object3D, w: number, h: number, d: number, r: number, m: THREE.Material, p: V3, ry = 0) => at(g, shad(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m)), p, ry);
export const cyl = (g: THREE.Object3D, r: number, h: number, m: THREE.Material, p: V3, seg = 24) => at(g, shad(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m)), p);
const plane = (g: THREE.Object3D, w: number, h: number, m: THREE.Material, p: V3, ry = 0) => at(g, new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), p, ry);
const rep = (t: THREE.Texture, u: number, v: number, srgb = true) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(u, v); c.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; c.needsUpdate = true; return c; };

// ---------------- colours ----------------
export const SPINACH = "#3f6e4a", SPINACH_FLOOR = "#36603f", CREAM = "#efe4c8", TILE_WHITE = "#f4f4f0";

// ---------------- hand-made tile textures (the downloaded tiles had brown stripes) ----------------
/** glazed square wall tiles: n x n tiles per texture, each a little different, a soft glaze highlight; bump = grout */
const TILE = canvasTex(512, 512, (g) => { const n = 8, s = 512 / n; g.fillStyle = "#b8b8b0"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 0.94 + 0.06 * hash(i * 7.1 + j * 3.3); g.fillStyle = `rgb(${Math.round(248 * v)},${Math.round(248 * v)},${Math.round(242 * v)})`; g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
    const gr = g.createLinearGradient(i * s, j * s, i * s + s, j * s + s); gr.addColorStop(0, "rgba(255,255,255,0.35)"); gr.addColorStop(0.5, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(0,0,0,0.05)"); g.fillStyle = gr; g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6); } });
const TILE_B = canvasTex(512, 512, (g) => { const n = 8, s = 512 / n; g.fillStyle = "#000"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = "#fff"; g.beginPath(); g.roundRect(i * s + 3, j * s + 3, s - 6, s - 6, 5); g.fill(); } });
/** hexagonal mosaic floor (white hexes, a darker border band every so often) */
const HEX = canvasTex(1024, 1024, (g) => { g.fillStyle = "#9a9890"; g.fillRect(0, 0, 1024, 1024); const r = 18, w = Math.sqrt(3) * r;
  for (let row = -1; row < 1024 / (1.5 * r) + 1; row++) for (let col = -1; col < 1024 / w + 1; col++) { const cx = col * w + (row % 2 ? w / 2 : 0), cy = row * 1.5 * r, v = 0.93 + 0.07 * hash(row * 13.1 + col * 7.7);
    g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; g.lineTo(cx + (r - 1.6) * Math.cos(a), cy + (r - 1.6) * Math.sin(a)); } g.closePath(); g.fillStyle = `rgb(${Math.round(244 * v)},${Math.round(243 * v)},${Math.round(236 * v)})`; g.fill(); } });
const HEX_B = canvasTex(1024, 1024, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, 1024, 1024); const r = 18, w = Math.sqrt(3) * r; g.fillStyle = "#fff";
  for (let row = -1; row < 1024 / (1.5 * r) + 1; row++) for (let col = -1; col < 1024 / w + 1; col++) { const cx = col * w + (row % 2 ? w / 2 : 0), cy = row * 1.5 * r; g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; g.lineTo(cx + (r - 2.2) * Math.cos(a), cy + (r - 2.2) * Math.sin(a)); } g.closePath(); g.fill(); } });
/** tiled wall material: `len` x `h` metres of 15 cm tiles */
const tileMat = (len: number, h: number, col = TILE_WHITE) => new THREE.MeshStandardMaterial({ color: col, map: rep(TILE, len / 1.2, h / 1.2), bumpMap: rep(TILE_B, len / 1.2, h / 1.2, false), bumpScale: 1.2, roughness: 0.18, envMapIntensity: 0.8 });
const hexMat = (w: number, d: number, col = "#ffffff") => new THREE.MeshStandardMaterial({ color: col, map: rep(HEX, w / 1.6, d / 1.6), bumpMap: rep(HEX_B, w / 1.6, d / 1.6, false), bumpScale: 0.8, roughness: 0.32 });

// ---------------- signs ----------------
const signT = (txt: string, sub: string, bg = "#2a2a26", fg = "#f2e6c4") => canvasTex(1024, 256, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 1024, 256); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(14, 14, 996, 228);
  g.fillStyle = fg; g.textAlign = "center"; g.font = "bold 92px Georgia"; g.fillText(txt, 512, 128); g.font = "italic 54px Georgia"; g.fillText(sub, 512, 205); });
const tagT = (txt: string, bg: string, fg: string) => canvasTex(512, 256, (g) => { g.fillStyle = bg; g.beginPath(); g.roundRect(8, 8, 496, 240, 26); g.fill(); g.strokeStyle = fg; g.lineWidth = 10; g.beginPath(); g.roundRect(24, 24, 464, 208, 18); g.stroke();
  g.fillStyle = fg; g.textAlign = "center"; g.font = "bold 118px Arial"; g.fillText(txt, 256, 170); });
const labelT = canvasTex(1024, 512, (g) => { // the paint can's label: "HIJAU BAYAM" with a spinach leaf
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#f4ecd4"); gr.addColorStop(1, "#e2d6b4"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = SPINACH; g.fillRect(0, 0, 1024, 96); g.fillRect(0, 430, 1024, 82); g.fillStyle = "#f4ecd4"; g.textAlign = "center"; g.font = "bold 50px Georgia"; g.fillText("CAT TEMBOK", 512, 66); g.fillText("1914", 130, 66); g.fillText("1914", 894, 66);
  g.fillStyle = "#1e3a24"; g.font = "bold 96px Georgia"; g.fillText("HIJAU", 512, 236); g.fillText("BAYAM", 512, 360);
  g.save(); g.translate(790, 290); g.rotate(-0.5); g.fillStyle = "#2f6a34"; g.beginPath(); g.ellipse(0, 0, 70, 130, 0, 0, 7); g.fill(); g.strokeStyle = "#a8d08a"; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 150); g.lineTo(0, -110); g.stroke();
  for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(0, k * 32); g.lineTo(54, k * 32 - 40); g.moveTo(0, k * 32); g.lineTo(-54, k * 32 - 40); g.lineWidth = 4; g.stroke(); } g.restore(); });
const leafT = canvasTex(256, 512, (g) => { g.clearRect(0, 0, 256, 512); const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, "#1e4a22"); gr.addColorStop(0.5, "#3a7a36"); gr.addColorStop(1, "#24562a"); g.fillStyle = gr;
  g.beginPath(); g.moveTo(128, 500); g.bezierCurveTo(10, 420, 0, 140, 128, 10); g.bezierCurveTo(256, 140, 246, 420, 128, 500); g.fill(); g.strokeStyle = "#9ac87a"; g.lineWidth = 7; g.beginPath(); g.moveTo(128, 500); g.lineTo(128, 40); g.stroke();
  g.lineWidth = 3; for (let k = 0; k < 7; k++) { const y = 420 - k * 52; g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(170, y - 30, 205, y - 60); g.moveTo(128, y); g.quadraticCurveTo(86, y - 30, 51, y - 60); g.stroke(); } });

/** a cobweb (the white room's lamp, nobody comes in) */
const WEB_T = canvasTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 1.6; for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 130 * Math.cos(a), 128 + 130 * Math.sin(a)); g.stroke(); }
  for (let r = 14; r < 125; r += 14) { g.beginPath(); for (let k = 0; k <= 9; k++) { const a = (k / 9) * Math.PI * 2, rr = r * (0.92 + 0.08 * Math.sin(k * 3 + r)); g.lineTo(128 + rr * Math.cos(a), 128 + rr * Math.sin(a)); } g.stroke(); } });
/** the operating field under the drapes: a soft red oval (no detail) on white gauze */
export const FIELD_T = canvasTex(512, 512, (g) => { g.fillStyle = "#f2f0ea"; g.fillRect(0, 0, 512, 512); const gr = g.createRadialGradient(256, 256, 20, 256, 256, 200); gr.addColorStop(0, "#d8303a"); gr.addColorStop(0.7, "#b8222c"); gr.addColorStop(0.92, "#8a1a22"); gr.addColorStop(1, "rgba(242,240,234,0)");
  g.fillStyle = gr; g.beginPath(); g.ellipse(256, 256, 210, 160, 0, 0, 7); g.fill(); const hl = g.createRadialGradient(200, 200, 0, 200, 200, 90); hl.addColorStop(0, "rgba(255,200,200,0.55)"); hl.addColorStop(1, "rgba(255,200,200,0)"); g.fillStyle = hl; g.fillRect(0, 0, 512, 512); });

// ---------------- shared bits ----------------
/** a sky dome (the HDRI, brightened) so windows show daylight */
const skyDome = (g: THREE.Object3D, k = 1.2) => { const s = new THREE.Mesh(new THREE.SphereGeometry(400, 40, 20), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, color: new THREE.Color(k, k, k) })); s.layers.set(NOINK); g.add(s); return s; };
/** a window: frame + mullion grid + faint glass, opening w x h centred at (x, y) on a wall facing +z (local) */
const windowIn = (g: THREE.Object3D, w: number, h: number, col: string, cols = 2, rows = 4) => {
  const fm = std(col, { roughness: 0.5 }); box(g, w + 0.16, 0.1, 0.2, fm, [0, -h / 2 - 0.05, 0]); box(g, w + 0.16, 0.1, 0.2, fm, [0, h / 2 + 0.05, 0]); box(g, 0.08, h, 0.2, fm, [-w / 2 - 0.04, 0, 0]); box(g, 0.08, h, 0.2, fm, [w / 2 + 0.04, 0, 0]);
  for (let i = 1; i < cols; i++) box(g, 0.04, h, 0.06, fm, [-w / 2 + (w * i) / cols, 0, 0]); for (let j = 1; j < rows; j++) box(g, w, 0.04, 0.06, fm, [0, -h / 2 + (h * j) / rows, 0]);
  box(g, w + 0.3, 0.05, 0.28, std("#d8d2c4", { roughness: 0.5 }), [0, -h / 2 - 0.12, 0.06]); // sill
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ color: "#e8f2f8", transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false })); gl.renderOrder = 2; g.add(gl);
};
/** a wall with rectangular holes: wall along local x from -L/2..L/2, height H, holes [cx, cy, w, h]; built from boxes */
const holeWall = (g: THREE.Object3D, L: number, H: number, th: number, m: (w: number, h: number) => THREE.Material, holes: [number, number, number, number][]) => {
  const xs = [-L / 2, ...holes.flatMap(([cx, , w]) => [cx - w / 2, cx + w / 2]), L / 2].sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], mid = (a + b) / 2, hole = holes.find(([cx, , w]) => Math.abs(cx - mid) < w / 2 - 0.001);
    if (!hole) { if (b - a > 0.001) box(g, b - a, H, th, m(b - a, H), [mid, H / 2, 0]); continue; }
    const [, cy, , hh] = hole, y0 = cy - hh / 2, y1 = cy + hh / 2; if (y0 > 0.001) box(g, b - a, y0, th, m(b - a, y0), [mid, y0 / 2, 0]); if (H - y1 > 0.001) box(g, b - a, H - y1, th, m(b - a, H - y1), [mid, (y1 + H) / 2, 0]); }
};
/** a double door (two leaves with portholes), hinged at its outer edges; open(a, b) swings the leaves in (-z local) */
export class Door {
  g = new THREE.Group(); L: THREE.Group; R: THREE.Group; glow: THREE.PointLight | null = null;
  constructor(parent: THREE.Object3D, p: V3, ry: number, col: string, frameCol: string, private w = 1.5, h = 2.35, tag?: THREE.Texture) {
    this.g.position.set(...p); this.g.rotation.y = ry; parent.add(this.g); const m = std(col, { roughness: 0.25, envMapIntensity: 0.6 }), fm = std(frameCol, { roughness: 0.3 }), metal = std("#c8c4b8", { roughness: 0.25, metalness: 0.7 });
    box(this.g, w + 0.24, 0.14, 0.18, fm, [0, h + 0.07, 0]); for (const s of [-1, 1]) box(this.g, 0.12, h + 0.14, 0.18, fm, [s * (w / 2 + 0.06), (h + 0.14) / 2, 0]);
    const leaf = (s: number) => { const piv = new THREE.Group(); piv.position.set(s * w / 2, 0, 0); this.g.add(piv); const L = new THREE.Group(); L.position.x = -s * w / 4; piv.add(L);
      const lw = w / 2 - 0.01, por = 0.17, py = 1.55; // leaf with a round porthole
      const shape = new THREE.Shape(); shape.moveTo(-lw / 2, 0); shape.lineTo(lw / 2, 0); shape.lineTo(lw / 2, h - 0.01); shape.lineTo(-lw / 2, h - 0.01); shape.closePath(); const hole = new THREE.Path(); hole.absarc(0, py, por, 0, Math.PI * 2, true); shape.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 32 }); geo.translate(0, 0, -0.025); const me = shad(new THREE.Mesh(geo, m)); L.add(me);
      const ring = shad(new THREE.Mesh(new THREE.TorusGeometry(por, 0.022, 10, 40), metal)); ring.position.set(0, py, 0.03); L.add(ring); const ring2 = ring.clone(); ring2.position.z = -0.03; L.add(ring2);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(por, 32), new THREE.MeshPhysicalMaterial({ color: "#dfeaf0", transparent: true, opacity: 0.14, roughness: 0.05, depthWrite: false })); gl.position.set(0, py, 0); L.add(gl);
      box(L, lw - 0.06, 0.28, 0.012, metal, [0, 0.2, 0.031]); box(L, lw - 0.06, 0.28, 0.012, metal, [0, 0.2, -0.031]); // kick plates
      box(L, 0.03, 0.34, 0.05, metal, [s * -(lw / 2 - 0.1), 1.05, 0.05]); // push handle
      return piv; };
    this.L = leaf(-1); this.R = leaf(1);
    if (tag) { const tm = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18), new THREE.MeshStandardMaterial({ map: tag, roughness: 0.5, side: THREE.DoubleSide })); tm.position.set(0.18, 1.28, 0.065); tm.name = "tag"; (this.R.children[0] as THREE.Group).add(tm);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.12), std("#6a5a40")); str.position.set(0.18, 1.42, 0.062); (this.R.children[0] as THREE.Group).add(str); }
  }
  open(a: number, b: number) { this.L.rotation.y = a * 1.45; this.R.rotation.y = -b * 1.45; }
  /** swing the hanging tag (it sways from its string) */
  sway(t: number, k: number) { const tag = this.g.getObjectByName("tag"); if (tag) tag.rotation.z = k * 0.12 * Math.sin(t * 2.6); }
}

/** dust in the air: tiny bright motes drifting through the light (pure function of t) */
export class Dust {
  pts: THREE.Points; private base: Float32Array; private n: number;
  constructor(parent: THREE.Object3D, private c: V3, private s: V3, n = 220, size = 0.012, col = "#fff6e0") {
    this.n = n; const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = c[0] + (hash(i * 1.3) - 0.5) * s[0]; p[i * 3 + 1] = c[1] + (hash(i * 2.7) - 0.5) * s[1]; p[i * 3 + 2] = c[2] + (hash(i * 4.1) - 0.5) * s[2]; }
    this.base = p.slice(); const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const tex = canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
    this.pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: tex, color: col, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false })); this.pts.layers.set(NOINK); this.pts.frustumCulled = false; parent.add(this.pts);
  }
  update(t: number) { const a = this.pts.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < this.n; i++) { const ph = hash(i * 5.3) * 6.28, sp = 0.03 + 0.04 * hash(i * 6.1);
      const wrap = (v: number, lo: number, len: number) => lo + ((((v - lo) % len) + len) % len);
      a.setXYZ(i, this.base[i * 3] + 0.08 * Math.sin(t * 0.4 + ph), wrap(this.base[i * 3 + 1] + sp * t * (hash(i) > 0.5 ? 1 : -0.6), this.c[1] - this.s[1] / 2, this.s[1]), this.base[i * 3 + 2] + 0.08 * Math.cos(t * 0.33 + ph)); }
    a.needsUpdate = true; }
}

// =============================== THE 1914 OPERATING ROOM ===============================
export const OR = { x0: -4, x1: 4, z0: -4, z1: 4, h: 4.2, wain: 1.5 };
export const TABLE_TOP = 0.9, BODY_TOP = TABLE_TOP + 0.21;
/** the operating field (on the draped patient), and where the dome lamp hangs */
export const FIELD: V3 = [0.18, BODY_TOP + 0.0095, 0], LAMP: V3 = [0.1, 2.35, 0];
export type Paint = { wall: number; floor: number };
export type RuangOpts = { mode: "white" | "green" | "paint"; paint?: (t: number) => Paint; glare?: (t: number) => number; black?: (t: number) => number; patient?: boolean; sun?: number };
/** stroke list of the back wainscot: x of each roller stroke (left to right) */
export const STROKES = Array.from({ length: 30 }, (_, i) => OR.x0 + 0.2 + i * 0.26);
export class Ruang {
  root = new THREE.Group(); sunDir = V(0.28, 0.62, -0.73).normalize(); private spot!: THREE.SpotLight; private bulb!: THREE.MeshBasicMaterial; private bulbGlow!: THREE.Sprite; private hemi!: THREE.HemisphereLight; private fill: THREE.PointLight[] = [];
  private wallMask = new LiveTex(2048, 512); private floorMask = new LiveTex(1024, 1024); private blacks: THREE.Mesh[] = []; dust: Dust; clockH!: THREE.Object3D; clockM!: THREE.Object3D;
  /** props the film moves: the paint can (lid, stick), the pole roller, the spinach bunch, a hand brush */
  can = new THREE.Group(); canLid = new THREE.Group(); stick = new THREE.Group(); swirl = new LiveTex(512, 512); roller = new THREE.Group(); bayam = new THREE.Group(); floorRoller = new THREE.Group();
  constructor(public o: RuangOpts) {
    const g = this.root; skyDome(g, 1.25); this.shell(); this.table(); this.furniture(); this.props(); this.lights(); this.dust = new Dust(g, [0, 2.0, -1.4], [6, 3.4, 4], 260, 0.014);
  }
  private green() { return this.o.mode !== "white"; }
  private shell() {
    const g = this.root, { x0, x1, z0, z1, h, wain } = OR, W = x1 - x0, D = z1 - z0, gr = this.green();
    // floor: white hex mosaic (green paint over it in the green room)
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), hexMat(W, D)); fl.receiveShadow = true; g.add(fl);
    // walls: glazed tiles up to 2.2 m, plaster above; in the green room the plaster is a light cream
    const upCol = gr ? CREAM : "#f6f6f2", tileH = 2.2;
    const upper = (w: number, hh: number) => new THREE.MeshStandardMaterial({ normalMap: pbr("white_plaster_02", w / 2.5, hh / 2.5).normalMap, normalScale: new THREE.Vector2(0.35, 0.35), color: upCol, roughness: 0.85 });
    const wallAt = (L: number, p: V3, ry: number, holes: [number, number, number, number][] = []) => { const G = new THREE.Group(); G.position.set(...p); G.rotation.y = ry; g.add(G);
      holeWall(G, L, tileH, 0.12, (w, hh) => tileMat(w, hh), holes.filter(([, cy, , hh]) => cy - hh / 2 < tileH)); const UP = new THREE.Group(); UP.position.y = tileH; G.add(UP);
      holeWall(UP, L, h - tileH, 0.12, upper, holes.filter(([, cy, , hh]) => cy + hh / 2 > tileH).map(([cx, cy, w, hh]) => [cx, cy - tileH, w, hh] as [number, number, number, number]));
      box(G, L, 0.05, 0.03, std(gr ? "#2a4a30" : "#d8d8d0", { roughness: 0.4 }), [0, tileH, 0.075]); // cap tile row
      return G; };
    const back = wallAt(W, [0, 0, z0 - 0.06], 0, [[-1.7, 2.85, 1.5, 2.2], [1.7, 2.85, 1.5, 2.2]]);
    for (const x of [-1.7, 1.7]) { const wg = new THREE.Group(); wg.position.set(x, 2.85, 0); back.add(wg); windowIn(wg, 1.5, 2.2, gr ? "#2e4a36" : "#e8e8e2", 3, 5); }
    wallAt(D, [x0 - 0.06, 0, 0], Math.PI / 2); wallAt(D, [x1 + 0.06, 0, 0], -Math.PI / 2); const front = wallAt(W, [0, 0, z1 + 0.06], Math.PI, [[0, 1.2, 1.5, 2.4]]); void front;
    new Door(g, [0, 0, z1], Math.PI, gr ? SPINACH : "#f4f4ee", gr ? "#2a4a30" : "#e4e4dc");
    // ceiling with beams
    const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), std(gr ? "#f2ead6" : "#f4f4f0", { roughness: 1 })); ce.position.y = h; ce.castShadow = true; g.add(ce);
    for (const x of [-2, 0, 2]) box(g, 0.2, 0.22, D, std(gr ? "#eee4cc" : "#efefea", { roughness: 0.9 }), [x, h - 0.11, 0]);
    // the paint: lower 1.5 m of every wall + the floor (masks decide how much is painted)
    if (gr) {
      const pm = (mask?: THREE.Texture, len = W) => new THREE.MeshStandardMaterial({ color: SPINACH, roughness: 0.42, bumpMap: rep(TILE_B, len / 1.2, wain / 1.2, false), bumpScale: 0.9, alphaMap: mask, transparent: !!mask, alphaTest: mask ? 0.35 : 0, depthWrite: !mask, envMapIntensity: 0.5 });
      const paintWall = (L: number, p: V3, ry: number, mask?: THREE.Texture, cut?: [number, number]) => { const G = new THREE.Group(); G.position.set(...p); G.rotation.y = ry; g.add(G);
        const segs: [number, number][] = cut ? [[-L / 2, cut[0]], [cut[1], L / 2]] : [[-L / 2, L / 2]];
        for (const [a, b] of segs) { const m = pm(mask, b - a); if (mask && cut) { const mt = mask.clone(); mt.offset.x = (a + L / 2) / L; mt.repeat.x = (b - a) / L; mt.needsUpdate = true; m.alphaMap = mt; }
          const pl = new THREE.Mesh(new THREE.PlaneGeometry(b - a, wain), m); pl.position.set((a + b) / 2, wain / 2, 0); pl.receiveShadow = true; G.add(pl);
          const trim = new THREE.Mesh(new THREE.PlaneGeometry(b - a, 0.05), mask ? m : std("#24402a", { roughness: 0.4 })); trim.position.set((a + b) / 2, wain + 0.025, 0.001); trim.receiveShadow = true; G.add(trim); } };
      const live = this.o.mode === "paint";
      paintWall(W, [0, 0, z0 + 0.004], 0, live ? this.wallMask.tex : undefined); paintWall(D, [x0 + 0.004, 0, 0], Math.PI / 2); paintWall(D, [x1 - 0.004, 0, 0], -Math.PI / 2); paintWall(W, [0, 0, z1 - 0.004], Math.PI, undefined, [-0.86, 0.86]);
      const fm = new THREE.MeshStandardMaterial({ color: SPINACH_FLOOR, roughness: 0.5, bumpMap: rep(HEX_B, W / 1.6, D / 1.6, false), bumpScale: 0.6, alphaMap: live ? this.floorMask.tex : undefined, transparent: live, alphaTest: live ? 0.35 : 0, depthWrite: !live });
      const fp = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), fm); fp.position.y = 0.003; fp.receiveShadow = true; g.add(fp);
    }
  }
  private table() {
    const g = this.root, iron = std("#3a3e44", { roughness: 0.45, metalness: 0.5 }), enamel = std("#e8e8e2", { roughness: 0.3 }), cloth = std("#f6f6f2", { roughness: 0.95 });
    // 1914 pedestal table: a cast-iron foot, a column, a crank, the top with a thin mattress
    rbox(g, 0.9, 0.1, 0.55, 0.04, iron, [0, 0.05, 0]); cyl(g, 0.09, 0.7, iron, [0, 0.45, 0]); box(g, 0.25, 0.03, 0.03, enamel, [0.25, 0.55, 0.12]);
    rbox(g, 1.95, 0.08, 0.6, 0.02, iron, [0, TABLE_TOP - 0.06, 0]); rbox(g, 1.9, 0.06, 0.56, 0.025, cloth, [0, TABLE_TOP - 0.01, 0]);
    if (this.o.patient === false) { const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.9), cloth); sh.rotation.x = -Math.PI / 2; sh.position.set(0, TABLE_TOP + 0.022, 0); g.add(sh); return; }
    // the patient under white drapes: a long soft body, the head at -x under a cloth cap, the drape hanging down both sides
    const body = shad(new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.1, 8, 20).rotateZ(Math.PI / 2), cloth)); body.scale.set(1, 0.55, 1.25); body.position.set(0.12, TABLE_TOP + 0.1, 0); g.add(body);
    const headM = shad(new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), cloth)); headM.position.set(-0.78, TABLE_TOP + 0.1, 0); g.add(headM);
    for (const s of [-1, 1]) { const sk = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), cloth); sk.position.set(0.12, TABLE_TOP - 0.14, s * 0.33); sk.rotation.y = s > 0 ? 0 : Math.PI; sk.rotation.x = s * 0.0; shad(sk); g.add(sk); }
    const ends = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.38), cloth); ends.position.set(1.0, TABLE_TOP - 0.12, 0); ends.rotation.y = Math.PI / 2; shad(ends); g.add(ends);
    // a screen frame at the head end (the anaesthetist's side): a drape over a bar
    box(g, 0.02, 0.5, 0.02, iron, [-0.58, TABLE_TOP + 0.25, 0.32]); box(g, 0.02, 0.5, 0.02, iron, [-0.58, TABLE_TOP + 0.25, -0.32]); box(g, 0.02, 0.02, 0.66, iron, [-0.58, TABLE_TOP + 0.5, 0]);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.45), cloth); scr.position.set(-0.585, TABLE_TOP + 0.28, 0); scr.rotation.y = Math.PI / 2; shad(scr); scr.material = cloth.clone(); (scr.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; g.add(scr);
    // the operating field: a gauze square with the red oval
    rbox(g, 0.62, 0.024, 0.4, 0.01, cloth, [FIELD[0], BODY_TOP - 0.004, 0]); // the gauze pad the field sits on
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.22), new THREE.MeshStandardMaterial({ map: FIELD_T, roughness: 0.35, emissive: "#3a0608", emissiveIntensity: 0.4 })); f.rotation.x = -Math.PI / 2; f.position.set(FIELD[0], FIELD[1], FIELD[2]); f.receiveShadow = true; g.add(f);
    // on the drape beside the field (past where the black cloths land): a clamp and scissors laid down
    lay(g, "clamp", FIELD[0] + 0.39, BODY_TOP - 0.005, 0.1, 0.15); lay(g, "scissors", FIELD[0] + 0.41, BODY_TOP - 0.01, -0.09, -0.2);
    // the black cloths Sherman tried (laid one by one: opts.black(t) 0..4)
    const bm = std("#141416", { roughness: 0.95 }); for (const [x, z, w, d] of [[FIELD[0] - 0.24, 0, 0.16, 0.5], [FIELD[0] + 0.24, 0, 0.16, 0.5], [FIELD[0], -0.19, 0.32, 0.12], [FIELD[0], 0.19, 0.32, 0.12]] as [number, number, number, number][]) {
      const b = new THREE.Mesh(new RoundedBoxGeometry(w, 0.012, d, 2, 0.005), bm); b.position.set(x, FIELD[1] + 0.008, z); b.userData.o = [x, z]; b.visible = false; shad(b); g.add(b); this.blacks.push(b); }
  }
  private furniture() {
    const g = this.root, { x0, x1, z0, z1 } = OR, glass = new THREE.MeshPhysicalMaterial({ color: "#cfe0e4", transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0 });
    // instrument trolley with a steel tray, instruments and a jug (right of the table, near the camera side)
    at(g, mdl("trolley"), [1.45, 0, 0.9], -0.3); instrumentTray(g, 1.45, 0.925, 0.9, -0.3, ["scalpel", "scissors", "forceps", "clamp", "clamp"]);
    at(g, mdl("jug"), [1.68, 0.95, 0.78]); at(g, mdl("mbox"), [1.3, 0.95, 1.02], 0.5);
    // the glass instrument cabinet on the left wall, bottles inside
    at(g, mdl("cabinet"), [x0 + 0.34, 0, -1.6], Math.PI / 2);
    for (let i = 0; i < 7; i++) { const b = cyl(g, 0.035, 0.16, glass, [x0 + 0.3, 1.06 + 0.42 * (i % 2), -2.3 + i * 0.22], 12); void b; const liq = cyl(g, 0.03, 0.08, std(["#c89a5a", "#7a9ab8", "#b85a4a", "#e8e0c8"][i % 4], { roughness: 0.3 }), [x0 + 0.3, 1.02 + 0.42 * (i % 2), -2.3 + i * 0.22], 12); void liq; }
    // the scrub sink on the left wall: an enamel basin on brackets, two long elbow taps, a mirror
    const S = new THREE.Group(); S.position.set(x0 + 0.02, 0, 1.6); S.rotation.y = Math.PI / 2; g.add(S); rbox(S, 0.9, 0.22, 0.5, 0.06, std("#f4f4f0", { roughness: 0.2 }), [0, 0.8, 0.26]); box(S, 0.8, 0.02, 0.4, std("#cfd6d8", { roughness: 0.15, metalness: 0.4 }), [0, 0.9, 0.27]);
    for (const s of [-1, 1]) { cyl(S, 0.012, 0.3, std("#c8c8c0", { metalness: 0.8, roughness: 0.2 }), [s * 0.2, 1.08, 0.06]); const lv = box(S, 0.02, 0.02, 0.22, std("#c8c8c0", { metalness: 0.8, roughness: 0.2 }), [s * 0.2, 1.2, 0.14]); lv.rotation.x = 0.3; }
    box(S, 0.6, 0.7, 0.02, std("#c8d4d8", { metalness: 0.9, roughness: 0.05 }), [0, 1.7, 0.02]); box(S, 0.66, 0.76, 0.015, std("#8a8a84", { roughness: 0.4 }), [0, 1.7, 0.008]);
    // shelves with jars and boxes on the right wall, a radiator, the wall clock
    const sh = at(g, mdl("shelves"), [x1 - 0.32, 0, -1.4], -Math.PI / 2); void sh;
    for (let i = 0; i < 9; i++) cyl(g, 0.05, 0.18 + 0.06 * hash(i), std(["#e8e4d8", "#a8c0c8", "#c8a878"][i % 3], { roughness: 0.4 }), [x1 - 0.3, 0.42 + 0.5 * Math.floor(i / 3), -1.9 + 0.32 * (i % 3) + 0.05 * hash(i * 3)], 14);
    const rad = new THREE.Group(); rad.position.set(x1 - 0.12, 0.15, 1.4); g.add(rad); for (let i = 0; i < 12; i++) cyl(rad, 0.035, 0.7, std("#e8e2d0", { roughness: 0.5 }), [0, 0.35, -0.42 + i * 0.075], 10); box(rad, 0.06, 0.05, 0.92, std("#d8d2c0"), [0, 0.02, 0]);
    const C = new THREE.Group(); C.position.set(x1 - 0.06, 2.75, 1.4); C.rotation.y = -Math.PI / 2; g.add(C); const cm = mdl("clock", 1.3); cm.position.y = -0.24; C.add(cm);
    const hm = std("#16161a", { roughness: 0.4 }); this.clockH = new THREE.Group(); this.clockM = new THREE.Group(); this.clockH.position.z = this.clockM.position.z = 0.05; C.add(this.clockH, this.clockM);
    const hh = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.1, 0.005), hm); hh.position.y = 0.04; this.clockH.add(hh); const mm = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.15, 0.005), hm); mm.position.y = 0.065; this.clockM.add(mm);
    // stools, a bucket, an ether stand at the head end, a second trolley by the cabinet
    at(g, mdl("stool"), [-1.1, 0, -0.95]); at(g, mdl("stool"), [2.6, 0, -2.4]); at(g, mdl("bucket", 0.9), [-1.2, 0, 0.75]);
    const st = new THREE.Group(); st.position.set(-1.25, 0, -0.3); g.add(st); cyl(st, 0.012, 1.4, std("#c8c8c0", { metalness: 0.8, roughness: 0.2 }), [0, 0.7, 0]); rbox(st, 0.3, 0.02, 0.25, 0.01, std("#d0d0cc", { metalness: 0.8, roughness: 0.3 }), [0, 1.0, 0]);
    cyl(st, 0.04, 0.14, glass, [0.06, 1.08, 0.03], 12); cyl(st, 0.035, 0.1, std("#8a5a3a", { roughness: 0.3 }), [-0.07, 1.06, -0.04], 12);
    at(g, mdl("scart", 0.9), [-2.6, 0, 2.6], 0.4);
  }
  private props() {
    const g = this.root;
    // the paint can: tin cylinder, label, rim, green paint surface (swirl texture for the stir shot), lid, wooden stick
    const tin = std("#b8b8b0", { metalness: 0.7, roughness: 0.35 }); this.can.visible = false; g.add(this.can);
    const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.2, 40, 1, true), new THREE.MeshStandardMaterial({ map: labelT, roughness: 0.6 })); lab.position.y = 0.11; lab.rotation.y = -Math.PI / 2; this.can.add(shad(lab));
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.24, 40, 1, true), std("#b8b8b0", { metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide })); body.position.y = 0.12; this.can.add(shad(body)); const bot = new THREE.Mesh(new THREE.CircleGeometry(0.104, 40).rotateX(-Math.PI / 2), tin); bot.position.y = 0.002; this.can.add(bot); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.008, 8, 40), tin); rim.rotation.x = Math.PI / 2; rim.position.y = 0.238; this.can.add(rim);
    const surf = new THREE.Mesh(new THREE.CircleGeometry(0.097, 40), new THREE.MeshStandardMaterial({ map: this.swirl.tex, roughness: 0.25, envMapIntensity: 0.6 })); surf.rotation.x = -Math.PI / 2; surf.position.y = 0.226; this.can.add(surf);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.012, 40), tin); this.canLid.add(lid); this.canLid.visible = false; g.add(shad(this.canLid));
    const sk = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.5, 0.008), std("#c8a070", { roughness: 0.8 })); sk.position.y = 0.25; this.stick.add(sk); const tip = new THREE.Mesh(new THREE.BoxGeometry(0.031, 0.12, 0.009), std(SPINACH, { roughness: 0.35 })); tip.position.y = 0.06; this.stick.add(tip); this.stick.visible = false; g.add(shad(this.stick));
    this.swirl.draw("0", (c, w) => this.drawSwirl(c, w, 0));
    // the pole roller: a long handle, the frame, a fluffy roller wet with green
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.3), std("#a8784a", { roughness: 0.7 })); pole.position.y = -0.65; this.roller.add(pole);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.1, 0.014), std("#3a3a3e", { metalness: 0.5, roughness: 0.4 })); fr.position.set(0, 0.05, 0); this.roller.add(fr); const fr2 = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.01, 0.01), fr.material); fr2.position.set(0, 0.11, 0); this.roller.add(fr2);
    const rl = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 20), std("#6aae74", { roughness: 0.35 })); rl.rotation.z = Math.PI / 2; rl.position.set(0, 0.11, 0); rl.name = "roll"; this.roller.add(rl);
    this.roller.visible = false; g.add(shad(this.roller)); this.floorRoller = this.roller.clone(); g.add(this.floorRoller);
    // a bunch of spinach (bayam): leaves on stems, tied with string
    const lm = new THREE.MeshStandardMaterial({ map: leafT, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
    for (let i = 0; i < 9; i++) { const lf = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.18), lm); const a = (i - 4) * 0.22; lf.position.set(Math.sin(a) * 0.05, 0.12 + 0.02 * hash(i), Math.cos(a) * 0.01 - 0.005 * i); lf.rotation.set(0.1 * hash(i * 2), 0.3 * hash(i * 3), a * 0.9); this.bayam.add(lf); }
    for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.14), std("#8ab86a", { roughness: 0.6 })); s.position.set((i - 2.5) * 0.006, 0.0, 0); s.rotation.z = (i - 2.5) * 0.04; this.bayam.add(s); }
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 6, 16), std("#c8b080")); tie.rotation.x = Math.PI / 2; tie.position.y = 0.02; this.bayam.add(tie); this.bayam.visible = false; g.add(shad(this.bayam));
  }
  /** the paint in the can: a deep green with lighter streaks spiralling as it is stirred (a = angle) */
  drawSwirl(c: CanvasRenderingContext2D, w: number, a: number) { c.fillStyle = SPINACH; c.fillRect(0, 0, w, w); c.save(); c.translate(w / 2, w / 2); c.rotate(a);
    for (let k = 0; k < 5; k++) { c.strokeStyle = k % 2 ? "rgba(120,170,120,0.55)" : "rgba(20,50,30,0.5)"; c.lineWidth = 10 + 6 * k; c.beginPath(); for (let i = 0; i < 80; i++) { const u = i / 80, r = 20 + 210 * u, th = u * 7 + k * 1.2; c.lineTo(r * Math.cos(th), r * Math.sin(th)); } c.stroke(); }
    const hl = c.createRadialGradient(-80, -80, 0, -80, -80, 160); hl.addColorStop(0, "rgba(255,255,255,0.35)"); hl.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = hl; c.fillRect(-w, -w, 2 * w, 2 * w); c.restore(); }
  private lights() {
    const g = this.root, gr = this.green();
    // daylight through the two back windows (real shadows of the mullions on the floor)
    const sun = new THREE.DirectionalLight("#fff2dc", (this.o.sun ?? 1) * 2.8); const tgt = V(0, 0, -1); sun.position.copy(tgt).addScaledVector(this.sunDir, 22); sun.target.position.copy(tgt); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 4, far: 50 }); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4; g.add(sun, sun.target);
    this.hemi = new THREE.HemisphereLight(gr ? "#f0f2e4" : "#e8f2f6", gr ? "#7a8a70" : "#9aa4a8", gr ? 0.85 : 1.0); g.add(this.hemi);
    // the 1914 dome lamp: a wide enamel reflector, a bright bulb, a chain to the ceiling
    const L = new THREE.Group(); L.position.set(...LAMP); g.add(L); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 40, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), std(gr ? "#3a5a44" : "#f0f0ea", { roughness: 0.35, side: THREE.DoubleSide })); dome.position.y = 0.3; L.add(shad(dome));
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.415, 40, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), new THREE.MeshStandardMaterial({ color: "#fffaf0", emissive: "#fff2d8", emissiveIntensity: 0.6, side: THREE.BackSide })); inner.position.y = 0.3; L.add(inner);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.015, 8, 48), std("#b8b4a8", { metalness: 0.7, roughness: 0.3 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.3 - 0.42 * Math.cos(Math.PI * 0.42) + 0.0; L.add(rim);
    this.bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.8, 2.4), toneMapped: false }); const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), this.bulb); b.position.y = 0.2; b.layers.set(NOINK); L.add(b); this.bulbGlow = glow(L, "#fff0d0", 0.9, [0, 0.16, 0], 0.55);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, OR.h - LAMP[1] - 0.6), std("#4a4a44", { metalness: 0.6, roughness: 0.4 })); chain.position.y = 0.6 + (OR.h - LAMP[1] - 0.6) / 2; L.add(chain); cyl(L, 0.05, 0.12, std("#4a4a44", { metalness: 0.5 }), [0, 0.62, 0]);
    this.spot = new THREE.SpotLight("#fff4e0", 9, 5, 0.75, 0.75, 1.2); this.spot.position.set(LAMP[0], LAMP[1] + 0.18, LAMP[2]); this.spot.target.position.set(FIELD[0], 0, FIELD[2]); this.spot.castShadow = true; this.spot.shadow.mapSize.set(2048, 2048); this.spot.shadow.bias = -0.0003; this.spot.shadow.radius = 5; g.add(this.spot, this.spot.target);
    for (const [x, z] of [[-2.4, 2.2], [2.4, 2.2], [0, -2.8]] as [number, number][]) { const l = new THREE.PointLight(gr ? "#fff0d8" : "#f4f8ff", 1.2, 8, 1.3); l.position.set(x, OR.h - 0.5, z); g.add(l); this.fill.push(l); }
  }
  update(t: number) {
    const gl = this.o.glare ? this.o.glare(t) : 0, f = shim(t, 3, 0.03);
    this.spot.intensity = (9 + 26 * gl) * f; this.bulb.color.setRGB(3 + 4 * gl, 2.8 + 3.6 * gl, 2.4 + 3 * gl); this.bulbGlow.material.opacity = (0.55 + 0.45 * gl) * f; this.bulbGlow.scale.setScalar(0.9 + 1.6 * gl);
    this.fill.forEach((l, i) => (l.intensity = (1.2 + 1.8 * gl) * shim(t, i + 7, 0.03)));
    const hrs = 10.2 + t / 3600; this.clockH.rotation.z = -((hrs % 12) / 12) * Math.PI * 2; this.clockM.rotation.z = -(hrs % 1) * Math.PI * 2;
    const nb = this.o.black ? this.o.black(t) : 0; this.blacks.forEach((b, i) => { const u = Math.max(0, Math.min(1, nb - i)); b.visible = u > 0.01; const [bx, bz] = b.userData.o as [number, number], L = Math.hypot(bx - FIELD[0], bz) || 1, k = 0.4 * (1 - u) ** 2; // slides in from outside the frame
      b.position.set(bx + ((bx - FIELD[0]) / L) * k, FIELD[1] + 0.008 + 0.03 * (1 - u), bz + (bz / L) * k); b.rotation.y = 0.2 * (1 - u) * (i % 2 ? 1 : -1); });
    this.dust.update(t);
    if (this.o.mode === "paint" && this.o.paint) { const p = this.o.paint(t); const kw = Math.round(p.wall * 240), kf = Math.round(p.floor * 240);
      this.wallMask.draw("w" + kw, (c, w, h) => this.drawWall(c, w, h, kw / 240)); this.floorMask.draw("f" + kf, (c, w, h) => this.drawFloor(c, w, h, kf / 240)); }
  }
  /** wall mask: strokes left to right; p = strokes done (fraction of 30); the current one rolls up from the floor */
  private drawWall(c: CanvasRenderingContext2D, w: number, h: number, p: number) { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); const n = p * STROKES.length, ppm = w / (OR.x1 - OR.x0);
    for (let i = 0; i < STROKES.length; i++) { const u = Math.max(0, Math.min(1, n - i)); if (u <= 0) break; const x = (STROKES[i] - OR.x0) * ppm, sw = 0.3 * ppm, top = h * (1 - u) * 0.94;
      c.fillStyle = "#fff"; c.beginPath(); c.moveTo(x - sw / 2 + 3 * hash(i), h); for (let k = 0; k <= 12; k++) c.lineTo(x - sw / 2 + 4 * Math.sin(k * 1.7 + i), h - (h - top) * (k / 12)); for (let k = 0; k <= 8; k++) c.lineTo(x - sw / 2 + (sw * k) / 8, top + 6 * Math.sin(k * 2.3 + i * 1.1)); for (let k = 12; k >= 0; k--) c.lineTo(x + sw / 2 + 4 * Math.sin(k * 1.3 + i * 2), h - (h - top) * (k / 12)); c.closePath(); c.fill();
      if (u < 1) { c.fillStyle = "#000"; for (let k = 0; k < 14; k++) { const sx = x - sw / 2 + sw * hash(i * 9 + k), L = 10 + 30 * hash(i * 3 + k); c.fillRect(sx, top - 2, 2 + 3 * hash(k), L); } } }
    if (n >= STROKES.length) { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); } }
  /** floor mask: strips along z from the back wall forward, left to right */
  private drawFloor(c: CanvasRenderingContext2D, w: number, h: number, p: number) { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); if (p <= 0) return; const e = h * p; c.fillStyle = "#fff";
    c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); for (let k = 0; k <= 40; k++) { const x = w - (w * k) / 40, rid = Math.floor(k / 3); c.lineTo(x, e + 10 * Math.sin(k * 1.9) + 14 * (hash(rid * 3.7) - 0.5)); } c.closePath(); c.fill();
    for (let k = 0; k < 60; k++) c.fillRect(w * hash(k * 1.7), e, 2 + 2 * hash(k), 6 + 22 * hash(k * 3.1)); }
}

// =============================== THE CORRIDOR (two doors) ===============================
export const CORR = { x0: -8, x1: 8, z0: -1.8, z1: 1.8, h: 3.5 };
/** door centres (x) on the door wall (z = CORR.z0): the white room and the green room */
export const DOOR_W = -1.7, DOOR_G = 1.7, BOARD_X = 3.75;
export type LorongOpts = { doors?: (t: number) => [number, number, number, number]; tally?: (t: number) => number; glareW?: number };
export class Lorong {
  root = new THREE.Group(); sunDir = V(-0.35, 0.55, 0.76).normalize(); white!: Door; greenD!: Door; private lamps: { l: THREE.PointLight; g: THREE.Sprite }[] = []; private boardT = new LiveTex(1024, 768); dust: Dust; dustW: Dust; clockH!: THREE.Object3D; clockM!: THREE.Object3D;
  watch = new THREE.Group(); chalk = new THREE.Group();
  constructor(public o: LorongOpts = {}) { const g = this.root; skyDome(g, 1.15); this.shell(); this.rooms(); this.props(); this.lights(); this.dust = new Dust(g, [0, 1.6, 0.6], [14, 2.8, 2.2], 240, 0.012, "#fff0d0"); this.dustW = new Dust(g, [DOOR_W, 1.4, -3.4], [3.6, 2.6, 2.8], 160, 0.012, "#ffffff"); }
  private shell() {
    const g = this.root, { x0, x1, z0, z1, h } = CORR, W = x1 - x0, D = z1 - z0, wain = 1.1;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ ...pbr("terrazzo_tiles", W / 2, D / 2), color: "#f2e2c8", roughness: 0.3, envMapIntensity: 0.6 })); fl.position.z = 0; fl.receiveShadow = true; g.add(fl);
    const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), std("#f0e4cc", { roughness: 1 })); ce.position.y = h; ce.castShadow = true; g.add(ce); for (let x = x0 + 2; x < x1; x += 4) box(g, 0.18, 0.18, D, std("#e8dcc0", { roughness: 0.9 }), [x, h - 0.09, 0]);
    const plaster = (w: number, hh: number) => new THREE.MeshStandardMaterial({ ...pbr("plastered_wall", w / 2.5, hh / 2.5), color: "#f4dcb0", roughness: 0.9 });
    const woodM = (w: number) => new THREE.MeshStandardMaterial({ ...pbr("laminate_floor_02", w / 2, 0.6), color: "#8a5a34", roughness: 0.45 });
    // the door wall (z0) with two door openings; upper plaster + wooden wainscot with a rail
    const DW = new THREE.Group(); DW.position.z = z0 - 0.06; g.add(DW); holeWall(DW, W, h, 0.12, plaster, [[DOOR_W, 1.2, 1.74, 2.42], [DOOR_G, 1.2, 1.74, 2.42]]);
    for (const [a, b] of [[x0, DOOR_W - 0.98], [DOOR_W + 0.98, DOOR_G - 0.98], [DOOR_G + 0.98, x1]] as [number, number][]) { const L = b - a, mid = (a + b) / 2; box(g, L, wain, 0.03, woodM(L), [mid, wain / 2, z0 + 0.015]); box(g, L, 0.06, 0.06, std("#5a3a22", { roughness: 0.4 }), [mid, wain + 0.03, z0 + 0.03]); box(g, L, 0.14, 0.04, std("#4a2e1a", { roughness: 0.5 }), [mid, 0.07, z0 + 0.035]);
      for (let x = a + 0.5; x < b - 0.2; x += 0.8) { const pnl = box(g, 0.62, 0.7, 0.012, std("#7a4c2c", { roughness: 0.5 }), [x + 0.05, 0.6, z0 + 0.036]); void pnl; } }
    // the window wall (z1): three tall windows with warm daylight; wainscot below
    const WW = new THREE.Group(); WW.position.z = z1 + 0.06; WW.rotation.y = Math.PI; g.add(WW); const wins: [number, number, number, number][] = [-5, 0, 5].map((x) => [-x, 2.0, 1.4, 2.0]); holeWall(WW, W, h, 0.12, plaster, wins);
    for (const [x] of wins) { const wg = new THREE.Group(); wg.position.set(x, 2.0, 0); WW.add(wg); windowIn(wg, 1.4, 2.0, "#f2ead8", 2, 4); }
    box(g, W, wain - 0.1, 0.03, woodM(W), [0, (wain - 0.1) / 2, z1 - 0.015]); box(g, W, 0.06, 0.06, std("#5a3a22", { roughness: 0.4 }), [0, wain - 0.07, z1 - 0.03]);
    // end walls: a big end window at +x (the corridor's backlight), a plain wall at -x with a portrait
    const EW = new THREE.Group(); EW.position.x = x1 + 0.06; EW.rotation.y = -Math.PI / 2; g.add(EW); holeWall(EW, D, h, 0.12, plaster, [[0, 1.9, 1.8, 2.6]]); const ew = new THREE.Group(); ew.position.set(0, 1.9, 0); EW.add(ew); windowIn(ew, 1.8, 2.6, "#f2ead8", 3, 5);
    box(g, 0.12, h, D, plaster(D, h), [x0 - 0.06, h / 2, 0]); box(g, 0.03, wain, D, woodM(D), [x0 + 0.015, wain / 2, 0]);
  }
  /** the two rooms behind the doors: the white one (left) glaring and empty, the green one (right) busy */
  private rooms() {
    const g = this.root, z0 = CORR.z0, zb = z0 - 4.6, h = 3.6;
    const room = (xa: number, xb: number, green: boolean) => { const W = xb - xa, D = z0 - zb, cx = (xa + xb) / 2, cz = (z0 + zb) / 2;
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), green ? std(SPINACH_FLOOR, { roughness: 0.5 }) : hexMat(W, D)); fl.position.set(cx, 0.001, cz); fl.receiveShadow = true; g.add(fl);
      const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), std(green ? "#f2ead6" : "#f6f6f2", { roughness: 1 })); ce.position.set(cx, h, cz); g.add(ce);
      const wall = (L: number, p: V3, ry: number) => { const G = new THREE.Group(); G.position.set(...p); G.rotation.y = ry; g.add(G); box(G, L, 2.2, 0.1, tileMat(L, 2.2), [0, 1.1, 0]); box(G, L, h - 2.2, 0.1, std(green ? CREAM : "#f6f6f2", { roughness: 0.85 }), [0, 2.2 + (h - 2.2) / 2, 0]);
        if (green) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(L, 1.5), new THREE.MeshStandardMaterial({ color: SPINACH, roughness: 0.42, bumpMap: rep(TILE_B, L / 1.2, 1.25, false), bumpScale: 0.9 })); pl.position.set(0, 0.75, 0.052); pl.receiveShadow = true; G.add(pl); box(G, L, 0.05, 0.02, std("#24402a"), [0, 1.52, 0.06]); } };
      // side walls stop 13 cm short of the corridor wall: their ends used to sit in its face and flicker (the line behind the clock)
      wall(W, [cx, 0, zb - 0.05], 0); wall(D - 0.13, [xa - 0.05, 0, cz - 0.065], Math.PI / 2); wall(D - 0.13, [xb + 0.05, 0, cz - 0.065], -Math.PI / 2);
      { const dx = green ? DOOR_G : DOOR_W; for (const [a, b] of [[xa, dx - 0.87], [dx + 0.87, xb]] as [number, number][]) wall(b - a, [(a + b) / 2, 0, z0 - 0.17], Math.PI);
        box(g, 1.74, h - 2.42, 0.06, std(green ? CREAM : "#f6f6f2", { roughness: 0.85 }), [dx, 2.42 + (h - 2.42) / 2, z0 - 0.15]); }
      // a table + a lamp in each; a window on the back wall
      rbox(g, 1.9, 0.1, 0.62, 0.03, std("#3a3e44", { metalness: 0.5, roughness: 0.4 }), [cx, 0.86, cz - 0.6]); cyl(g, 0.09, 0.8, std("#3a3e44", { metalness: 0.5, roughness: 0.4 }), [cx, 0.42, cz - 0.6]);
      const sheet = rbox(g, 1.95, 0.05, 0.7, 0.02, std("#f6f6f2", { roughness: 0.95 }), [cx, 0.93, cz - 0.6]); void sheet;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), std(green ? "#3a5a44" : "#f0f0ea", { roughness: 0.35, side: THREE.DoubleSide })); dome.position.set(cx, 2.6, cz - 0.6); g.add(shad(dome));
      const bl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.8, 2.4), toneMapped: false })); bl.position.set(cx, 2.52, cz - 0.6); bl.layers.set(NOINK); g.add(bl);
      const l = new THREE.PointLight(green ? "#fff0dc" : "#f6faff", green ? 2.2 : 5.5, 7, 1.2); l.position.set(cx, 2.4, cz - 0.4); g.add(l); const l2 = new THREE.PointLight(green ? "#f0f4e8" : "#ffffff", green ? 0.8 : 2.6, 6, 1.2); l2.position.set(cx, 1.6, z0 - 0.6); g.add(l2);
      at(g, mdl("trolley", 0.95), [cx + 0.9, 0, cz + 0.5], 0.4); at(g, mdl("stool"), [cx - 0.9, 0, cz + 0.3]);
      if (!green) { const web = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ map: WEB_T, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.8 })); web.position.set(cx + 0.3, h - 0.42, cz - 0.6); web.rotation.y = 0.5; web.layers.set(NOINK); g.add(web);
        const web2 = web.clone(); web2.position.set(xa + 0.3, h - 0.3, zb + 0.3); web2.rotation.y = Math.PI / 4; g.add(web2); } };
    room(-4.2, -0.05, false); room(0.05, 4.2, true);
  }
  private props() {
    const g = this.root, { z0, z1, x0 } = CORR;
    this.white = new Door(g, [DOOR_W, 0, z0], 0, "#fbfbf6", "#ecece4", 1.5, 2.35, tagT("KOSONG", "#f4f4ee", "#2a6a3a"));
    this.greenD = new Door(g, [DOOR_G, 0, z0], 0, SPINACH, "#2a4a30", 1.5, 2.35, tagT("DIPAKAI", "#b8382e", "#fff6e0"));
    for (const [x, n] of [[DOOR_W, "1"], [DOOR_G, "2"]] as [number, string][]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshStandardMaterial({ map: signT("RUANG OPERASI " + n, x < 0 ? "putih" : "hijau"), roughness: 0.4 })); s.position.set(x, 2.68, z0 + 0.024); g.add(s); box(g, 1.26, 0.36, 0.02, std("#4a2e1a", { roughness: 0.4 }), [x, 2.68, z0 + 0.0]); }
    // the wall clock between the doors, the schedule board (chalk tallies) right of the green door
    const C = new THREE.Group(); C.position.set(0, 2.35, z0 + 0.03); g.add(C); const cm = mdl("clock", 1.15); cm.position.y = -0.21; C.add(cm); const hm = std("#16161a", { roughness: 0.4 });
    this.clockH = new THREE.Group(); this.clockM = new THREE.Group(); this.clockH.position.z = this.clockM.position.z = 0.045; C.add(this.clockH, this.clockM);
    const hh = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.085, 0.005), hm); hh.position.y = 0.035; this.clockH.add(hh); const mm = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.13, 0.005), hm); mm.position.y = 0.058; this.clockM.add(mm);
    box(g, 1.46, 1.06, 0.05, std("#5a3a22", { roughness: 0.45 }), [BOARD_X, 1.55, z0 + 0.025]); const bd = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.96), new THREE.MeshStandardMaterial({ map: this.boardT.tex, roughness: 0.9 })); bd.position.set(BOARD_X, 1.55, z0 + 0.058); g.add(bd);
    box(g, 1.4, 0.03, 0.08, std("#5a3a22", { roughness: 0.45 }), [BOARD_X, 1.04, z0 + 0.07]);
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.06), std("#f4f4ee")); ch.rotation.z = Math.PI / 2; this.chalk.add(ch); this.chalk.visible = false; g.add(this.chalk);
    // waiting chairs + a side table under the windows, plants, the portrait on the end wall, a wheelchair, a bin
    for (const x of [-6.4, -5.8, -3.6, -3.0, 2.4, 3.0, 6.0]) at(g, mdl("chair"), [x, 0, z1 - 0.38], Math.PI);
    at(g, mdl("sidetable"), [-2.3, 0, z1 - 0.38]); at(g, mdl("clipboard"), [-2.3, 0.6, z1 - 0.4], 0.3); at(g, mdl("plant"), [-7.5, 0, z1 - 0.45]); at(g, mdl("plant"), [7.4, 0, z0 + 0.45]);
    at(g, mdl("fancy", 1.0), [x0 + 0.04, 1.95, 0], Math.PI / 2); at(g, mdl("frame1"), [-5.5, 1.85, z0 + 0.03]); at(g, mdl("frame2"), [5.6, 1.85, z0 + 0.03]); at(g, mdl("wheelchair"), [-6.2, 0, z0 + 0.6], 0.5); at(g, mdl("bin"), [6.5, 0, z0 + 0.3]);
    // a gentleman's pocket watch (one surgeon in the queue checks it)
    const wb = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.01, 28), std("#d8b048", { metalness: 0.9, roughness: 0.25 })); wb.rotation.x = Math.PI / 2; this.watch.add(wb);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.023, 28), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (c) => { c.fillStyle = "#fbf6e8"; c.beginPath(); c.arc(32, 32, 31, 0, 7); c.fill(); c.strokeStyle = "#222"; c.lineWidth = 3; c.beginPath(); c.moveTo(32, 32); c.lineTo(32, 10); c.moveTo(32, 32); c.lineTo(46, 36); c.stroke(); }) })); face.position.z = 0.0055; this.watch.add(face); this.watch.visible = false; g.add(this.watch);
  }
  private lights() {
    const g = this.root;
    const sun = new THREE.DirectionalLight("#ffd8a8", 2.6); const tgt = V(0, 0, 0); sun.position.copy(tgt).addScaledVector(this.sunDir, 22); sun.target.position.copy(tgt); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 4, far: 50 }); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4; g.add(sun, sun.target);
    g.add(new THREE.HemisphereLight("#ffe8c8", "#8a6a4a", 0.95));
    for (const x of [-5, -1.7, 1.7, 5]) { const lm = mdl("hlamp", 0.8); lm.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(lm); lm.position.set(x, CORR.h - bb.max.y, 0.2); g.add(lm);
      const l = new THREE.PointLight("#ffcc88", 1.6, 6, 1.4); l.position.set(x, CORR.h - 0.95, 0.2); g.add(l); this.lamps.push({ l, g: glow(g, "#ffd8a0", 0.5, [x, CORR.h - 0.92, 0.2], 0.6) }); }
  }
  update(t: number) {
    const d = this.o.doors ? this.o.doors(t) : [0.85, 0.85, 0, 0]; this.white.open(d[0], d[1]); this.greenD.open(d[2], d[3]); this.white.sway(t, 1); this.greenD.sway(t + 1, 0.3);
    this.lamps.forEach((w, i) => { const f = shim(t, i, 0.05); w.l.intensity = 1.6 * f; w.g.material.opacity = 0.6 * f; });
    const hrs = 10.2 + t / 3600; this.clockH.rotation.z = -((hrs % 12) / 12) * Math.PI * 2; this.clockM.rotation.z = -(hrs % 1) * Math.PI * 2;
    const n = this.o.tally ? this.o.tally(t) : 17; this.boardT.draw("b" + Math.floor(n * 10), (c, w, h) => this.drawBoard(c, w, h, n)); this.dust.update(t); this.dustW.update(t);
  }
  /** the slate board: "JADWAL OPERASI", two columns; tallies for the green room, none for the white one */
  private drawBoard(c: CanvasRenderingContext2D, w: number, h: number, n: number) {
    c.fillStyle = "#24302a"; c.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(255,255,255,${0.02 + 0.03 * hash(i)})`; c.fillRect(w * hash(i * 1.3), h * hash(i * 2.9), 30 * hash(i * 3.7), 2); }
    c.fillStyle = "#f2f0e6"; c.textAlign = "center"; c.font = "bold 84px Georgia"; c.fillText("JADWAL OPERASI", w / 2, 100); c.fillRect(60, 125, w - 120, 5); c.fillRect(w / 2 - 2, 150, 5, h - 190);
    c.font = "bold 62px Georgia"; c.fillStyle = "#f4f4ee"; c.fillText("RUANG 1", w / 4, 205); c.fillStyle = "#9ad8a0"; c.fillText("RUANG 2", (3 * w) / 4, 205); c.font = "italic 44px Georgia"; c.fillStyle = "#d8d8d0"; c.fillText("(putih)", w / 4, 255); c.fillStyle = "#9ad8a0"; c.fillText("(hijau)", (3 * w) / 4, 255);
    c.strokeStyle = "#f2f0e6"; c.lineWidth = 7; c.lineCap = "round"; const full = Math.floor(n), part = n - full;
    for (let i = 0; i < full + (part > 0 ? 1 : 0); i++) { const grp = Math.floor(i / 5), k = i % 5, gx = w / 2 + 60 + (grp % 3) * 140, gy = 300 + Math.floor(grp / 3) * 120, u = i < full ? 1 : part;
      c.beginPath(); if (k < 4) { c.moveTo(gx + k * 24, gy); c.lineTo(gx + k * 24 + 4, gy + 90 * u); } else { c.moveTo(gx - 12, gy + 70); c.lineTo(gx - 12 + 110 * u, gy + 70 - 60 * u); } c.stroke(); }
    c.font = "bold 120px Georgia"; c.fillStyle = "rgba(242,240,230,0.85)"; c.fillText("0", w / 4, 470);
  }
}

// =============================== AN OPERATING ROOM TODAY ===============================
export const MOD = { x0: -3.8, x1: 3.8, z0: -3.8, z1: 3.8, h: 3.0 };
export const M_TOP = 0.95;
export class Modern {
  root = new THREE.Group(); sunDir = V(0.2, 0.9, 0.3).normalize(); private vit = new LiveTex(512, 320); private lampMat: THREE.MeshBasicMaterial[] = []; private clockT = new LiveTex(256, 96);
  constructor() { const g = this.root; this.shell(); this.gear(); this.lights(); void g; }
  private shell() {
    const g = this.root, { x0, x1, z0, z1, h } = MOD, W = x1 - x0, D = z1 - z0;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ normalMap: pbr("concrete_floor_02", W / 3, D / 3).normalMap, normalScale: new THREE.Vector2(0.15, 0.15), color: "#a6c8bc", roughness: 0.3, envMapIntensity: 0.7 })); fl.receiveShadow = true; g.add(fl);
    const panel = canvasTex(512, 512, (c) => { c.fillStyle = "#f4f6f6"; c.fillRect(0, 0, 512, 512); c.strokeStyle = "rgba(120,130,135,0.35)"; c.lineWidth = 3; c.strokeRect(2, 2, 508, 508); });
    const wm = (L: number, col = "#ffffff") => new THREE.MeshStandardMaterial({ color: col, map: rep(panel, L / 1.2, h / 1.5), roughness: 0.35 });
    box(g, W, h, 0.1, wm(W, "#5aa898"), [0, h / 2, z0 - 0.05]); box(g, 0.1, h, D, wm(D), [x0 - 0.05, h / 2, 0]); box(g, 0.1, h, D, wm(D), [x1 + 0.05, h / 2, 0]); box(g, W, h, 0.1, wm(W), [0, h / 2, z1 + 0.05]);
    box(g, W, 0.12, 0.02, std("#6a8a84", { roughness: 0.4 }), [0, 0.06, z0 + 0.01]); // skirting
    const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), std("#f2f4f4", { roughness: 0.9 })); ce.position.y = h; g.add(ce);
    // laminar-flow ceiling over the table: a big glowing panel with a grille
    const lf = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.2).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.65, 1.7), toneMapped: false, map: canvasTex(256, 256, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#c8d0d4"; c.lineWidth = 2; for (let i = 0; i < 256; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.moveTo(0, i); c.lineTo(256, i); c.stroke(); } }) })); lf.position.set(0, h - 0.01, 0); lf.layers.set(NOINK); g.add(lf);
    // a sliding door with a window (+z wall), a digital clock over it, a glass cabinet + an x-ray viewer on the side wall
    box(g, 1.6, 2.2, 0.06, std("#d8e0e2", { roughness: 0.3, metalness: 0.2 }), [1.6, 1.1, z1 - 0.04]); box(g, 0.5, 0.6, 0.02, new THREE.MeshPhysicalMaterial({ color: "#b8d0d8", roughness: 0.05, transparent: true, opacity: 0.5 }), [1.6, 1.5, z1 - 0.08]);
    const ck = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.22), new THREE.MeshBasicMaterial({ map: this.clockT.tex, toneMapped: false })); ck.position.set(1.6, 2.5, z1 - 0.012); ck.rotation.y = Math.PI; g.add(ck); box(g, 0.66, 0.28, 0.03, std("#2a2e32"), [1.6, 2.5, z1 - 0.0]);
    box(g, 0.04, 1.8, 2.4, new THREE.MeshPhysicalMaterial({ color: "#d0e0e4", roughness: 0.05, transparent: true, opacity: 0.35 }), [x0 + 0.3, 1.2, -1.2]); box(g, 0.55, 1.9, 2.5, std("#e8eef0", { roughness: 0.3 }), [x0 + 0.28, 0.95, -1.2]);
    const xr = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.35, 1.4), toneMapped: false, map: canvasTex(256, 140, (c) => { c.fillStyle = "#e8f0f4"; c.fillRect(0, 0, 256, 140); c.fillStyle = "rgba(30,40,50,0.6)"; c.fillRect(20, 15, 100, 110); c.fillRect(136, 15, 100, 110); c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 3; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(70, 40 + k * 15, 30, 0.2, 2.9); c.stroke(); } }) }));
    xr.position.set(x1 - 0.06, 1.6, 0.8); xr.rotation.y = -Math.PI / 2; g.add(xr);
  }
  private gear() {
    const g = this.root, dark = std("#3a4046", { roughness: 0.4, metalness: 0.4 }), white = std("#eef2f2", { roughness: 0.3 }), steel = std("#c8ccd0", { metalness: 0.85, roughness: 0.2 }), blue = std("#3a7ab8", { roughness: 0.85 }), blueD = std("#2a5a90", { roughness: 0.85 });
    // the table: a column, a padded black top, the patient under blue drapes, a small iodine-orange field
    rbox(g, 0.6, 0.12, 0.5, 0.04, dark, [0, 0.06, 0]); cyl(g, 0.12, 0.72, dark, [0, 0.48, 0]); rbox(g, 2.0, 0.09, 0.55, 0.03, std("#1e2226", { roughness: 0.6 }), [0, M_TOP - 0.05, 0]);
    const body = shad(new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.1, 8, 20).rotateZ(Math.PI / 2), blue)); body.scale.set(1, 0.55, 1.3); body.position.set(0.12, M_TOP + 0.1, 0); g.add(body);
    for (const s of [-1, 1]) { const sk = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.5), blueD); sk.position.set(0.1, M_TOP - 0.18, s * 0.36); sk.rotation.y = s > 0 ? 0 : Math.PI; shad(sk); g.add(sk); }
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.55), new THREE.MeshStandardMaterial({ color: "#3a7ab8", roughness: 0.85, side: THREE.DoubleSide })); scr.position.set(-0.6, M_TOP + 0.3, 0); scr.rotation.y = Math.PI / 2; shad(scr); g.add(scr);
    const fld = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.16), new THREE.MeshStandardMaterial({ map: FIELD_T, roughness: 0.4, color: "#ffd0b0" })); fld.rotation.x = -Math.PI / 2; fld.position.set(0.18, M_TOP + 0.212, 0); g.add(fld);
    // the multi-lens lamps on arms from a ceiling hub (finding 5)
    const hub = new THREE.Group(); hub.position.set(0, MOD.h, 0); g.add(hub); cyl(hub, 0.12, 0.2, white, [0, -0.1, 0]);
    for (const [ax, az, ly] of [[0.55, 0.45, 2.15], [-0.45, -0.5, 2.2]] as [number, number, number][]) { const arm = box(g, 0.06, 0.06, Math.hypot(ax, az) + 0.1, white, [ax / 2, MOD.h - 0.3, az / 2]); arm.lookAt(V(ax, MOD.h - 0.3, az)); box(g, 0.05, MOD.h - 0.3 - ly - 0.1, 0.05, white, [ax, (MOD.h - 0.3 + ly + 0.1) / 2, az]);
      const H = new THREE.Group(); H.position.set(ax, ly, az); H.lookAt(V(0.15, 0.9, 0)); H.rotateX(-Math.PI / 2); g.add(H); const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.12, 40), white); H.add(shad(shell));
      const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.5), toneMapped: false }); this.lampMat.push(lm); for (let k = 0; k < 7; k++) { const r = k ? 0.2 : 0, a = (k * Math.PI) / 3; const le = new THREE.Mesh(new THREE.CircleGeometry(0.08, 24), lm); le.rotation.x = Math.PI / 2; le.position.set(r * Math.cos(a), -0.062, r * Math.sin(a)); le.layers.set(NOINK); H.add(le); }
      const sl = new THREE.SpotLight("#f4f8ff", 10, 4, 0.5, 0.8, 1.1); sl.position.copy(H.position); sl.target.position.set(0.15, M_TOP, 0); sl.castShadow = true; sl.shadow.mapSize.set(1024, 1024); sl.shadow.radius = 6; g.add(sl, sl.target); }
    // monitors on a boom, an anaesthesia machine with gas cylinders, an IV pole, instrument tables with blue drapes
    const mon = new THREE.Group(); mon.position.set(-1.3, 1.75, -1.0); mon.rotation.y = 0.7; g.add(mon); rbox(mon, 0.62, 0.42, 0.06, 0.02, dark, [0, 0, 0]); const vs = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.35), new THREE.MeshBasicMaterial({ map: this.vit.tex, toneMapped: false })); vs.position.z = 0.032; mon.add(vs); box(g, 0.05, 1.0, 0.05, white, [-1.3, 2.5, -1.0]);
    const am = new THREE.Group(); am.position.set(-1.6, 0, -0.2); am.rotation.y = 0.9; g.add(am); rbox(am, 0.7, 1.3, 0.55, 0.04, std("#dfe6e8", { roughness: 0.35 }), [0, 0.75, 0]); box(am, 0.5, 0.3, 0.02, dark, [0, 1.15, 0.28]); for (const [x, c] of [[-0.25, "#3a7ac8"], [0.25, "#f4f4f4"]] as [number, string][]) cyl(am, 0.07, 0.7, std(c, { roughness: 0.3, metalness: 0.3 }), [x, 0.35, -0.35], 20); for (let k = 0; k < 4; k++) box(am, 0.06, 0.12, 0.04, std(["#e8c83a", "#3ac85a", "#e8e8e8", "#3a7ac8"][k], { roughness: 0.3 }), [-0.2 + k * 0.13, 0.95, 0.29]);
    const iv = new THREE.Group(); iv.position.set(-0.9, 0, 0.9); g.add(iv); cyl(iv, 0.012, 2.0, steel, [0, 1.0, 0]); box(iv, 0.3, 0.02, 0.02, steel, [0, 2.0, 0]); rbox(iv, 0.14, 0.2, 0.05, 0.02, new THREE.MeshPhysicalMaterial({ color: "#e8f4f8", transparent: true, opacity: 0.7, roughness: 0.1 }), [0.1, 1.82, 0]);
    for (const [x, z, w, d] of [[1.5, 0.95, 0.7, 0.5], [2.4, -1.4, 1.2, 0.6]] as [number, number, number, number][]) { cyl(g, 0.02, 0.9, steel, [x, 0.45, z]); const top = rbox(g, w, 0.05, d, 0.01, std("#3a7ab8", { roughness: 0.85 }), [x, 0.93, z]); void top;
      instrumentTray(g, x - w / 2 + 0.26, 0.955, z, 0.1, ["scalpel", "forceps", "scissors", "clamp"]); lay(g, "syringe", x + w / 2 - 0.14, 0.955, z - 0.1, 0.5); lay(g, "clamp", x + w / 2 - 0.16, 0.955, z + 0.1, -0.3); }
    // on the drape beside the field: a clamp and scissors laid down, ready
    lay(g, "clamp", 0.57, M_TOP + 0.205, 0.09, 0.15); lay(g, "scissors", 0.59, M_TOP + 0.2, -0.08, -0.2);
    at(g, mdl("stool"), [2.0, 0, 1.8]); at(g, mdl("bin"), [3.2, 0, 2.6]);
  }
  private lights() { const g = this.root; g.add(new THREE.HemisphereLight("#f0f6f8", "#7a9a92", 1.2)); for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2], [0, 0]] as [number, number][]) { const l = new THREE.PointLight("#f4f8ff", 1.4, 7, 1.2); l.position.set(x, MOD.h - 0.3, z); g.add(l); } }
  update(t: number) {
    this.lampMat.forEach((m, i) => m.color.setScalar(2.4 * shim(t, i, 0.02)));
    const f = Math.floor(t * 15); this.vit.draw("v" + f, (c, w, h) => { c.fillStyle = "#06100c"; c.fillRect(0, 0, w, h); c.lineWidth = 4; for (const [y, col, amp] of [[70, "#3af07a", 40], [160, "#f0e03a", 18], [240, "#3ad8f0", 14]] as [number, string, number][]) { c.strokeStyle = col; c.beginPath(); for (let x = 0; x < 330; x += 3) { const ph = (x + t * 120) / 60, beat = ph % 4.2; const v = y === 70 ? (beat > 2 && beat < 2.4 ? -amp * Math.sin((beat - 2) * Math.PI / 0.4) * 2 : 0) : amp * Math.sin(ph * 1.6); c.lineTo(x + 10, y + v); } c.stroke(); }
      c.font = "bold 64px Arial"; c.fillStyle = "#3af07a"; c.fillText("72", 360, 95); c.fillStyle = "#f0e03a"; c.font = "bold 40px Arial"; c.fillText("120/80", 350, 180); c.fillStyle = "#3ad8f0"; c.font = "bold 48px Arial"; c.fillText("98%", 370, 260); });
    const m = 42 + Math.floor(t / 60); this.clockT.draw("c" + m, (c, w, h) => { c.fillStyle = "#0a0c0e"; c.fillRect(0, 0, w, h); c.fillStyle = "#ff4a3a"; c.font = "bold 72px Courier New"; c.textAlign = "center"; c.fillText("10:" + String(m).padStart(2, "0"), w / 2, 72); });
  }
}

// A detailed airliner built in code for "Pilot Tukang Banting" (replaces the low-poly downloaded jets).
// Same measurements as the old model, so every shot and effect point still fits. Model coordinates (metres):
//   nose toward +z (tip at z = +18), wings along x (span 33.6 m), y up, wheels standing on y = 0.
//   fuselage: round, radius 2.05, axis at y = 4.35, from the nose (z 18) to the tail cone tip (z -15.6)
//   main gear: two wheels per side at x = +/-2.6, z = 1.14 (Jet.GEAR); nose gear at z = 12.1
//   engines under the wings at x = +/-5.6; fin top at y 12.4
// Smooth shapes: lathe-style fuselage with a painted livery (windows, doors, a belly swoosh, cockpit glass), airfoil
// wings with winglets, round nacelles with fan blades and spinner, struts, doors, round tyres with hubs.
import * as THREE from "three";
import { canvasTex } from "../ketindihan2/sets";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
/** smooth normals across the lathe seam (no textures on lathes, so the uv can go) */
const smooth = (g: THREE.BufferGeometry) => { g.deleteAttribute("uv"); g.deleteAttribute("normal"); const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); return m; };

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const FUS = { yc: 4.35, R: 2.05, nose: 18, tail: -15.6 };
const Z0 = FUS.tail, Z1 = FUS.nose;
type Livery = { main: string; dark: string; light: string };
export const LIVERIES: Record<string, Livery> = { blue: { main: "#1d4fb8", dark: "#13317a", light: "#5a8ae0" }, teal: { main: "#0f7a86", dark: "#0a4c56", light: "#4cb4bc" } };

/** fuselage shape: top and bottom heights at station z (circle sections between them) */
const section = (z: number): [number, number] => {
  const { yc, R } = FUS;
  if (z > 13) { const s = (z - 13) / (Z1 - 13); const k = Math.pow(Math.max(0, 1 - s * s), 0.5); const top = yc + R * (0.25 + 0.75 * Math.pow(Math.max(0, 1 - Math.pow(s, 1.6)), 0.55)), bot = yc - R * (0.25 + 0.75 * Math.pow(Math.max(0, 1 - Math.pow(s, 2.4)), 0.5));
    const mid = (top + bot) / 2 - 0.35 * s * s, h = (top - bot) / 2; return [mid + h * (0.02 + 0.98 * k), mid - h * (0.02 + 0.98 * k)]; }
  if (z < -6) { const s = Math.min(1, (-6 - z) / (-6 - Z0)); return [yc + R - 0.75 * Math.pow(s, 2.2), yc - R + (R * 2 - 0.9) * Math.pow(s, 1.5)]; }
  return [yc + R, yc - R];
};
/** the livery, painted in (length, around) space: u = (z - tail) / length, v = angle / 2pi from the top over the +x side */
const liveryTex = (L: Livery) => {
  const W = 4096, H = 2048, t = canvasTex(W, H, (g) => {
    g.fillStyle = "#f4f6f8"; g.fillRect(0, 0, W, H);
    const X = (z: number) => ((z - Z0) / (Z1 - Z0)) * W, Y = (a: number) => (a / 360) * H; // a: degrees from the top
    // belly swoosh: blue from the bottom up to angle phi(z) on both sides; rises to cover the whole tail cone
    g.fillStyle = L.main; g.beginPath(); const N = 200; for (let i = 0; i <= N; i++) { const z = Z0 + (i / N) * (Z1 - Z0), s = Math.min(1, Math.max(0, (2 - z) / 13)); const phi = 54 + 126 * Math.pow(s, 1.7); const y = Y(180 - phi); if (i) g.lineTo(X(z), y); else g.moveTo(X(z), y); }
    for (let i = N; i >= 0; i--) { const z = Z0 + (i / N) * (Z1 - Z0), s = Math.min(1, Math.max(0, (2 - z) / 13)); const phi = 54 + 126 * Math.pow(s, 1.7); g.lineTo(X(z), Y(180 + phi)); } g.closePath(); g.fill();
    // a thin light line above the swoosh
    g.strokeStyle = L.light; g.lineWidth = 10; for (const sg of [-1, 1]) { g.beginPath(); for (let i = 0; i <= N; i++) { const z = Z0 + (i / N) * (Z1 - Z0), s = Math.min(1, Math.max(0, (2 - z) / 13)); const phi = 54 + 126 * Math.pow(s, 1.7) + 4; const y = Y(180 - sg * phi); if (i) g.lineTo(X(z), y); else g.moveTo(X(z), y); } g.stroke(); }
    // belly: a touch darker
    g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, Y(160), W, Y(40));
    // windows (both sides): rounded dark glass with a soft sky reflection
    const win = (z: number, a: number) => { const x = X(z), y = Y(a), w = 26, h = 40; const gr = g.createLinearGradient(0, y - h / 2, 0, y + h / 2); gr.addColorStop(0, "#5e7088"); gr.addColorStop(0.5, "#1c2430"); gr.addColorStop(1, "#0e1218"); g.fillStyle = gr; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 11); g.fill(); g.strokeStyle = "rgba(120,126,134,0.8)"; g.lineWidth = 3; g.stroke(); };
    for (let z = -7.6; z < 10.6; z += 0.53) { if (Math.abs(z - 2.35) < 0.4) continue; for (const a of [80, 280]) win(z, a); }
    // doors: outlines + handles (front, over-wing exits, rear)
    const door = (z: number, a: number, w: number, h: number) => { const x = X(z), y = Y(a); g.strokeStyle = "rgba(60,66,76,0.85)"; g.lineWidth = 4; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 16); g.stroke(); g.fillStyle = "rgba(60,66,76,0.6)"; g.fillRect(x - 10, y - 4, 20, 8); };
    for (const a of [86, 274]) { door(12.2, a, 92, 190); door(-9.2, a, 92, 190); door(2.35, a, 60, 110); }
    // panel lines (faint)
    g.strokeStyle = "rgba(90,96,106,0.22)"; g.lineWidth = 2; for (let z = -14; z < 16; z += 1.6) { g.beginPath(); g.moveTo(X(z), 0); g.lineTo(X(z), H); g.stroke(); } for (const a of [40, 120, 240, 320]) { g.beginPath(); g.moveTo(0, Y(a)); g.lineTo(W, Y(a)); g.stroke(); }
    // cockpit windows: dark tinted glass in a frame, both sides + the two front panes
    g.fillStyle = "#121820"; for (const sg of [1, -1]) { const pane = (z0: number, z1: number, a0: number, a1: number, sl = 0) => { g.beginPath(); g.moveTo(X(z0), Y(180 + sg * (180 - a0))); g.lineTo(X(z1), Y(180 + sg * (180 - a0 - sl))); g.lineTo(X(z1), Y(180 + sg * (180 - a1 + sl * 0.3))); g.lineTo(X(z0), Y(180 + sg * (180 - a1))); g.closePath(); g.fill(); };
      pane(15.0, 15.75, 54, 74, 3); pane(15.85, 16.55, 46, 70, 6); pane(16.65, 17.35, 16, 58, 10); }
    g.strokeStyle = "rgba(200,206,214,0.5)"; g.lineWidth = 3; for (const z of [15.8, 16.6]) { g.beginPath(); g.moveTo(X(z), Y(14)); g.lineTo(X(z), Y(80)); g.moveTo(X(z), Y(346)); g.lineTo(X(z), Y(280)); g.stroke(); }
    // radome seam
    g.strokeStyle = "rgba(70,76,86,0.5)"; g.lineWidth = 4; g.beginPath(); g.moveTo(X(17.45), 0); g.lineTo(X(17.45), H); g.stroke();
  });
  t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 16; t.colorSpace = THREE.SRGBColorSpace; return t;
};
const fuselageGeo = () => {
  const N = 96, zs: number[] = []; for (let z = Z0; z < -6; z += 0.4) zs.push(z); for (let z = -6; z < 13; z += 1) zs.push(z); for (let z = 13; z < Z1 - 0.02; z += 0.12) zs.push(z); zs.push(Z1 - 0.005);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  zs.forEach((z) => { const [top, bot] = section(z), yc = (top + bot) / 2, ry = (top - bot) / 2, rx = Math.min(FUS.R, ry * (z > 13 ? 1.0 : 1.02)) * (z < -6 ? 1.0 : 1);
    for (let j = 0; j <= N; j++) { const a = (j / N) * Math.PI * 2; pos.push(rx * Math.sin(a), yc + ry * Math.cos(a), z); uv.push((z - Z0) / (Z1 - Z0), j / N); } });
  for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < zs.length; i++) { const a = i * (N + 1), b = a + N, v = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } return g;
};
/** NACA 4-digit thickness (fraction of chord) */
const naca = (x: number, t: number) => 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
type Station = { le: THREE.Vector3; chord: THREE.Vector3; up: THREE.Vector3; t: number };
/** a lifting surface through stations (leading edge point, chord vector LE->TE, thickness direction, thickness ratio) */
const surfGeo = (st: Station[], M = 28, capEnd = true) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []; const ring = 2 * M;
  st.forEach((s, i) => { for (let k = 0; k < ring; k++) { const up = k < M, q = up ? k / M : (k - M) / M; const x = up ? (1 + Math.cos(Math.PI * q)) / 2 : (1 - Math.cos(Math.PI * q)) / 2; const y = (up ? 1 : -1) * naca(Math.max(0, x), s.t) * s.chord.length() + (up ? 0.012 : 0.004) * s.chord.length() * Math.sin(Math.PI * x);
    const p = s.le.clone().addScaledVector(s.chord, x).addScaledVector(s.up, y); pos.push(p.x, p.y, p.z); uv.push(x, i / (st.length - 1)); } });
  for (let i = 0; i < st.length - 1; i++) for (let k = 0; k < ring; k++) { const a = i * ring + k, b = i * ring + ((k + 1) % ring), c = a + ring, d = b + ring; idx.push(a, c, b, b, c, d); }
  if (capEnd) { const base = (st.length - 1) * ring; for (let k = 1; k < M - 1; k++) { idx.push(base + k, base + ring - k, base + k + 1); idx.push(base + k + 1, base + ring - k, base + ring - k - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const lathe = (pts: [number, number][], seg = 48) => smooth(new THREE.LatheGeometry(pts.map(([r, a]) => new THREE.Vector2(r, a)), seg).rotateX(Math.PI / 2)); // axis along +z (a -> z)
const wingT = canvasTex(1024, 512, (g) => { g.fillStyle = "#d4d8de"; g.fillRect(0, 0, 1024, 512); g.strokeStyle = "rgba(80,86,96,0.35)"; g.lineWidth = 2; for (let x = 0; x < 1024; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); } for (let y = 0; y < 512; y += 96) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.fillStyle = "rgba(60,64,70,0.25)"; g.fillRect(760, 0, 4, 512); g.fillRect(880, 0, 3, 512); /* flap + aileron hinge lines (u = chord) */ g.fillStyle = "rgba(150,154,160,0.6)"; g.fillRect(0, 0, 60, 512); /* leading edge (bare metal) */ });
wingT.colorSpace = THREE.SRGBColorSpace; wingT.anisotropy = 8;
const finTex = (L: Livery) => { const t = canvasTex(1024, 1024, (g) => { g.fillStyle = L.main; g.fillRect(0, 0, 1024, 1024); g.fillStyle = L.dark; g.fillRect(0, 0, 1024, 140);
  // a generic white bird/swoosh logo, centred on the fin (u = chord 0..1 -> x, v = span 0..1 -> y)
  g.save(); g.translate(470, 560); g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(-200, 120); g.bezierCurveTo(-60, -40, 120, -120, 260, -260); g.bezierCurveTo(140, -60, 20, 60, -120, 150); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(-150, 200); g.bezierCurveTo(-20, 120, 140, 40, 300, -60); g.bezierCurveTo(150, 90, 20, 170, -100, 230); g.closePath(); g.fill(); g.restore();
  g.fillStyle = "rgba(0,0,0,0.2)"; g.fillRect(760, 0, 4, 1024); /* rudder hinge */ });
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

type Built = { g: THREE.Group; wheels: { p: THREE.Object3D; main: boolean; r: number }[]; fans: THREE.Object3D[] };
const cache = new Map<string, { fus: THREE.BufferGeometry; liv: THREE.Texture; fin: THREE.Texture }>();
let shared: { wing: THREE.BufferGeometry[]; fin: THREE.BufferGeometry; stab: THREE.BufferGeometry[]; nac: THREE.BufferGeometry; spin: THREE.BufferGeometry; core: THREE.BufferGeometry; blades: THREE.BufferGeometry; tyreM: THREE.BufferGeometry; tyreN: THREE.BufferGeometry; hubM: THREE.BufferGeometry; hubN: THREE.BufferGeometry } | null = null;
const buildShared = () => {
  // wings: root (x 1.6) -> kink (x 6.4) -> tip (x 16.8); 25 deg sweep on the leading edge, 5 deg dihedral; winglet
  const st = (x: number, s: number, ch: number, t: number) => { const dih = Math.tan((5 * Math.PI) / 180), le = V(s * x, 2.9 + (x - 1.6) * dih, 4.0 - (x - 1.6) * Math.tan((25 * Math.PI) / 180)); return { le, chord: V(0, 0, -ch), up: V(-s * dih * 0, 1, 0), t } as Station; };
  const wing = [-1, 1].map((s) => { const a = [st(1.6, s, 6.6, 0.15), st(6.4, s, 4.0, 0.13), st(16.6, s, 1.5, 0.1)]; const tip = a[2]; a.push({ le: tip.le.clone().add(V(s * 0.25, 0.35, -0.3)), chord: V(0, 0, -1.25), up: V(-s, 0.3, 0).normalize(), t: 0.1 }, { le: tip.le.clone().add(V(s * 0.45, 2.3, -1.3)), chord: V(0, 0, -0.55), up: V(-s, 0.05, 0).normalize(), t: 0.09 });
    // winglet stations: thickness turned sideways (the surface stands up)
    a[3].up = V(s * 0.6, 1, 0).normalize(); a[4].up = V(1, 0, 0); const g = surfGeo(a); return s > 0 ? g : g; });
  const fin = surfGeo([{ le: V(0, 6.0, -7.4), chord: V(0, 0, -6.6), up: V(1, 0, 0), t: 0.12 }, { le: V(0, 12.4, -13.9), chord: V(0, 0, -2.3), up: V(1, 0, 0), t: 0.1 }]);
  const stab = [-1, 1].map((s) => surfGeo([{ le: V(s * 0.4, 5.55, -11.2), chord: V(0, 0, -3.4), up: V(0, 1, 0), t: 0.1 }, { le: V(s * 6.7, 6.25, -14.3), chord: V(0, 0, -1.2), up: V(0, 1, 0), t: 0.09 }]));
  // nacelle (inlet lip at z 3.9 relative to the engine centre; long fan cowl; core + exhaust cone)
  const nac = lathe([[0.86, 3.2], [0.88, 3.75], [0.95, 3.95], [1.02, 3.92], [1.08, 3.6], [1.1, 2.8], [1.06, 1.2], [0.92, 0.0], [0.84, -0.2], [0.78, -0.25]], 56);
  const core = lathe([[0.001, -1.6], [0.25, -1.3], [0.5, -0.9], [0.66, -0.4], [0.7, 0.2], [0.66, 0.4]], 40);
  const spin = lathe([[0.001, 3.55], [0.12, 3.45], [0.25, 3.2], [0.3, 3.0], [0.3, 2.95]], 32);
  const bl: THREE.BufferGeometry[] = []; for (let i = 0; i < 22; i++) { const b = new THREE.BoxGeometry(0.035, 0.56, 0.22).translate(0, 0.58, 0); b.rotateY(0.55); b.rotateZ((i / 22) * Math.PI * 2); bl.push(b); }
  const blades = mergeGeos(bl).translate(0, 0, 3.0);
  // tyres: rounded rubber section turned about x; hubs: a dished disc
  const tyre = (R: number, w: number) => { const r0 = R * 0.62, pts: [number, number][] = []; for (let i = 0; i <= 20; i++) { const a = -Math.PI / 2 + (i / 20) * Math.PI; pts.push([r0 + (R - r0) * (0.55 + 0.45 * Math.cos(a)) + 0.0, (w / 2) * Math.sin(a) * (0.9 + 0.1 * Math.cos(a))]); } pts.unshift([r0, -w * 0.45]); pts.push([r0, w * 0.45]); return smooth(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 48).rotateZ(Math.PI / 2)); };
  const hub = (R: number, w: number) => { const r0 = R * 0.63; return smooth(new THREE.LatheGeometry([[0.001, w * 0.32], [r0 * 0.25, w * 0.34], [r0 * 0.3, w * 0.3], [r0 * 0.85, w * 0.36], [r0, w * 0.42], [r0, -w * 0.42], [0.001, -w * 0.3]].map(([a, b]) => new THREE.Vector2(a, b)), 36).rotateZ(Math.PI / 2)); };
  shared = { wing, fin, stab, nac, spin, core, blades, tyreM: tyre(0.575, 0.36), tyreN: tyre(0.38, 0.24), hubM: hub(0.575, 0.36), hubN: hub(0.38, 0.24) };
  return shared;
};
const mergeGeos = (gs: THREE.BufferGeometry[]) => { const pos: number[] = [], nor: number[] = [], idx: number[] = []; let off = 0; for (const g0 of gs) { const g = g0.index ? g0 : g0; const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); } const ix = g.index!; for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + off); off += p.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g; };

const M = {
  wing: new THREE.MeshStandardMaterial({ map: wingT, roughness: 0.42, metalness: 0.3 }),
  white: new THREE.MeshPhysicalMaterial({ color: "#f2f4f6", roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.14 }),
  metal: new THREE.MeshStandardMaterial({ color: "#a8adb4", roughness: 0.3, metalness: 0.85 }),
  dark: new THREE.MeshStandardMaterial({ color: "#1e2126", roughness: 0.5, metalness: 0.4 }),
  blade: new THREE.MeshStandardMaterial({ color: "#7a8088", roughness: 0.32, metalness: 0.9 }),
  rubber: new THREE.MeshStandardMaterial({ color: "#1a1a1c", roughness: 0.9 }),
  hub: new THREE.MeshStandardMaterial({ color: "#a6abb2", roughness: 0.42, metalness: 0.35 }),
  chrome: new THREE.MeshStandardMaterial({ color: "#d8dce2", roughness: 0.12, metalness: 1 }),
  gear: new THREE.MeshStandardMaterial({ color: "#9a9ea4", roughness: 0.5, metalness: 0.5 }),
  fairing: new THREE.MeshPhysicalMaterial({ color: "#d6dade", roughness: 0.4, clearcoat: 0.4 }),
};
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p?: THREE.Vector3) => { m.side = THREE.DoubleSide; const o = new THREE.Mesh(g, m); if (p) o.position.copy(p); o.castShadow = o.receiveShadow = true; return o; };

/** a new airliner group (model coordinates as above); `livery` picks the colours */
export const airliner = (livery: keyof typeof LIVERIES = "blue"): Built => {
  const S = shared ?? buildShared(); let c = cache.get(livery); if (!c) { c = { fus: fuselageGeo(), liv: liveryTex(LIVERIES[livery]), fin: finTex(LIVERIES[livery]) }; cache.set(livery, c); }
  const g = new THREE.Group(); const L = LIVERIES[livery];
  const paint = new THREE.MeshPhysicalMaterial({ map: c.liv, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12 });
  g.add(mesh(c.fus, paint));
  // nose cap + tail-cone APU exhaust
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 20).rotateX(Math.PI / 2), M.dark, V(0, section(Z0 + 0.1)[0] * 0.5 + section(Z0 + 0.1)[1] * 0.5, Z0 - 0.05)));
  S.wing.forEach((w) => g.add(mesh(w, M.wing)));
  g.add(mesh(S.fin, new THREE.MeshPhysicalMaterial({ map: c.fin, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.15 })));
  S.stab.forEach((w) => g.add(mesh(w, M.wing)));
  // belly fairing (wing-to-body), flap-track canoes
  const bf = mesh(new THREE.SphereGeometry(1, 40, 20), M.fairing, V(0, 2.75, 0.9)); bf.scale.set(2.35, 0.75, 5.6); g.add(bf);
  for (const s of [-1, 1]) for (const x of [4.2, 8.2, 12.0]) { const z = 4.0 - (x - 1.6) * 0.466, ch = x < 6.4 ? 6.6 - (x - 1.6) * 0.54 : 4.0 - (x - 6.4) * 0.245; const y = 2.9 + (x - 1.6) * 0.0875;
    const cn = mesh(new THREE.SphereGeometry(1, 20, 10), M.fairing, V(s * x, y - 0.3, z - ch * 0.95)); cn.scale.set(0.16, 0.24, ch * 0.4); g.add(cn); }
  // engines: nacelle, fan + spinner (spins), core, pylon
  const fans: THREE.Object3D[] = [];
  for (const s of [-1, 1]) { const E = new THREE.Group(); E.position.set(s * 5.6, 2.35, 2.7); g.add(E);
    const nm = new THREE.MeshPhysicalMaterial({ color: "#f0f2f4", roughness: 0.3, clearcoat: 0.7 }); E.add(mesh(S.nac, nm)); const band = mesh(new THREE.CylinderGeometry(1.104, 1.104, 0.5, 56, 1, true).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: L.main, roughness: 0.32, clearcoat: 0.7 }), V(0, 0, 2.4)); E.add(band);
    const inner = mesh(new THREE.CylinderGeometry(0.86, 0.86, 1.2, 48, 1, true).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#2a2d32", roughness: 0.6 }), V(0, 0, 3.0)); E.add(inner);
    const fan = new THREE.Group(); fan.position.z = 0; fan.add(mesh(S.blades, M.blade)); fan.add(mesh(S.spin, M.chrome)); E.add(fan); fans.push(fan);
    E.add(mesh(new THREE.CircleGeometry(0.85, 40).translate(0, 0, 2.88), new THREE.MeshStandardMaterial({ color: "#101114", roughness: 0.8 })));
    E.add(mesh(S.core, M.metal)); E.add(mesh(new THREE.CircleGeometry(0.78, 40).rotateY(Math.PI).translate(0, 0, -0.24), M.dark));
    const py = mesh(new THREE.BoxGeometry(0.34, 0.9, 3.6), M.white, V(0, 1.2, 1.3)); py.rotation.x = -0.08; E.add(py); }
  // main gear: oleo leg (chrome lower), side brace, axle, 2 wheels; doors
  const wheels: Built["wheels"] = [];
  const wheel = (x: number, y: number, z: number, main: boolean) => { const p = tyreGroup(main); p.position.set(x, y, z); g.add(p); wheels.push({ p, main, r: main ? 0.575 : 0.38 }); };
  for (const s of [-1, 1]) { const x = s * 2.6, z = 1.14;
    g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.7, 18), M.gear, V(x, 2.15, z))); g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 18), M.chrome, V(x, 1.05, z)));
    const br = mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 10), M.gear, V(s * 1.95, 2.25, z + 0.1)); br.rotation.z = s * 0.85; g.add(br);
    g.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.95, 12).rotateZ(Math.PI / 2), M.gear, V(x, 0.575, z)));
    const dr = mesh(new THREE.BoxGeometry(0.04, 1.6, 0.95), M.fairing, V(x + s * 0.24, 2.25, z)); dr.rotation.z = s * 0.05; g.add(dr);
    for (const o of [-0.4, 0.4]) wheel(x + o, 0.575, z, true); }
  // nose gear
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.3, 16), M.gear, V(0, 1.75, 12.1))); g.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.9, 16), M.chrome, V(0, 0.75, 12.1)));
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 10).rotateZ(Math.PI / 2), M.gear, V(0, 0.38, 12.1)));
  for (const s of [-1, 1]) { g.add(mesh(new THREE.BoxGeometry(0.03, 0.8, 1.3), M.fairing, V(s * 0.5, 1.95, 12.0))); wheel(s * 0.2, 0.38, 12.1, false); }
  // antennas, pitot probes, beacon housings
  for (const [z, top] of [[8, 1], [-2, 1], [4, 0], [-5, 0]] as [number, number][]) { const [t, b] = section(z); const a = mesh(new THREE.BoxGeometry(0.04, 0.32, 0.3), M.dark, V(0, top ? t + 0.14 : b - 0.14, z)); a.rotation.x = top ? -0.4 : 0.4; g.add(a); }
  { const [t, b] = section(15.9), rx = (t - b) / 2; for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.24, 6).rotateZ(Math.PI / 2), M.chrome, V(s * (rx + 0.06), (t + b) / 2 - 0.3, 15.9))); }
  return { g, wheels, fans };
};

/** the main tyre's sidewall: raised lettering around the rim, a fine radial texture (white = raised rubber) */
let sideT: THREE.Texture | null = null;
const sidewallT = () => (sideT ??= canvasTex(1024, 1024, (g) => { const c = 512; g.fillStyle = "#1c1c1e"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 720; i++) { const a = (i / 720) * Math.PI * 2, v = 26 + 10 * Math.sin(i * 7.3) * Math.sin(i * 1.1); g.strokeStyle = `rgb(${v | 0},${v | 0},${(v + 2) | 0})`; g.lineWidth = 2; g.beginPath(); g.moveTo(c + Math.cos(a) * 330, c + Math.sin(a) * 330); g.lineTo(c + Math.cos(a) * 500, c + Math.sin(a) * 500); g.stroke(); }
  g.strokeStyle = "#2c2c30"; g.lineWidth = 6; for (const r of [338, 470, 500]) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
  const arcText = (txt: string, r: number, a0: number, size: number) => { g.font = `bold ${size}px Arial, sans-serif`; g.fillStyle = "#3a3a3e"; let a = a0; for (const ch of txt) { const w = g.measureText(ch).width; a += w / 2 / r; g.save(); g.translate(c + Math.cos(a) * r, c + Math.sin(a) * r); g.rotate(a + Math.PI / 2); g.fillText(ch, -w / 2, 0); g.restore(); a += w / 2 / r + 0.004; } };
  arcText("AIRCRAFT RADIAL  46x17R20  30 PR  TUBELESS", 420, -Math.PI * 0.95, 40); arcText("DO NOT OVERINFLATE  •  225 MPH", 420, Math.PI * 0.12, 34);
}));
/** one wheel (tyre + hub + bolts), axle along x, centred at the origin; `grooves` adds the tread grooves for close-ups */
export const tyreGroup = (main = true, grooves = false) => {
  const S = shared ?? buildShared(), p = new THREE.Group(), R = main ? 0.575 : 0.38, w = main ? 0.36 : 0.24;
  p.add(mesh(main ? S.tyreM : S.tyreN, grooves || main ? new THREE.MeshStandardMaterial({ color: "#262628", roughness: 0.72 }) : M.rubber)); p.add(mesh(main ? S.hubM : S.hubN, grooves ? new THREE.MeshStandardMaterial({ color: "#b4b8be", roughness: 0.45, metalness: 0.3 }) : M.hub));
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, rr = R * 0.3, b = mesh(new THREE.CylinderGeometry(0.018, 0.018, w * 0.72, 6).rotateZ(Math.PI / 2), M.chrome, V(0, Math.cos(a) * rr, Math.sin(a) * rr)); b.castShadow = false; p.add(b); }
  if (main) { const sm = new THREE.MeshStandardMaterial({ map: sidewallT(), roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); for (const sd of [-1, 1]) { const r = new THREE.Mesh(new THREE.RingGeometry(R * 0.62, R * 0.97, 64, 1), sm); const uv = r.geometry.attributes.uv as THREE.BufferAttribute, P = r.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + P.getX(i) / (2 * R * 0.98), 0.5 + P.getY(i) / (2 * R * 0.98)); r.rotation.y = sd * Math.PI / 2; r.position.x = sd * (w / 2 + 0.003); r.castShadow = false; p.add(r); } }
  if (grooves || main) { const gm = new THREE.MeshStandardMaterial({ color: "#0c0c0d", roughness: 1 }); for (const o of [-0.1, -0.035, 0.035, 0.1]) { const t = mesh(new THREE.TorusGeometry(R - 0.004, 0.009, 6, 96).rotateY(Math.PI / 2), gm, V(o * (w / 0.36), 0, 0)); t.castShadow = false; p.add(t); } }
  return p;
};

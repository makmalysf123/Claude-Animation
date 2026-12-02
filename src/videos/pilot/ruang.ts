// Rooms for "Pilot Tukang Banting", each built at the origin facing -z (bandara.ts moves the airport around them):
//   cabin    passenger cabin of the airliner: 14 rows of 3+3 seats, aisle on x = 0, front (cockpit) at -z. Windows are
//            real holes, so the airport rushes past outside.
//   cockpit  two pilot seats at x = -/+0.55, z = 0, under an egg-shaped nose shell with real window holes; rain drops on
//            the windscreen and two wipers (drawn per frame, a pure function of time)
//   office   the chief pilot's office on the terminal's upper floor; the window wall (local -z) looks at the apron
//   counter  the check-in hall: three counters along z = -2.4, the queue lane in front, a glass wall on the left (-x)
import * as THREE from "three";
import { canvasTex, LiveTex } from "../ketindihan2/sets";
import { fbm, rnd, seedRnd } from "../../lib/world2/textures";
import { hash } from "../../lib/acting";
import { mdl, recolor } from "./models";
import { cabinDetail, cockpitDetail } from "./detail";
import { airliner } from "./jet3d";
import { photoMat } from "./photo";
import { pbr } from "./models";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Room = "cabin" | "cockpit" | "office" | "counter" | "none";
export type RoomKit = { g: THREE.Group; tick: (t: number, cam: THREE.Camera) => void; inside?: (x: number, y: number, z: number) => boolean; wipe?: (t: number) => void; screen?: LiveTex; tablet?: LiveTex };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type V3 = [number, number, number];
const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const rep = (t: THREE.Texture, u: number, v: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(u, v); c.needsUpdate = true; return c; };
const box = (w: number, h: number, d: number, m: THREE.Material, p: V3, shadow = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(...p); o.castShadow = shadow; o.receiveShadow = true; return o; };
/** a 2D profile (x, y points) swept along z from z0 to z1; u runs along z (metres / uLen), v along the profile (0..1) */
const sweep = (prof: [number, number][], z0: number, z1: number, uLen: number) => {
  const n = prof.length, pos: number[] = [], uv: number[] = [], idx: number[] = []; let L = 0; const acc = [0]; for (let i = 1; i < n; i++) { L += Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]); acc.push(L); }
  for (const z of [z0, z1]) for (let i = 0; i < n; i++) { pos.push(prof[i][0], prof[i][1], z); uv.push((z - z0) / uLen, acc[i] / L); }
  for (let i = 0; i < n - 1; i++) { const a = i, b = i + 1, c = n + i, d = n + i + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const glow = (g: THREE.Group, col: string, s: number, p: V3, T: THREE.Texture) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.scale.setScalar(s); sp.position.set(...p); g.add(sp); return sp; };
const glowT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });

// ======================================================================================================
// CABIN
export const ROW0 = 1.2, PITCH = 0.81, ROWS = 14, SEAT_X = [-1.38, -0.92, -0.46, 0.46, 0.92, 1.38], SEAT_Y = 0.46;
export const rowZ = (i: number) => ROW0 + i * PITCH;
const FC = 1.05, FR = 2.0; // fuselage circle centre height and radius
const phi0 = Math.asin((0.04 - FC) / FR), phi1 = Math.asin((1.74 - FC) / FR);
const wallProf = (s: number): [number, number][] => { const out: [number, number][] = []; for (let i = 0; i <= 16; i++) { const p = phi0 + (phi1 - phi0) * (i / 16); out.push([s * FR * Math.cos(p), FC + FR * Math.sin(p)]); } return s > 0 ? out : out; };
const WIN_V = (2 * (Math.asin((1.12 - FC) / FR) - phi0)) / (2 * (phi1 - phi0)); // window centre along the wall profile
/** cabin side wall, one row long: warm white panels, a grey dado below, a rounded window HOLE with a bezel */
const cabinWallT = (() => canvasTex(256, 512, (g) => {
  for (let y = 0; y < 512; y += 2) for (let x = 0; x < 256; x += 2) { const n = fbm(x, y, 256, 6, 3); const v = 236 + 8 * n; g.fillStyle = `rgb(${v | 0},${(v - 2) | 0},${(v - 8) | 0})`; g.fillRect(x, y, 2, 2); }
  const dy = (1 - 0.32) * 512; g.fillStyle = "#8a8e96"; g.fillRect(0, dy, 256, 512 - dy); g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, dy, 256, 6); // dado
  g.fillStyle = "rgba(120,110,100,0.35)"; g.fillRect(0, 0, 3, 512); // panel seam
  const cy = (1 - WIN_V) * 512, w = 86, h = 104; const rr = (x: number, y: number, W: number, H: number, r: number) => { g.beginPath(); g.roundRect(x - W / 2, y - H / 2, W, H, r); };
  rr(128, cy, w + 46, h + 50, 40); const gr = g.createRadialGradient(128, cy, 20, 128, cy, 90); gr.addColorStop(0, "#d8d4cc"); gr.addColorStop(1, "#f2efe8"); g.fillStyle = gr; g.fill(); // bezel
  g.strokeStyle = "rgba(90,84,76,0.5)"; g.lineWidth = 3; g.stroke(); rr(128, cy, w + 14, h + 14, 34); g.fillStyle = "#c8c4bc"; g.fill(); g.fillStyle = "#4a4e56"; rr(128, cy - h / 2 - 2, w + 4, 16, 6); g.fill(); // shade lip
  g.globalCompositeOperation = "destination-out"; rr(128, cy, w, h, 32); g.fill(); g.globalCompositeOperation = "source-over";
}))();
const carpetT = (() => { const t = canvasTex(512, 512, (g) => { for (let y = 0; y < 512; y += 2) for (let x = 0; x < 512; x += 2) { const n = fbm(x, y, 512, 40, 3), m = (Math.floor(x / 32) + Math.floor(y / 32)) % 2; const v = 0.8 + 0.2 * n + 0.04 * m; g.fillStyle = `rgb(${(40 * v) | 0},${(52 * v) | 0},${(92 * v) | 0})`; g.fillRect(x, y, 2, 2); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
const binT = (() => canvasTex(512, 128, (g) => { g.fillStyle = "#eeebe4"; g.fillRect(0, 0, 512, 128); g.fillStyle = "#c4c0b8"; g.fillRect(0, 0, 512, 22); /* underside (PSU) */ for (let x = 30; x < 512; x += 128) { g.fillStyle = "#fff8d8"; g.beginPath(); g.arc(x, 11, 5, 0, 7); g.fill(); g.fillStyle = "#6a6e76"; g.beginPath(); g.arc(x + 22, 11, 4, 0, 7); g.fill(); }
  g.fillStyle = "rgba(100,96,90,0.55)"; g.fillRect(0, 22, 512, 2); g.fillRect(254, 22, 4, 106); g.fillStyle = "#b8b4ac"; for (const x of [120, 376]) { g.beginPath(); g.roundRect(x, 64, 30, 12, 5); g.fill(); } }))();
const bulkT = (rear: boolean) => canvasTex(512, 512, (g) => { g.fillStyle = "#e8e4dc"; g.fillRect(0, 0, 512, 512); g.fillStyle = "#8a8e96"; g.fillRect(0, 420, 512, 92);
  if (rear) { g.fillStyle = "#d8d2c6"; g.fillRect(70, 120, 150, 300); g.fillRect(292, 120, 150, 300); g.strokeStyle = "#9a948a"; g.lineWidth = 4; g.strokeRect(70, 120, 150, 300); g.strokeRect(292, 120, 150, 300); g.fillStyle = "#3a8a4a"; g.fillRect(118, 140, 54, 22); g.fillStyle = "#fff"; g.font = "bold 16px Arial"; g.fillText("WC", 132, 157); g.fillStyle = "#555"; g.fillRect(200, 250, 8, 40); g.fillRect(304, 250, 8, 40); }
  else { g.fillStyle = "#d4ccbe"; g.fillRect(186, 110, 140, 310); g.strokeStyle = "#8a8478"; g.lineWidth = 4; g.strokeRect(186, 110, 140, 310); } });
/** seat fabric: the colour from recolor + a scanned woven-fabric normal/roughness so the cloth reads as cloth */
const fabric = (o: THREE.Object3D, rep = 9) => { const F = pbr("fabric_pattern_07", rep, rep); o.traverse((x) => { const me = x as THREE.Mesh; if (!me.isMesh || !me.geometry.attributes.uv) return; const q = me.material as THREE.MeshStandardMaterial; if (!/mat8/.test(q.name) || q.normalMap) return; q.normalMap = F.normalMap!; q.roughnessMap = F.roughnessMap!; q.normalScale.setScalar(0.9); q.roughness = 1; q.needsUpdate = true; }); return o; };
/** the economy seats of every row (see buildCabin) */
const seatsBuild = (g: THREE.Group) => {
  const F = pbr("fabric_pattern_07", 3, 3), cloth = new THREE.MeshStandardMaterial({ color: "#33467e", roughness: 1, normalMap: F.normalMap, roughnessMap: F.roughnessMap, normalScale: new THREE.Vector2(1.1, 1.1), envMapIntensity: 0.5 });
  const cover = new THREE.MeshStandardMaterial({ color: "#f2f0ea", roughness: 1, normalMap: F.normalMap, normalScale: new THREE.Vector2(0.6, 0.6), envMapIntensity: 0.5 });
  const plastic = new THREE.MeshStandardMaterial({ color: "#3c3f47", roughness: 0.45, envMapIntensity: 0.7 }), shell = new THREE.MeshStandardMaterial({ color: "#5a5e68", roughness: 0.5, envMapIntensity: 0.6 }), metal = new THREE.MeshStandardMaterial({ color: "#9a9ea6", roughness: 0.35, metalness: 0.7 });
  const parts: { geo: THREE.BufferGeometry; m: THREE.Material; at: (x: number, z: number) => THREE.Matrix4[] }[] = [];
  const T = (x: number, y: number, z: number, rx = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), V(1, 1, 1));
  parts.push({ geo: new RoundedBoxGeometry(0.43, 0.13, 0.47, 3, 0.045), m: cloth, at: (x, z) => [T(x, 0.395, z + 0.225)] }); // cushion
  parts.push({ geo: new RoundedBoxGeometry(0.43, 0.7, 0.11, 3, 0.05), m: cloth, at: (x, z) => [T(x, 0.8, z + 0.5)] }); // backrest
  parts.push({ geo: new RoundedBoxGeometry(0.38, 0.2, 0.07, 3, 0.03), m: cloth, at: (x, z) => [T(x, 1.07, z + 0.455)] }); // headrest pad
  parts.push({ geo: new RoundedBoxGeometry(0.33, 0.17, 0.012, 2, 0.005), m: cover, at: (x, z) => [T(x, 1.06, z + 0.418)] }); // white cover
  parts.push({ geo: new RoundedBoxGeometry(0.43, 0.72, 0.014, 2, 0.006), m: shell, at: (x, z) => [T(x, 0.8, z + 0.558)] }); // plastic back shell
  const L: number[][] = [[-1.61, -1.15, -0.69, -0.23], [0.23, 0.69, 1.15, 1.61]];
  const arm = new RoundedBoxGeometry(0.05, 0.05, 0.4, 2, 0.02), armPlate = new THREE.BoxGeometry(0.025, 0.16, 0.3), leg = new THREE.BoxGeometry(0.04, 0.34, 0.04), beam = new THREE.BoxGeometry(1.34, 0.04, 0.05);
  const rows = Array.from({ length: ROWS }, (_, i) => rowZ(i));
  const inst = (geo: THREE.BufferGeometry, m: THREE.Material, ms: THREE.Matrix4[]) => { const im = new THREE.InstancedMesh(geo, m, ms.length); ms.forEach((q, i) => im.setMatrixAt(i, q)); im.castShadow = im.receiveShadow = true; g.add(im); };
  for (const P of parts) inst(P.geo, P.m, rows.flatMap((z) => SEAT_X.flatMap((x) => P.at(x, z))));
  inst(arm, plastic, rows.flatMap((z) => L.flat().map((x) => T(x, 0.66, z + 0.285))));
  inst(armPlate, plastic, rows.flatMap((z) => L.flat().map((x) => T(x, 0.55, z + 0.33))));
  inst(leg, metal, rows.flatMap((z) => [-0.92, 0.92].flatMap((cx) => [-0.5, 0.5].flatMap((dx) => [T(cx + dx, 0.17, z + 0.06), T(cx + dx, 0.17, z + 0.4)]))));
  inst(beam, metal, rows.flatMap((z) => [-0.92, 0.92].flatMap((cx) => [T(cx, 0.3, z + 0.06), T(cx, 0.3, z + 0.4)])));
};
export const buildCabin = (R: THREE.Object3D): RoomKit => {
  const g = new THREE.Group(); R.add(g); const z0 = -0.2, z1 = rowZ(ROWS) + 0.6, len = z1 - z0;
  const wm = new THREE.MeshStandardMaterial({ map: rep(cabinWallT, 1, 1), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 }); wm.map!.offset.x = (z0 - ROW0 + PITCH / 2) / PITCH; // windows centred between seat rows... at each row
  for (const s of [-1, 1]) { const w = new THREE.Mesh(sweep(wallProf(s), z0, z1, PITCH), wm); w.castShadow = w.receiveShadow = true; g.add(w); }
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(3.42, len).rotateX(-Math.PI / 2), photoMat("dirty_carpet", 1.4, { color: "#5a6c9c", roughness: 1, envMapIntensity: 0.5, macro: carpetT, macroTile: 3, macroK: 0.5, macroAvg: 0.3 })); fl.position.set(0, 0.04, (z0 + z1) / 2); fl.receiveShadow = true; g.add(fl);
  const ai = new THREE.Mesh(new THREE.PlaneGeometry(0.46, len).rotateX(-Math.PI / 2), std("#3e4a6e", { roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); ai.position.set(0, 0.045, (z0 + z1) / 2); ai.receiveShadow = true; g.add(ai);
  const bm = new THREE.MeshStandardMaterial({ map: rep(binT, 1, 1), roughness: 0.5, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const prof: [number, number][] = [[s * 1.86, 1.74], [s * 1.12, 1.76], [s * 1.04, 1.9], [s * 1.08, 2.1], [s * 1.5, 2.28], [s * 1.86, 2.08]]; const b = new THREE.Mesh(sweep(s > 0 ? prof : prof, z0, z1, 2 * PITCH), bm); b.castShadow = b.receiveShadow = true; g.add(b); }
  const cl = new THREE.Mesh(new THREE.PlaneGeometry(2.3, len).rotateX(Math.PI / 2), std("#f0ede6", { roughness: 0.7 })); cl.position.set(0, 2.24, (z0 + z1) / 2); g.add(cl);
  for (const s of [-1, 1]) { const st = box(0.05, 0.02, len, new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#fff6e8", emissiveIntensity: 0.7 }), [s * 1.12, 2.2, (z0 + z1) / 2], false); g.add(st); }
  const fb = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 2.4), std("#ffffff", { map: bulkT(false) })); fb.position.set(0, 1.2, z0 + 0.01); g.add(fb);
  const rb = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 2.4), std("#ffffff", { map: bulkT(true) })); rb.position.set(0, 1.2, z1 - 0.01); rb.rotation.y = Math.PI; g.add(rb);
  // seats: built here so nothing ever crosses a passenger. Each seat: cushion (top 0.46, front edge rowZ - 0.01), an
  // UPRIGHT backrest (landing position) behind the passenger from rowZ + 0.445 to + 0.555, a headrest with a white
  // cover, armrests that END at rowZ + 0.08 (the passenger card stands at rowZ + 0.03, in front of them), a plastic
  // shell on the back, and the leg frame under each 3-seat unit. All instanced.
  seatsBuild(g);
  for (const s of [-1, 1]) g.add(box(0.08, 0.2, ROWS * PITCH, std("#5a5e66"), [s * 1.66, 0.14, rowZ(ROWS / 2 - 0.5)])); // seat tracks / sidewall riser
  const L = [0.25, 0.5, 0.75].map((k) => { const p = new THREE.PointLight("#fff1dc", 1.3, 7, 1.6); p.position.set(0, 2.05, z0 + len * k); g.add(p); return p; });
  cabinDetail(g, ROWS, rowZ, SEAT_X, z0, z1);
  void L; return { g, tick: () => {}, inside: (x, y, z) => Math.abs(x) < 2.1 && y < 2.4 && z > z0 - 0.5 && z < z1 + 0.5 };
};

// ======================================================================================================
// COCKPIT
export const PILOT_X = [-0.55, 0.55], PILOT_SEAT_Y = 0.52;
const NOSE = { c: V(0, 1.0, 0.35), s: V(1.95, 1.5, 2.05) };
const U0 = 0.66, U1 = 0.84, TH0 = (62 / 180) * Math.PI, TH1 = (86 / 180) * Math.PI; // the glass patch (u range, theta range)
/** window holes in the nose shell's UV space (u = longitude 0..1 with -z at 0.75, v = 1 - theta/pi) */
const winPolys: [number, number][][] = [
  [[0.752, 0.538], [0.806, 0.546], [0.8, 0.636], [0.753, 0.646]], [[0.748, 0.538], [0.694, 0.546], [0.7, 0.636], [0.747, 0.646]], // front panes
  [[0.81, 0.548], [0.838, 0.556], [0.833, 0.618], [0.806, 0.632]], [[0.69, 0.548], [0.662, 0.556], [0.667, 0.618], [0.694, 0.632]], // side panes
];
const noseTex = (outer: boolean) => canvasTex(2048, 1024, (g) => {
  if (outer) { const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, "#f6f7f8"); gr.addColorStop(0.62, "#f2f3f4"); gr.addColorStop(0.62, "#24345e"); gr.addColorStop(1, "#24345e"); g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024); // white top, navy belly
    g.strokeStyle = "rgba(120,126,134,0.35)"; g.lineWidth = 2; for (let x = 0; x < 2048; x += 96) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke(); } for (let y = 0; y < 1024; y += 120) { g.beginPath(); g.moveTo(0, y); g.lineTo(2048, y); g.stroke(); } }
  else { g.fillStyle = "#8e939c"; g.fillRect(0, 0, 2048, 1024); g.strokeStyle = "rgba(60,64,72,0.55)"; g.lineWidth = 3; for (let x = 0; x < 2048; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke(); } for (let y = 0; y < 1024; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(2048, y); g.stroke(); }
    g.fillStyle = "rgba(255,255,255,0.08)"; for (let x = 0; x < 2048; x += 64) for (let y = 0; y < 1024; y += 48) g.fillRect(x + 4, y + 4, 26, 10); }
  for (const P of winPolys) { g.beginPath(); P.forEach(([u, v], i) => (i ? g.lineTo(u * 2048, (1 - v) * 1024) : g.moveTo(u * 2048, (1 - v) * 1024))); g.closePath(); g.lineWidth = outer ? 12 : 16; g.strokeStyle = outer ? "#16181c" : "#3a3e46"; g.lineJoin = "round"; g.stroke();
    g.globalCompositeOperation = "destination-out"; g.fill(); g.globalCompositeOperation = "source-over"; }
});
export const spherePt = (u: number, v: number, out = 0) => { const phi = u * Math.PI * 2, th = (1 - v) * Math.PI; const d = V(-Math.cos(phi) * Math.sin(th), Math.cos(th), Math.sin(phi) * Math.sin(th)); const p = d.clone().multiply(NOSE.s).add(NOSE.c); const n = d.clone().divide(NOSE.s).normalize(); return p.addScaledVector(n, out); };
const screenT = (k: number) => canvasTex(256, 256, (g) => { g.fillStyle = "#06080c"; g.fillRect(0, 0, 256, 256);
  if (k % 3 === 0) { g.fillStyle = "#2f7fd8"; g.fillRect(20, 20, 216, 108); g.fillStyle = "#8a5a2a"; g.fillRect(20, 128, 216, 108); g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.moveTo(80, 128); g.lineTo(176, 128); g.stroke(); g.strokeStyle = "#ffd23a"; g.lineWidth = 6; g.beginPath(); g.moveTo(96, 132); g.lineTo(122, 132); g.moveTo(134, 132); g.lineTo(160, 132); g.stroke(); g.fillStyle = "#1a1a1a"; g.fillRect(20, 40, 30, 180); g.fillRect(206, 40, 30, 180); g.fillStyle = "#3aff6a"; g.font = "14px monospace"; g.fillText("140", 22, 134); g.fillText("1200", 206, 134); }
  else if (k % 3 === 1) { g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(128, 200, 150, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); g.strokeStyle = "#ff4ad8"; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 200); g.lineTo(150, 60); g.lineTo(200, 30); g.stroke(); g.fillStyle = "#3affff"; g.beginPath(); g.moveTo(120, 210); g.lineTo(128, 190); g.lineTo(136, 210); g.fill(); g.fillStyle = "#3aff6a"; g.font = "13px monospace"; g.fillText("WPT 12NM", 150, 230); }
  else { g.fillStyle = "#3aff6a"; g.font = "15px monospace"; ["ENG 1  N1 62.4", "ENG 2  N1 62.1", "FUEL   6420", "FLAPS  FULL", "GEAR   DOWN", "SPD BRK ARM"].forEach((s, i) => g.fillText(s, 18, 40 + i * 32)); g.strokeStyle = "#fff"; g.beginPath(); g.arc(70, 230, 18, Math.PI, Math.PI * 1.9); g.stroke(); g.beginPath(); g.arc(186, 230, 18, Math.PI, Math.PI * 1.9); g.stroke(); } });
export const buildCockpit = (R: THREE.Object3D): RoomKit => {
  const g = new THREE.Group(); R.add(g);
  const shellGeo = new THREE.SphereGeometry(1, 96, 48); const outer = new THREE.Mesh(shellGeo, new THREE.MeshPhysicalMaterial({ map: noseTex(true), alphaTest: 0.5, roughness: 0.35, clearcoat: 0.45, clearcoatRoughness: 0.15, envMapIntensity: 0.45, side: THREE.FrontSide })); // painted metal, a little wet
  outer.scale.copy(NOSE.s); outer.position.copy(NOSE.c); outer.castShadow = true; g.add(outer);
  const inner = new THREE.Mesh(shellGeo, new THREE.MeshStandardMaterial({ map: noseTex(false), alphaTest: 0.5, roughness: 0.85, side: THREE.BackSide })); inner.scale.copy(NOSE.s).multiplyScalar(0.985); inner.position.copy(NOSE.c); inner.receiveShadow = true; g.add(inner);
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 30, 48, 1, true).rotateX(Math.PI / 2), std("#f2f3f4", { roughness: 0.35, side: THREE.DoubleSide })); fus.scale.set(NOSE.s.x, NOSE.s.y, 1); fus.position.set(NOSE.c.x, NOSE.c.y, NOSE.c.z + 15); g.add(fus);
  g.add(box(3.6, 0.06, 3.8, std("#2a2c32", { roughness: 0.9 }), [0, 0.0, 0.2]));
  // panel, glare shield, pedestal, side consoles, overhead
  const dark = std("#30333a", { roughness: 0.75 }), mid = std("#4a4e58", { roughness: 0.7 });
  const pan = new THREE.Group(); pan.position.set(0, 0.9, -1.02); pan.rotation.x = -0.28; g.add(pan); pan.add(box(2.2, 0.56, 0.12, dark, [0, 0, 0]));
  for (let i = 0; i < 6; i++) { const x = -0.9 + i * 0.36 + (i >= 3 ? 0.0 : 0), sc = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshStandardMaterial({ map: screenT(i), emissive: "#ffffff", emissiveMap: screenT(i), emissiveIntensity: 1.15, roughness: 0.25 })); sc.position.set(x, 0.0, 0.062); pan.add(sc); }
  g.add(box(2.3, 0.1, 0.42, std("#1c1d22", { roughness: 0.95 }), [0, 1.2, -1.1])); // glare shield
  const fcu = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.07), new THREE.MeshStandardMaterial({ color: "#202228", emissive: "#ffb040", emissiveIntensity: 0.35 })); fcu.position.set(0, 1.18, -0.885); fcu.rotation.x = -0.15; g.add(fcu);
  g.add(box(0.52, 0.7, 0.95, mid, [0, 0.35, -0.55])); const th = mdl("throttle", 1.0); th.position.set(0, 0.7, -0.6); th.rotation.y = Math.PI; g.add(th);
  for (const s of [-1, 1]) { g.add(box(0.36, 0.62, 1.2, mid, [s * 1.12, 0.31, -0.2])); const st = box(0.035, 0.16, 0.035, std("#141416"), [s * 1.1, 0.7, -0.15]); st.rotation.x = 0.2; g.add(st); g.add(box(0.07, 0.04, 0.07, std("#141416"), [s * 1.1, 0.79, -0.13])); }
  const ov = new THREE.Group(); ov.position.set(0, 2.16, -0.35); ov.rotation.x = 0.42; g.add(ov); ov.add(box(1.1, 0.06, 1.1, dark, [0, 0, 0]));
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const p = mdl("panel", 0.62); p.rotation.x = Math.PI; p.position.set(-0.36 + i * 0.36, -0.04, -0.27 + k * 0.5); ov.add(p); }
  for (const x of PILOT_X) { const s = fabric(recolor(mdl("seat", 1.12), { mat8: "#3a3d46", mat23: "#202226" }, 0.8), 7); s.scale.multiply(V(1, 1, 0.95)); s.rotation.y = Math.PI / 2; s.position.set(x, 0.05, 0.25); g.add(s); g.add(box(0.44, 0.04, 0.4, std("#8a7a66", { roughness: 1 }), [x, 0.53, 0.18])); }
  g.add(box(2.6, 2.4, 0.08, std("#9a9ea6", { roughness: 0.8 }), [0, 1.2, 1.35])); g.add(box(0.8, 1.9, 0.02, std("#7a7e86"), [0, 0.98, 1.3])); // back wall + door
  const dome = new THREE.PointLight("#ffe8c8", 5, 5, 1.4); dome.position.set(0, 2.0, 0.4); g.add(dome); const scr = new THREE.PointLight("#9ac8ff", 3.5, 3.5, 1.4); scr.position.set(0, 1.1, -0.7); g.add(scr);
  // windscreen glass with rain drops + two wipers
  const drops = new LiveTex(1024, 512); const glass = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 24, U0 * Math.PI * 2, (U1 - U0) * Math.PI * 2, TH0, TH1 - TH0), new THREE.MeshStandardMaterial({ map: drops.tex, transparent: true, roughness: 0.05, metalness: 0.0, depthWrite: false, color: "#ffffff" }));
  glass.scale.copy(NOSE.s).multiplyScalar(1.002); glass.position.copy(NOSE.c); glass.renderOrder = 5; g.add(glass);
  const wipers = [0, 1].map(() => { const w = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 1), std("#121214", { roughness: 0.5 })); g.add(w); return w; });
  const PIV: [number, number][] = [[0.706, 0.546], [0.794, 0.546]], KU = Math.PI * 2 * NOSE.s.x, KV = Math.PI * NOSE.s.y, WL = 0.52; // metres per uv unit, wiper length
  const wipeAng = (t: number, side: number) => { const ph = (((t * 0.75) % 1) + 1) % 1; const sw = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2); return side ? Math.PI - 0.12 - sw * 1.3 : 0.12 + sw * 1.3; };
  let rainK = 1;
  const draw = (t: number) => { const q = Math.round(t * 30); drops.draw("d" + q + rainK, (c, W, H) => { c.fillStyle = "rgba(200,214,228,0.06)"; c.fillRect(0, 0, W, H); if (rainK <= 0) return;
    seedRnd(3); for (let i = 0; i < 900; i++) { const u = U0 + hash(i * 1.7) * (U1 - U0), v = 1 - (TH0 + hash(i * 3.1) * (TH1 - TH0)) / Math.PI, born = hash(i * 5.3) * 1.3;
      // the wiper of this pane last passed when its angle crossed the drop's angle; drops come back 0..1.3 s later
      const side = u > 0.75 ? 1 : 0, [pu, pv] = PIV[side], a = Math.atan2((v - pv) * KV, (u - pu) * KU), r = Math.hypot((u - pu) * KU, (v - pv) * KV); let since = 9;
      if (r < WL && v > pv) { for (let k = 0; k < 40; k++) { const tt = t - k / 30; const wa = wipeAng(tt, side); if (Math.abs(wa - a) < 0.08) { since = k / 30; break; } } }
      const vis = Math.min(1, Math.max(0, (since - born) / 0.4)); if (vis <= 0.02) continue; const x = ((u - U0) / (U1 - U0)) * W, y = ((((1 - v) * Math.PI) - TH0) / (TH1 - TH0)) * H, rr = (2 + hash(i * 7.7) * 5) * vis, run = hash(i * 9.1) > 0.85 ? 10 + 20 * hash(i) : 0;
      c.fillStyle = `rgba(40,48,60,${0.5 * rainK})`; c.beginPath(); c.ellipse(x, y + run, rr, rr * 1.2 + run * 0.4, 0, 0, 7); c.fill(); c.fillStyle = `rgba(255,255,255,${0.75 * rainK})`; c.beginPath(); c.arc(x - rr * 0.3, y - rr * 0.3 + run, rr * 0.35, 0, 7); c.fill(); } }); };
  const place = (t: number) => { for (let s = 0; s < 2; s++) { const a = wipeAng(t, s), [pu, pv] = PIV[s]; const A = spherePt(pu, pv, 0.03), B = spherePt(pu + Math.cos(a) * 0.1, pv + Math.sin(a) * 0.1, 0.03); const w = wipers[s]; w.position.copy(A).lerp(B, 0.5); w.scale.set(1, 1, A.distanceTo(B)); w.lookAt(B); } };
  // rain on the painted nose too (not only the windscreen): beads that sit, rivulets that run down and back over the
  // curve, fresh impacts; drawn on a shell just over the paint, the part the outside cameras see (u 0.56..0.94)
  const WU0 = 0.56, WU1 = 0.94, WT0 = 0.1 * Math.PI, WT1 = 0.78 * Math.PI, wet = new LiveTex(1536, 768);
  const wetM = new THREE.MeshPhysicalMaterial({ map: wet.tex, transparent: true, depthWrite: false, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.4, color: "#ffffff" });
  const wetS = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48, WU0 * Math.PI * 2, (WU1 - WU0) * Math.PI * 2, WT0, WT1 - WT0), wetM); wetS.scale.copy(NOSE.s).multiplyScalar(1.004); wetS.position.copy(NOSE.c); wetS.renderOrder = 4; g.add(wetS);
  const onGlass = (u: number, v: number) => u > 0.655 && u < 0.845 && v > 0.53 && v < 0.65;
  const drawWet = (t: number) => { wetS.visible = rainK > 0; if (rainK <= 0) return; const q = Math.round(t * 30); wet.draw("w" + q, (c, W, H) => { c.clearRect(0, 0, W, H); seedRnd(5);
    const X = (u: number) => ((u - WU0) / (WU1 - WU0)) * W, Y = (v: number) => ((((1 - v) * Math.PI) - WT0) / (WT1 - WT0)) * H;
    // a thin film darkening the paint a little + glossy streak lines
    c.fillStyle = "rgba(60,70,84,0.10)"; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 1300; i++) { const u = WU0 + hash(i * 1.31) * (WU1 - WU0), v = 1 - (WT0 + hash(i * 2.17) * (WT1 - WT0)) / Math.PI; if (onGlass(u, v)) continue;
      const x = X(u), y = Y(v), r = (1.6 + hash(i * 4.1) * 4.2) * (0.8 + 0.4 * Math.abs(Math.sin(u * 40))); c.fillStyle = "rgba(30,38,50,0.42)"; c.beginPath(); c.ellipse(x, y + r * 0.2, r, r * 0.86, 0, 0, 7); c.fill();
      c.fillStyle = "rgba(255,255,255,0.85)"; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.32, r * 0.32, 0, 7); c.fill(); }
    // rivulets: each runs down from a start point, length growing, then restarts
    for (let i = 0; i < 90; i++) { const per = 1.4 + hash(i * 3.3) * 1.8, ph = ((t + hash(i * 7.7) * per) % per) / per, u = WU0 + 0.02 + hash(i * 5.9) * (WU1 - WU0 - 0.04), v0 = 0.6 + hash(i * 2.9) * 0.3; if (onGlass(u, v0)) continue;
      const x = X(u), y0 = Y(v0), len = ph * (80 + 160 * hash(i)), w = 2 + 2.5 * hash(i * 1.9); const gr = c.createLinearGradient(x, y0, x, y0 + len); gr.addColorStop(0, "rgba(255,255,255,0.0)"); gr.addColorStop(0.7, "rgba(230,240,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0.95)");
      c.strokeStyle = gr; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + 6 * Math.sin(i), y0 + len * 0.5, x + 3 * Math.sin(i * 2), y0 + len); c.stroke();
      c.fillStyle = "rgba(255,255,255,0.95)"; c.beginPath(); c.arc(x + 3 * Math.sin(i * 2), y0 + len, w * 1.3, 0, 7); c.fill(); }
    // impacts: little crowns that flash and fade
    for (let i = 0; i < 160; i++) { const sl = Math.floor(t * 10 + hash(i) * 10), h = hash(sl * 13.7 + i * 1.9), u = WU0 + hash(sl * 3.1 + i) * (WU1 - WU0), v = 1 - (WT0 + h * (WT1 - WT0) * 0.7) / Math.PI; if (onGlass(u, v)) continue; const a = (t * 10 + hash(i) * 10) % 1;
      c.strokeStyle = `rgba(255,255,255,${0.8 * (1 - a)})`; c.lineWidth = 1.5; c.beginPath(); c.ellipse(X(u), Y(v), 2 + a * 9, 1 + a * 4, 0, 0, 7); c.stroke(); } }); };
  const inside = (x: number, y: number, z: number) => { const d = V(x, y, z).sub(NOSE.c).divide(NOSE.s); return (z < NOSE.c.z && d.length() < 1.02) || (z >= NOSE.c.z && z < NOSE.c.z + 31 && Math.hypot(d.x, d.y) < 1.02); };
  cockpitDetail(g, ov, PILOT_X);
  const om = outer.material as THREE.MeshPhysicalMaterial;
  return { g, tick: (t) => { draw(t); place(t); drawWet(t); }, wipe: (k: number) => { rainK = k; om.roughness = k > 0 ? 0.22 : 0.35; om.clearcoatRoughness = k > 0 ? 0.03 : 0.15; om.envMapIntensity = k > 0 ? 0.8 : 0.45; }, inside };
};

// ======================================================================================================
// OFFICE
export const DESK = V(-0.4, 0, -1.4), BOSS_AT: [number, number] = [-0.4, -2.15], VISITOR_AT: [number, number] = [0.75, -0.25];
const wallT = (base: string) => { const t = canvasTex(512, 512, (g) => { for (let y = 0; y < 512; y += 2) for (let x = 0; x < 512; x += 2) { const n = fbm(x, y, 512, 10, 4); const c = new THREE.Color(base); g.fillStyle = `rgb(${(c.r * 255 + 10 * n) | 0},${(c.g * 255 + 10 * n) | 0},${(c.b * 255 + 10 * n) | 0})`; g.fillRect(x, y, 2, 2); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const frameT = (k: number) => canvasTex(256, 192, (g) => { const gr = g.createLinearGradient(0, 0, 0, 192); gr.addColorStop(0, k ? "#f0a060" : "#5aa0e8"); gr.addColorStop(1, k ? "#7a5a8a" : "#cde4f4"); g.fillStyle = gr; g.fillRect(0, 0, 256, 192);
  g.fillStyle = k ? "#2a2a3a" : "#ffffff"; g.save(); g.translate(128, 96); g.rotate(-0.15); g.beginPath(); g.ellipse(0, 0, 80, 11, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-20, 0); g.lineTo(10, -50); g.lineTo(24, -50); g.lineTo(14, 0); g.fill(); g.beginPath(); g.moveTo(-20, 0); g.lineTo(10, 46); g.lineTo(22, 46); g.lineTo(14, 0); g.fill(); g.beginPath(); g.moveTo(-70, 0); g.lineTo(-80, -26); g.lineTo(-70, -26); g.lineTo(-58, -2); g.fill(); g.restore();
  g.strokeStyle = "#1a1410"; g.lineWidth = 14; g.strokeRect(0, 0, 256, 192); });
export const buildOffice = (R: THREE.Object3D): RoomKit => {
  // a chief pilot's office: scanned oak-laminate floor, plaster walls, a walnut desk built here (drawers, brass handles),
  // scanned props (bookshelf + books, plants, armchair, desk lamp, clock, stationery), aluminium blinds, ceiling panels
  const g = new THREE.Group(); R.add(g);
  const plaster = (u: number, v: number, c = "#efe9df") => new THREE.MeshStandardMaterial({ ...pbr("painted_plaster_wall", u, v), color: c, roughness: 1, envMapIntensity: 0.6 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(7, 6).rotateX(-Math.PI / 2), photoMat("laminate_floor_02", 2.2, { color: "#d8c8b4", roughness: 0.9, envMapIntensity: 0.8 })); fl.receiveShadow = true; g.add(fl);
  const rug = box(2.6, 0.012, 1.8, new THREE.MeshStandardMaterial({ ...pbr("dirty_carpet", 2.5, 1.8), color: "#6a7a96", roughness: 1 }), [-0.3, 0.006, -1.1]); g.add(rug);
  g.add(box(7, 0.05, 6, std("#f4f2ee", { roughness: 0.95 }), [0, 3.02, 0]));
  g.add(box(0.1, 3, 6, plaster(3, 1.3), [-3.5, 1.5, 0])); g.add(box(0.1, 3, 6, plaster(3, 1.3), [3.5, 1.5, 0])); g.add(box(7, 3, 0.1, plaster(3.5, 1.3), [0, 1.5, 3]));
  const skirt = std("#3a2a1e", { roughness: 0.5 }); g.add(box(0.03, 0.1, 6, skirt, [-3.44, 0.05, 0])); g.add(box(0.03, 0.1, 6, skirt, [3.44, 0.05, 0])); g.add(box(7, 0.1, 0.03, skirt, [0, 0.05, 2.94]));
  // the window wall: deep sill, glass, dark aluminium mullions, aluminium blinds (half up)
  g.add(box(7, 0.75, 0.2, plaster(3.5, 0.4), [0, 0.375, -3])); g.add(box(7, 0.25, 0.2, plaster(3.5, 0.15), [0, 2.88, -3])); const mm = std("#2c2e34", { roughness: 0.35, metalness: 0.7 });
  g.add(box(7, 0.04, 0.34, std("#e8e4dc", { roughness: 0.35 }), [0, 0.77, -2.9]));
  for (let x = -3.5; x <= 3.5; x += 1.4) g.add(box(0.07, 2.1, 0.12, mm, [x, 1.8, -3]));
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(7, 2.1), new THREE.MeshPhysicalMaterial({ color: "#c8dcec", transparent: true, opacity: 0.08, roughness: 0.02, depthWrite: false })); gl.position.set(0, 1.8, -3.02); g.add(gl);
  const blind = new THREE.MeshStandardMaterial({ color: "#d8dade", roughness: 0.35, metalness: 0.6 }); for (let i = 0; i < 11; i++) { const sl = box(6.9, 0.006, 0.05, blind, [0, 2.74 - i * 0.04, -2.9], false); sl.rotation.x = 0.35; g.add(sl); } g.add(box(7, 0.05, 0.08, blind, [0, 2.3, -2.9], false));
  // the walnut desk (top surface at y 0.78): top with a dark edge, two drawer pedestals, a modesty panel, brass handles
  const wood = (u: number, v: number) => new THREE.MeshStandardMaterial({ ...pbr("laminate_floor_02", u, v), color: "#8a5a3a", roughness: 0.55, envMapIntensity: 0.9 });
  const D = new THREE.Group(); D.position.copy(DESK); g.add(D); const brass = std("#c8a060", { roughness: 0.3, metalness: 1 });
  D.add(box(1.86, 0.045, 0.9, wood(1.2, 0.6), [0, 0.7575, 0])); D.add(box(1.88, 0.012, 0.92, std("#2a1a10", { roughness: 0.4 }), [0, 0.729, 0]));
  for (const sx of [-0.68, 0.68]) { D.add(box(0.46, 0.72, 0.8, wood(0.4, 0.6), [sx, 0.36, 0])); for (let k = 0; k < 3; k++) { const y = 0.6 - k * 0.22; D.add(box(0.42, 0.19, 0.012, wood(0.4, 0.2), [sx, y, 0.405])); D.add(box(0.14, 0.018, 0.02, brass, [sx, y + 0.04, 0.418])); } }
  D.add(box(0.92, 0.5, 0.025, wood(0.8, 0.4), [0, 0.47, -0.35]));
  // on the desk: laptop (kept, the boss uses it), lamp, model plane on a stand, papers, binder, notepads, pen pot, succulent
  const lp = mdl("laptop"); lp.position.set(DESK.x - 0.45, 0.78, DESK.z - 0.12); lp.rotation.y = 0.5; g.add(lp);
  const mp = airliner("blue").g; mp.scale.setScalar(0.011); mp.position.set(DESK.x + 0.62, 0.86, DESK.z - 0.12); mp.rotation.y = 0.8; g.add(mp); g.add(box(0.02, 0.08, 0.02, brass, [DESK.x + 0.62, 0.82, DESK.z - 0.12])); g.add(box(0.12, 0.012, 0.12, std("#1a1410", { roughness: 0.4 }), [DESK.x + 0.62, 0.786, DESK.z - 0.12]));
  g.add(box(0.24, 0.006, 0.32, std("#f8f6f0"), [DESK.x + 0.2, 0.783, DESK.z + 0.05]));
  const put = (n: string, x: number, y: number, z: number, ry = 0, s = 1) => { const o = mdl(n, s); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
  put("desk_lamp", DESK.x - 0.82, 0.78, DESK.z - 0.3, 0.6); put("stationery", DESK.x + 0.35, 0.78, DESK.z - 0.3, -0.4); put("binder", DESK.x + 0.78, 0.78, DESK.z + 0.22, 0.25); put("notepads", DESK.x - 0.05, 0.78, DESK.z + 0.25, 0.15); put("plant_small", DESK.x + 0.85, 0.78, DESK.z - 0.32);
  const ch = mdl("chair_exec"); ch.position.set(BOSS_AT[0], 0, BOSS_AT[1] - 0.12); g.add(ch);
  // the left wall: bookshelf full of books, two framed photos, a clock; plants in the window corners; an armchair; the cooler; the door
  const sh = put("shelves", -3.2, 0, 1.75, Math.PI / 2); void sh; for (const [y, z] of [[0.42, 1.45], [0.42, 2.0], [0.83, 1.6], [1.24, 1.5], [1.24, 2.02], [1.65, 1.75]]) put("books", -3.2, y, z, Math.PI / 2, 0.9);
  for (const [z, k] of [[-1.2, 0], [0.4, 1]] as [number, number][]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), std("#ffffff", { map: frameT(k), roughness: 0.3 })); f.position.set(-3.44, 1.7, z); f.rotation.y = Math.PI / 2; g.add(f); g.add(box(0.03, 0.66, 0.86, std("#1a1410", { roughness: 0.4 }), [-3.455, 1.7, z])); }
  const ck = put("wall_clock", -3.44, 2.4, -0.4); ck.rotation.set(0, Math.PI / 2, 0);
  put("plant_big", -2.95, 0, -2.45, 0.4); put("plant_big", 2.95, 0, -2.5, 2.1, 0.9);
  put("armchair", 2.1, 0, -1.55, -Math.PI / 2 - 0.4);
  const co = mdl("cooler"); co.position.set(3.05, 0, 0.6); g.add(co);
  g.add(box(0.06, 2.1, 1.0, std("#5a3a26", { roughness: 0.5 }), [3.45, 1.05, 1.9])); g.add(box(0.05, 0.03, 0.16, brass, [3.4, 1.0, 1.55]));
  for (const x of [-1.6, 1.6]) { g.add(box(1.2, 0.03, 0.6, new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#fff8ee", emissiveIntensity: 1.4 }), [x, 2.99, 0], false)); const p = new THREE.PointLight("#fff4e4", 3.5, 8, 1.6); p.position.set(x, 2.7, 0.2); g.add(p); }
  return { g, tick: () => {}, inside: (x, y, z) => Math.abs(x) < 3.6 && y < 3.2 && Math.abs(z) < 3.1 };
};

// ======================================================================================================
// COUNTER (check-in hall)
export const COUNTERS = [-3.2, 0, 3.2], STAFF_Z = -3.15, QUEUE_X = 0.35;
const boardT = () => canvasTex(1024, 512, (g) => { g.fillStyle = "#0a1428"; g.fillRect(0, 0, 1024, 512); g.fillStyle = "#ffd23a"; g.font = "bold 46px Arial"; g.fillText("KEBERANGKATAN", 30, 60); g.fillStyle = "#8ab4ff"; g.font = "bold 26px Arial"; g.fillText("JAM    TUJUAN          PENERBANGAN   STATUS", 30, 106);
  const rows = [["07:15", "JAKARTA", "AW 210", "BOARDING"], ["07:40", "SURABAYA", "AW 344", "TEPAT WAKTU"], ["08:05", "MEDAN", "AW 118", "TEPAT WAKTU"], ["08:30", "DENPASAR", "AW 402", "TEPAT WAKTU"], ["09:10", "MAKASSAR", "AW 512", "TEPAT WAKTU"], ["09:45", "BALIKPAPAN", "AW 630", "DITUNDA"]];
  g.font = "28px monospace"; rows.forEach((r, i) => { const y = 160 + i * 56; g.fillStyle = i % 2 ? "#0e1a34" : "#0a1428"; g.fillRect(20, y - 34, 984, 52); g.fillStyle = "#ffffff"; g.fillText(r[0], 30, y); g.fillText(r[1], 170, y); g.fillText(r[2], 520, y); g.fillStyle = r[3] === "DITUNDA" ? "#ff5a4a" : r[3] === "BOARDING" ? "#3aff6a" : "#ffd23a"; g.fillText(r[3], 740, y); }); });
const fasciaT = canvasTex(512, 128, (g) => { const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, "#1c4a8a"); gr.addColorStop(1, "#2a6ac0"); g.fillStyle = gr; g.fillRect(0, 0, 512, 128); g.fillStyle = "rgba(255,255,255,0.9)"; g.beginPath(); g.moveTo(40, 80); g.quadraticCurveTo(90, 30, 150, 50); g.quadraticCurveTo(100, 50, 60, 84); g.fill(); g.font = "bold 40px Arial"; g.fillText("CHECK-IN", 190, 78); });
export const buildCounter = (R: THREE.Object3D): RoomKit => {
  const g = new THREE.Group(); R.add(g);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(24, 18).rotateX(-Math.PI / 2), photoMat("marble_01", 1.2, { color: "#f2eee8", roughness: 0.28, envMapIntensity: 0.75 })); fl.receiveShadow = true; g.add(fl);
  const wm = std("#ffffff", { map: rep(wallT("#e4e2dc"), 6, 2), roughness: 0.85 }); g.add(box(24, 7, 0.2, wm, [0, 3.5, -5])); g.add(box(0.2, 7, 18, wm, [12, 3.5, 2])); g.add(box(24, 0.2, 18, std("#f4f4f2"), [0, 7, 2]));
  // glass wall on the left (-x) with tall mullions
  const mm = std("#3a3e46", { roughness: 0.4, metalness: 0.6 }); for (let z = -5; z <= 11; z += 2) g.add(box(0.12, 7, 0.16, mm, [-12, 3.5, z])); g.add(box(0.12, 0.16, 18, mm, [-12, 3.0, 2]));
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(18, 7), new THREE.MeshStandardMaterial({ color: "#d0e2f0", transparent: true, opacity: 0.1, roughness: 0.04, depthWrite: false })); gl.rotation.y = Math.PI / 2; gl.position.set(-12.02, 3.5, 2); g.add(gl);
  // counters (white top, blue fascia), a bag belt, staff monitors; signs; the departures board
  const top = std("#f6f6f4", { roughness: 0.35 }), fas = new THREE.MeshStandardMaterial({ map: fasciaT, roughness: 0.5 });
  for (const x of COUNTERS) { g.add(box(2.2, 1.05, 0.7, top, [x, 0.525, -2.4])); const f = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.5), fas); f.position.set(x, 0.62, -2.04); g.add(f); g.add(box(2.24, 0.05, 0.78, std("#b8bcc4", { roughness: 0.3, metalness: 0.5 }), [x, 1.075, -2.4]));
    g.add(box(0.7, 0.32, 0.8, std("#4a4e56"), [x + 1.5, 0.16, -2.3])); g.add(box(0.42, 0.3, 0.03, std("#1a1c20"), [x - 0.4, 1.28, -2.62])); g.add(box(0.06, 0.2, 0.06, std("#1a1c20"), [x - 0.4, 1.12, -2.62]));
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.45), new THREE.MeshStandardMaterial({ map: fasciaT, emissive: "#ffffff", emissiveMap: fasciaT, emissiveIntensity: 0.5 })); sg.position.set(x, 3.1, -4.88); g.add(sg); }
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.3), new THREE.MeshStandardMaterial({ map: boardT(), emissive: "#ffffff", emissiveMap: boardT(), emissiveIntensity: 0.9, roughness: 0.3 })); bd.position.set(0, 4.8, -4.88); g.add(bd); g.add(box(4.8, 2.5, 0.1, std("#1a1c22"), [0, 4.8, -4.95]));
  // stanchions with belts: the queue lane
  const pm = std("#c8ccd2", { roughness: 0.25, metalness: 0.8 }), belt = std("#1c3a7a", { roughness: 0.6 });
  for (const x of [-0.6, 1.3]) for (let z = -1.2; z <= 6; z += 1.8) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 10), pm); p.position.set(x, 0.475, z); g.add(p); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 16), pm); b.position.set(x, 0.015, z); g.add(b); if (z + 1.8 <= 6) g.add(box(0.012, 0.05, 1.74, belt, [x, 0.9, z + 0.9], false)); }
  for (const x of [-6, 0, 6]) for (const z of [-2, 3, 8]) { g.add(box(1.4, 0.03, 0.4, new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#fff8ec", emissiveIntensity: 1.3 }), [x, 6.88, z], false)); }
  for (const [x, z] of [[-4, 0], [4, 0], [0, 5]]) { const p = new THREE.PointLight("#fff4e4", 6, 14, 1.4); p.position.set(x, 6.2, z); g.add(p); }
  for (const [x, z, n] of [[5, 2.5, "suitcase"], [5.6, 2.8, "carryon"], [-5, 4, "suitcase"]] as [number, number, string][]) { const s = mdl(n); s.position.set(x, 0, z); s.rotation.y = rnd() * 3; g.add(s); }
  const tab = new LiveTex(512, 384); return { g, tick: () => {}, tablet: tab, inside: (x, y, z) => Math.abs(x) < 12.2 && y < 7.2 && z > -5.2 && z < 11.2 };
};

export const buildRoom = (r: Room, R: THREE.Object3D, _wx: string): RoomKit => {
  seedRnd(13); void glow; void glowT;
  return r === "cabin" ? buildCabin(R) : r === "cockpit" ? buildCockpit(R) : r === "office" ? buildOffice(R) : buildCounter(R);
};

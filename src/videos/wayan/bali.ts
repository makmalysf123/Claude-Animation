// The Bali beach restaurant of "Telepon Pak Wayan": a wooden deck above the sand, thatched umbrellas, the couple's
// round table at the origin (Wayan at -x, his wife at +x, the sea at -z). Below the deck: sand, coconut palms, two
// fishing boats, the shore with moving foam, then the sea to the horizon and a far green headland.
//   day   HDR sky, warm sun, the anniversary table (juice, a small cake with a heart, frangipani in a vase)
//   night after sunset: deep-blue twilight sky with stars and a moon on the water, string lights over the deck,
//         a candle and dinner plates on the table
// Everything that moves (sea, foam, candle, string-light shimmer) is a pure function of t.
import * as THREE from "three";
import { canvasTex } from "../ketindihan2/sets";
import { fbm } from "../../lib/world2/textures";
import { hash } from "../../lib/acting";
import { NOINK } from "../bridge/ink";
import { mdl, pbr, skyTex } from "./models";
import { Birds, shim, sway } from "./life";

type V3 = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const shad = <T extends THREE.Object3D>(o: T, cast = true) => { o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
const at = <T extends THREE.Object3D>(g: THREE.Object3D, o: T, p: V3, ry = 0) => { o.position.set(...p); o.rotation.y = ry; g.add(o); return o; };
const box = (g: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, p: V3, ry = 0) => at(g, shad(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)), p, ry);
const cyl = (g: THREE.Object3D, r0: number, r1: number, h: number, m: THREE.Material, p: V3, seg = 24) => at(g, shad(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m)), p);
export const glowT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
export const glow = (g: THREE.Object3D, col: string, s: number, p: V3, op = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.scale.setScalar(s); sp.position.set(...p); sp.layers.set(NOINK); sp.renderOrder = 6; g.add(sp); return sp; };

// ---------------- layout (shared with the film) ----------------
export const DECK_Y = 0, TABLE_H = 0.75, SEAT_H = 0.46;
export const TABLE: V3 = [0, 0, 0];
/** where the seated cards stand (in front of each chair's backrest) */
// v3: both sit on the FAR side of the table (40 degrees left / right of -z), facing its centre, so from the cameras
// (all on the +z side) the table hides their legs and nobody's card crosses the table (v2: side seats cut through it)
export const SEAT_W: [number, number] = [-0.424, -0.506], SEAT_I: [number, number] = [0.424, -0.506], SEAT_YAW = 0.698;
/** the two far-side chairs of a table at (x, z): [x, z, ry] (own chair: ry 0 faces -z) */
const farChairs = (x: number, z: number): [number, number, number][] => [[x - 0.476, z - 0.567, -2.443], [x + 0.476, z - 0.567, 2.443]];
export const SEA_Y = -0.75, SHORE_Z = -16;

// ---------------- textures ----------------
export const thatchT = canvasTex(512, 256, (g) => { g.fillStyle = "#a88a52"; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 2600; i++) { const x = hash(i * 1.3) * 512, y = hash(i * 2.7) * 256, l = 20 + hash(i * 3.9) * 50, c = 120 + hash(i * 5.1) * 90; g.strokeStyle = `rgba(${c | 0},${(c * 0.82) | 0},${(c * 0.5) | 0},0.7)`; g.lineWidth = 1 + hash(i * 7.7) * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hash(i * 9.1) - 0.5) * 6, y + l); g.stroke(); } });
thatchT.wrapS = thatchT.wrapT = THREE.RepeatWrapping;
const plankT = canvasTex(512, 512, (g) => { for (let r = 0; r < 8; r++) { const b = 0.82 + 0.18 * hash(r * 3.3); g.fillStyle = `rgb(${(150 * b) | 0},${(104 * b) | 0},${(70 * b) | 0})`; g.fillRect(0, r * 64, 512, 64);
  for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(70,40,20,${0.08 + 0.1 * hash(r * 100 + i)})`; g.lineWidth = 1; const y = r * 64 + 4 + hash(r * 50 + i * 1.7) * 56; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + 3, 340, y - 3, 512, y + 1); g.stroke(); }
  g.fillStyle = "rgba(40,24,12,0.8)"; g.fillRect(0, r * 64 + 62, 512, 2); for (let k = 0; k < 2; k++) { const x = hash(r * 9 + k) * 512; g.fillRect(x, r * 64, 2, 64); } } });
plankT.wrapS = plankT.wrapT = THREE.RepeatWrapping;
/** sea normal map (tileable value noise turned into normals) */
export const seaN = canvasTex(256, 256, (g) => { const im = g.createImageData(256, 256), h = (x: number, y: number) => fbm(((x % 256) + 256) % 256, ((y % 256) + 256) % 256, 256, 32, 4);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const dx = (h(x + 1, y) - h(x - 1, y)) * 3, dy = (h(x, y + 1) - h(x, y - 1)) * 3, o = (y * 256 + x) * 4; im.data[o] = 128 + dx * 127; im.data[o + 1] = 128 + dy * 127; im.data[o + 2] = 230; im.data[o + 3] = 255; } g.putImageData(im, 0, 0); });
seaN.colorSpace = THREE.NoColorSpace; seaN.wrapS = seaN.wrapT = THREE.RepeatWrapping;
export const foamT = canvasTex(512, 64, (g) => { g.clearRect(0, 0, 512, 64); for (let i = 0; i < 900; i++) { const x = hash(i * 1.9) * 512, y = 20 + hash(i * 2.3) * 30 * hash(i * 4.4); g.fillStyle = `rgba(255,255,255,${0.25 + 0.5 * hash(i * 6.1)})`; g.beginPath(); g.ellipse(x, y, 3 + 8 * hash(i * 3.3), 1.5 + 2 * hash(i * 5.5), 0, 0, 7); g.fill(); } const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.35, "rgba(255,255,255,0.2)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 22); });
foamT.wrapS = THREE.RepeatWrapping;
export const nightSkyT = canvasTex(1024, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#050a1e"); gr.addColorStop(0.32, "#0c1a3c"); gr.addColorStop(0.47, "#24386a"); gr.addColorStop(0.5, "#6a5a82"); gr.addColorStop(0.53, "#1a2440"); gr.addColorStop(1, "#0a0e18"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 700; i++) { const x = hash(i * 1.7) * 1024, y = hash(i * 2.9) * 230, b = hash(i * 4.3); g.fillStyle = `rgba(255,255,${230 + 25 * b},${0.3 + 0.7 * b * b})`; g.fillRect(x, y, b > 0.9 ? 2 : 1, b > 0.9 ? 2 : 1); } });
export const clothT = canvasTex(256, 256, (g) => { g.fillStyle = "#f6f3ec"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(200,190,170,0.35)"; for (let i = 0; i < 256; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } });

export type BaliOpts = { night?: boolean; extras?: boolean };
export class Bali {
  root = new THREE.Group(); sunDir = new THREE.Vector3(); night: boolean;
  private sea!: THREE.Mesh; private foam: THREE.Mesh[] = []; private candle?: { light: THREE.PointLight; flame: THREE.Mesh; halo: THREE.Sprite }; private bulbs: THREE.Sprite[] = []; private palms: THREE.Object3D[] = []; private floats: THREE.Object3D[] = []; private birds?: Birds; private lampsN: { l: THREE.PointLight; base: number }[] = []; glasses: THREE.Group[] = []; // [Wayan's (-x), his wife's (+x)]
  constructor(o: BaliOpts = {}) {
    const g = this.root, night = (this.night = !!o.night);
    this.sunDir.copy(night ? V(-0.35, 0.5, -0.8) : V(0.55, 0.52, -0.66)).normalize(); // day sun high over the sea, a little to the right (back-lit rim on the cards)
    this.sky(); this.beach(); this.deck(); this.table(night); this.lights(); if (!night) this.birds = new Birds(this.root, 7, V(-4, 12, -30), 18, 0.8);
  }
  private sky() {
    const g = this.root;
    const mat = this.night ? new THREE.MeshBasicMaterial({ map: nightSkyT, side: THREE.BackSide, fog: false }) : new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, color: new THREE.Color(0.82, 0.82, 0.82) });
    const sk = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), mat); sk.rotation.y = this.night ? 0 : 2.2; sk.layers.set(NOINK); g.add(sk);
    if (this.night) { const moon = glow(g, "#fff6dc", 70, [-260, 330, -760], 1); moon.material.blending = THREE.NormalBlending; glow(g, "#9ab0e0", 220, [-260, 330, -760], 0.35);
      const path = new THREE.Mesh(new THREE.PlaneGeometry(60, 700).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(64, 512, (c) => { for (let y = 0; y < 512; y += 2) for (let x = 0; x < 64; x += 2) { const k = hash(x * 7.1 + y * 3.3) > 0.62 ? 1 : 0, f = 1 - Math.abs(x - 32) / 32; c.fillStyle = `rgba(255,240,210,${k * f * f * (0.15 + 0.6 * (y / 512))})`; c.fillRect(x, y, 2, 2); } }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      path.position.set(-150, SEA_Y + 0.02, -420); path.rotation.y = -0.33; g.add(path); }
  }
  private beach() {
    const g = this.root, night = this.night;
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(400, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ ...pbr("sandy_gravel_02", 70, 10), color: night ? "#9a92a0" : "#f0dcb4", roughness: 1 }));
    sand.position.set(0, SEA_Y + 0.05, SHORE_Z + 22); sand.receiveShadow = true; g.add(sand);
    const wet = new THREE.Mesh(new THREE.PlaneGeometry(400, 4).rotateX(-Math.PI / 2), std(night ? "#4a4c5a" : "#bca27a", { roughness: 0.25, metalness: 0.1 })); wet.position.set(0, SEA_Y + 0.055, SHORE_Z + 1.4); wet.receiveShadow = true; g.add(wet);
    const sm = new THREE.MeshStandardMaterial({ color: night ? "#0e2236" : "#2f8fa0", roughness: 0.08, metalness: 0.1, normalMap: seaN, normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: night ? 0.4 : 1.0 });
    seaN.repeat.set(160, 120); this.sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 1400).rotateX(-Math.PI / 2), sm); this.sea.position.set(0, SEA_Y, SHORE_Z - 700); this.sea.receiveShadow = true; g.add(this.sea);
    const shallow = new THREE.Mesh(new THREE.PlaneGeometry(400, 14).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: night ? "#1a3c50" : "#6ed0c8", roughness: 0.1, transparent: true, opacity: 0.75, normalMap: seaN, normalScale: new THREE.Vector2(0.3, 0.3) })); shallow.position.set(0, SEA_Y + 0.01, SHORE_Z - 6); g.add(shallow);
    for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(400, 1.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: foamT.clone(), transparent: true, depthWrite: false, opacity: night ? 0.35 : 0.9, fog: true })); (f.material as THREE.MeshBasicMaterial).map!.repeat.set(30, 1); f.position.set(0, SEA_Y + 0.07, SHORE_Z - k * 3); g.add(f); this.foam.push(f); }
    // far headland and hills: two jagged ridges (vertical strips with an fbm top), the far one paler in the haze
    for (const [z, hMax, col, seed, x0, x1] of [[-980, 120, this.night ? "#121a2c" : "#8fa8b4", 3, -1400, 1400], [-760, 70, this.night ? "#0c1220" : "#5f7f62", 9, -1200, -160], [-720, 55, this.night ? "#0c1220" : "#66845e", 17, 260, 1300]] as [number, number, string, number, number, number][]) {
      const n = 160, pos: number[] = [], idx: number[] = [];
      for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, edge = Math.min(1, Math.min(u, 1 - u) * 5), h = hMax * edge * (0.35 + 0.65 * fbm(i * 3 + seed * 50, seed * 7, 1000, 40, 4)); pos.push(x, SEA_Y - 2, z, x, SEA_Y + h, z); if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
      g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, fog: true }))); }
    // coconut palms on the sand (leaning to the sea) and two fishing boats pulled up the beach
    for (const [x, z, s, n, ry] of [[-7.5, -6.5, 1.0, "coco", 0.3], [6.8, -7.5, 1.1, "coco2", 2.1], [-14, -9, 0.95, "coco2", 4.0], [13.5, -5.5, 1.0, "coco", 1.2], [-24, -7, 1.1, "coco", 5.1], [22, -8.5, 0.9, "coco2", 3.3], [-3.5, -10.5, 0.85, "coco", 2.6]] as [number, number, number, string, number][])
      this.palms.push(at(g, mdl(n, s), [x, SEA_Y + 0.05, z], ry));
    for (const [x, z, s2, ry] of [[-26, -48, 1.1, 0.8], [18, -70, 1.2, 2.2], [-6, -110, 1.3, 1.5]] as [number, number, number, number][]) this.floats.push(at(g, mdl("boat", s2), [x, SEA_Y + 0.02, z], ry)); // boats out on the water, rocking
    at(g, mdl("boat", 1), [-10.5, SEA_Y + 0.05, SHORE_Z + 3.2], 1.25); at(g, mdl("boat", 0.92), [9.5, SEA_Y + 0.05, SHORE_Z + 2.4], -1.4);
    // other restaurants along the beach (low pavilions with thatched roofs)
    for (const x of [-34, -21, 25, 38]) this.pavilion(x, 6 + (x % 3), 0.95);
  }
  /** a small open pavilion: four posts, a thatched hip roof */
  private pavilion(x: number, z: number, s: number) {
    const g = new THREE.Group(); g.position.set(x, SEA_Y + 0.05, z); g.scale.setScalar(s); this.root.add(g); const wood = std("#5a3a22", { roughness: 0.7 });
    for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) cyl(g, 0.1, 0.1, 2.6, wood, [a, 1.3, b], 10);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.8, 4, 1, true).rotateY(Math.PI / 4), new THREE.MeshStandardMaterial({ map: thatchT, color: "#c8a868", roughness: 1, side: THREE.DoubleSide })); roof.position.y = 3.4; g.add(shad(roof));
    box(g, 3.6, 0.9, 1.2, std("#7a5438"), [0, 0.45, 1.2]);
    if (this.night) { const l = new THREE.PointLight("#ffb060", 2.2, 9, 1.6); l.position.set(0, 2.4, 0); g.add(l); glow(g, "#ffb060", 1.4, [0, 2.4, 0]); }
  }
  private deck() {
    const g = this.root, night = this.night, X0 = -6, X1 = 6, Z0 = -3.2, Z1 = 5;
    const plank = new THREE.MeshStandardMaterial({ map: plankT.clone(), color: night ? "#b8a090" : "#ffffff", roughness: 0.7 }); plank.map!.repeat.set(3, 6);
    const fl = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0, 0.12, Z1 - Z0), plank); fl.position.set(0, DECK_Y - 0.06, (Z0 + Z1) / 2); shad(fl); g.add(fl);
    const wood = std("#4e3220", { roughness: 0.65 }), pale = std("#7a5636", { roughness: 0.6 });
    for (let x = X0 + 0.3; x <= X1 - 0.2; x += 1.9) cyl(g, 0.09, 0.09, -SEA_Y + 0.1, wood, [x, (SEA_Y + DECK_Y) / 2, Z0 + 0.2], 10); // stilts into the sand
    for (let x = X0; x <= X1 + 0.01; x += 1.5) box(g, 0.08, 0.8, 0.08, wood, [x, 0.4, Z0 + 0.06]); // rail posts
    box(g, X1 - X0, 0.07, 0.12, pale, [0, 0.82, Z0 + 0.06]); box(g, X1 - X0, 0.04, 0.05, pale, [0, 0.45, Z0 + 0.06]);
    for (const s of [-1, 1]) { box(g, 0.12, 0.07, Z1 - Z0, pale, [s * X1, 0.82, (Z0 + Z1) / 2]); for (let z = Z0; z <= Z1; z += 1.6) box(g, 0.08, 0.8, 0.08, wood, [s * X1, 0.4, z]); }
    box(g, 1.2, 0.12, 2.2, plank, [X1 + 0.7, SEA_Y + 0.4, Z0 + 1.4]); // steps down to the sand
    // the restaurant behind (+z): a thatched roof on posts, the bar counter with bottles, potted plants
    const R = new THREE.Group(); R.position.set(0, 0, Z1 + 1.2); g.add(R);
    for (let x = -6; x <= 6; x += 3) cyl(R, 0.12, 0.12, 3.2, wood, [x, 1.6, -0.2], 10);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(14, 0.5, 5), new THREE.MeshStandardMaterial({ map: thatchT, color: "#c8a868", roughness: 1 })); roof.position.set(0, 3.45, 1.4); roof.rotation.x = -0.32; R.add(shad(roof));
    box(R, 5, 1.1, 0.7, std("#6a4426", { roughness: 0.55 }), [0, 0.55, 1.2]); box(R, 5.2, 0.06, 0.8, std("#d8c8a8", { roughness: 0.4 }), [0, 1.13, 1.2]);
    for (let i = 0; i < 14; i++) { const h = 0.24 + 0.08 * hash(i * 2.2); cyl(R, 0.035, 0.04, h, new THREE.MeshPhysicalMaterial({ color: ["#2a6a3a", "#8a3a1a", "#e8d8a0", "#3a4a8a"][i % 4], roughness: 0.1, transmission: 0.3, thickness: 0.02 }), [-2.2 + i * 0.34, 1.16 + h / 2 + 0.3, 1.85], 10); }
    box(R, 5, 0.04, 0.25, wood, [0, 1.45, 1.85]); box(R, 14, 3, 0.15, std(night ? "#4a3a30" : "#d8c4a4", { ...pbr("painted_plaster_wall", 4, 1), roughness: 1 }), [0, 1.5, 2.3]);
    for (const x of [-5.2, 5.2, -3.3]) at(g, mdl("plant_big", 1.1), [x, 0, Z1 - 0.4]);
    // thatched umbrellas (payung alang-alang) over the tables
    for (const [x, z] of [[-3.4, 1.8], [2.5, -2.0], [-2.5, -2.1], [3.4, 2.4]] as [number, number][]) this.umbrella(x, z);
    // the other tables (empty, set) for a lived-in deck
    for (const [x, z] of [[-3.4, 1.8], [2.5, -2.0], [-2.5, -2.1]] as [number, number][]) { this.tableMesh(x, z); for (const [a, b, r] of farChairs(x, z)) this.chair(a, b, r); }
    if (night) { // string lights: four sagging lines between bamboo poles; each bulb a glow + some real lights
      const poles: V3[] = [[-5.8, 0, -3.0], [5.8, 0, -3.0], [-5.8, 0, 4.6], [5.8, 0, 4.6]]; for (const p of poles) cyl(g, 0.05, 0.05, 3.0, std("#8a7a52"), [p[0], 1.5, p[2]], 8);
      const lineM = new THREE.LineBasicMaterial({ color: "#1a1410" });
      for (const [a, b] of [[0, 1], [2, 3], [0, 3], [1, 2]] as [number, number][]) { const A = V(...poles[a]).setY(2.95), B = V(...poles[b]).setY(2.95), pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 24; i++) { const u = i / 24, p = A.clone().lerp(B, u); p.y -= 0.5 * Math.sin(Math.PI * u); pts.push(p); if (i % 2 === 0 && i > 0 && i < 24) { this.bulbs.push(glow(g, "#ffd28a", 0.42, [p.x, p.y - 0.06, p.z])); const bm = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: "#fff0c8", toneMapped: false })); bm.position.copy(p).add(V(0, -0.06, 0)); g.add(bm); } }
        g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineM)); }
      for (const p of [[-3, 2.4, 0], [3, 2.4, 0], [0, 2.4, 3], [0, 2.4, -2.4]] as V3[]) { const l = new THREE.PointLight("#ffc880", 3.2, 8, 1.4); l.position.set(...p); g.add(l); this.lampsN.push({ l, base: 3.2 }); }
    }
  }
  private umbrella(x: number, z: number) {
    const g = this.root, H = 2.55;
    cyl(g, 0.04, 0.05, H, std("#c8b080", { roughness: 0.6 }), [x, H / 2, z], 10);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.85, 20, 3, true), new THREE.MeshStandardMaterial({ map: thatchT, color: "#d4b47a", roughness: 1, side: THREE.DoubleSide })); roof.position.set(x, H + 0.3, z); g.add(shad(roof));
    const fringe = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.5, 0.18, 20, 1, true), new THREE.MeshStandardMaterial({ map: thatchT, color: "#c4a46a", roughness: 1, side: THREE.DoubleSide })); fringe.position.set(x, H - 0.17, z); g.add(shad(fringe));
  }
  /** a round wooden table with a white cloth, centred at (x, z) */
  private tableMesh(x: number, z: number) {
    const g = this.root, wood = std("#5e3c24", { roughness: 0.55 });
    cyl(g, 0.05, 0.05, TABLE_H, wood, [x, TABLE_H / 2, z], 12); cyl(g, 0.28, 0.3, 0.04, wood, [x, 0.02, z], 20);
    cyl(g, 0.5, 0.5, 0.035, wood, [x, TABLE_H - 0.018, z], 40);
    const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.6, 0.28, 48, 1, true), new THREE.MeshStandardMaterial({ map: clothT, roughness: 0.9, side: THREE.DoubleSide })); cloth.position.set(x, TABLE_H - 0.13, z); g.add(shad(cloth));
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.521, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: clothT, roughness: 0.9 })); top.position.set(x, TABLE_H + 0.001, z); g.add(shad(top));
  }
  /** a wooden chair with a woven seat; ry turns it (0 = facing -z) */
  private chair(x: number, z: number, ry: number) {
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; this.root.add(c); const wood = std("#4a2e1a", { roughness: 0.5 }), weave = new THREE.MeshStandardMaterial({ map: thatchT, color: "#e0c890", roughness: 0.9 });
    for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) box(c, 0.04, SEAT_H, 0.04, wood, [a, SEAT_H / 2, b]);
    box(c, 0.46, 0.05, 0.46, weave, [0, SEAT_H, 0]); for (const a of [-0.2, 0.2]) box(c, 0.04, 0.5, 0.04, wood, [a, SEAT_H + 0.25, 0.2]); box(c, 0.44, 0.22, 0.03, weave, [0, SEAT_H + 0.36, 0.21]);
  }
  private table(night: boolean) {
    const g = this.root, [x, , z] = TABLE, y = TABLE_H + 0.002; this.tableMesh(x, z); for (const [a, b, r] of farChairs(x, z)) this.chair(a, b, r);
    const plateM = std("#fbfaf6", { roughness: 0.25 }), glassM = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.02, transmission: 1, thickness: 0.01, ior: 1.45, transparent: true, opacity: 0.35 });
    for (const s of [-1, 1]) { const px = x + s * 0.2, pz = z - 0.24, fx = -s * 0.643, fz = 0.766; cyl(g, 0.13, 0.11, 0.015, plateM, [px, y + 0.008, pz], 32); // a plate in front of each, cutlery either side, a glass
      const silver = std("#d8d8dc", { roughness: 0.2, metalness: 0.9 }); for (const k of [-1, 1]) box(g, 0.012, 0.004, 0.17, silver, [px + k * 0.155 * fz, y + 0.003, pz - k * 0.155 * fx], Math.atan2(fx, fz));
      const gx = x + s * 0.36, gz = z + 0.0, G = new THREE.Group(); G.position.set(gx, y, gz); g.add(G); this.glasses.push(G); // a group: the film lifts it for the toast
      cyl(G, 0.036, 0.03, 0.14, glassM, [0, 0.07, 0], 20);
      cyl(G, 0.032, 0.027, 0.1, std(night ? "#8a1a2a" : "#f59a2a", { roughness: 0.2, emissive: night ? "#200408" : "#3a1a00" }), [0, 0.052, 0], 20);
      const straw = box(G, 0.006, 0.17, 0.006, std(night ? "#e8e0d0" : "#e83a4a"), [0.01, 0.13, 0]); straw.rotation.z = 0.25; }
    if (night) { // dinner: grilled fish + rice, a candle in a glass
      for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 8), std("#b87a3a", { roughness: 0.6 })); f.scale.set(1.8, 0.45, 0.8); f.position.set(x + s * 0.2, y + 0.035, z - 0.24); g.add(shad(f)); const r = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.06, 16), std("#f8f6ee", { roughness: 0.9 })); r.position.set(x + s * 0.2 + 0.04, y + 0.045, z - 0.3); g.add(shad(r)); }
      cyl(g, 0.045, 0.045, 0.09, glassM, [x, y + 0.045, z + 0.1], 20); cyl(g, 0.028, 0.028, 0.05, std("#f8f0e0"), [x, y + 0.025, z + 0.1], 16);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffcf80" })); flame.scale.y = 2.2; flame.position.set(x, y + 0.075, z + 0.1); g.add(flame);
      const light = new THREE.PointLight("#ffb860", 0.9, 2.2, 1.6); light.position.set(x, y + 0.16, z + 0.1); g.add(light); this.candle = { light, flame, halo: glow(g, "#ffb060", 0.07, [x, y + 0.078, z + 0.1], 0.7) };
    } else { // the anniversary: a small cake with a red heart on top, a frangipani in a little vase
      cyl(g, 0.09, 0.09, 0.08, std("#f6ece0", { roughness: 0.7 }), [x, y + 0.04, z + 0.12], 32); cyl(g, 0.092, 0.092, 0.015, std("#e8a0a8", { roughness: 0.6 }), [x, y + 0.083, z + 0.12], 32);
      const heart = new THREE.Shape(); heart.moveTo(0, -0.02); heart.bezierCurveTo(-0.05, 0.02, -0.025, 0.05, 0, 0.03); heart.bezierCurveTo(0.025, 0.05, 0.05, 0.02, 0, -0.02);
      const hm = new THREE.Mesh(new THREE.ExtrudeGeometry(heart, { depth: 0.008, bevelEnabled: false }), std("#d8243a", { roughness: 0.4 })); hm.position.set(x, y + 0.115, z + 0.12); g.add(shad(hm));
      cyl(g, 0.025, 0.03, 0.09, glassM, [x - 0.02, y + 0.045, z - 0.42], 16);
      for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 6), std("#fbf4e4", { roughness: 0.6 })); p.scale.set(1, 0.35, 1.8); const a = (i * Math.PI * 2) / 5; p.position.set(x - 0.02 + Math.cos(a) * 0.022, y + 0.105, z - 0.42 + Math.sin(a) * 0.022); p.rotation.y = -a; g.add(p); }
      const ctr = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), std("#f4c43a")); ctr.position.set(x - 0.02, y + 0.11, z - 0.42); g.add(ctr);
    }
  }
  private lights() {
    const g = this.root, night = this.night, tgt = V(0, 0.8, 0);
    const sun = new THREE.DirectionalLight(night ? "#9ab0e8" : "#fff0d8", night ? 0.35 : 3.3); sun.position.copy(tgt).addScaledVector(this.sunDir, 30); sun.target.position.copy(tgt); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 5, far: 70 }); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3; g.add(sun, sun.target);
    g.add(new THREE.HemisphereLight(night ? "#3a4a7a" : "#cfe2ff", night ? "#2a2218" : "#c8a878", night ? 0.55 : 1.05));
    const fill = new THREE.DirectionalLight(night ? "#ffb878" : "#ffe6c8", night ? 0.25 : 0.4); fill.position.set(-2, 3, 6); fill.target.position.copy(tgt); g.add(fill, fill.target);
  }
  update(t: number) {
    const sm = this.sea.material as THREE.MeshStandardMaterial; sm.normalMap!.offset.set(t * 0.004, t * 0.011);
    this.foam.forEach((f, k) => { const ph = ((t / 5.5 + k / 3) % 1 + 1) % 1, m = f.material as THREE.MeshBasicMaterial; f.position.z = SHORE_Z + 1.8 - ph * 6; m.opacity = (this.night ? 0.35 : 0.9) * Math.sin(Math.PI * Math.min(1, ph * 1.6)) * (1 - ph * 0.6); m.map!.offset.x = k * 0.37 + t * 0.002; });
    if (this.candle) { const f = 1 + 0.12 * Math.sin(t * 17) + 0.07 * Math.sin(t * 29 + 1); this.candle.light.intensity = 0.9 * f; this.candle.flame.scale.set(1, 2.2 * f, 1); this.candle.halo.material.opacity = 0.6 * f; }
    this.bulbs.forEach((b, i) => { b.material.opacity = 0.85 * shim(t, i, 0.12); });
    this.palms.forEach((p, i) => sway(p, t, i, 0.02)); this.floats.forEach((b, i) => { b.position.y = SEA_Y + 0.02 + 0.12 * Math.sin(t * 1.2 + i * 2); b.rotation.z = 0.05 * Math.sin(t * 0.9 + i); b.rotation.x = 0.03 * Math.sin(t * 1.4 + i * 3); });
    this.birds?.update(t); this.lampsN.forEach((L, i) => (L.l.intensity = L.base * shim(t, i + 3, 0.08)));
  }
}

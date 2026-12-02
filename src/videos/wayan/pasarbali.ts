// The Bali art market of "Telepon Pak Wayan" v3 (user note 2026-11-27: the pool-villa aerial looked broken, "find an
// easier scene, like walking through a Bali market"). An open-air paved lane between two rows of stalls, sarongs
// hanging and moving in the breeze, carved wood and fruit on the counters (downloaded Poly Haven / Quaternius models),
// shophouses and coconut palms behind, a split gate (candi bentar) closing the far end.
//   lane   x -1.7 .. 1.7, z -22 .. 22 (the couple walk towards +z); stalls on both sides (counters at x = +-2.3)
//   people walk only inside the lane (|x| < 1.3) so nobody passes through a counter
import * as THREE from "three";
import { canvasTex } from "../ketindihan2/sets";
import { hash } from "../../lib/acting";
import { NOINK } from "../bridge/ink";
import { mdl, pbr, skyTex } from "./models";
import { Birds, sway } from "./life";

type V3 = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const shad = <T extends THREE.Object3D>(o: T, cast = true) => { o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
const at = <T extends THREE.Object3D>(g: THREE.Object3D, o: T, p: V3, ry = 0) => { o.position.set(...p); o.rotation.y = ry; g.add(o); return o; };
const box = (g: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, p: V3, ry = 0) => at(g, shad(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)), p, ry);

export const LANE = { x: 1.7, z0: -22, z1: 22 }, COUNTER_X = 2.3, COUNTER_H = 0.82;
/** the fruit stall where the couple stop (right side, +x): counter front at x = COUNTER_X - 0.35 */
export const FRUIT_Z = 3.4; // = the stall centre (stalls sit every 2.6 m from z = -20)
/** the two young coconuts (es kelapa muda) on the fruit counter's front edge; the film moves them into hands */
export const COCO: V3[] = [[2.0, COUNTER_H + 0.1, 3.58], [2.0, COUNTER_H + 0.1, 3.77]];
/** where stall keepers stand: between the counter and the sarong rail (x = +-2.8), at a stall centre z */
export const KEEPER_X = 2.8;

// batik / sarong patterns (own drawings, canvas): kawung, parang, floral, stripes in Bali colours
const BATIK = ["#7a2a1a", "#1c3a6e", "#2a6a4a", "#c8902a", "#6a2a6a", "#b83a2a", "#1a5a7a", "#8a4a1a"];
const clothT = BATIK.map((c, k) => canvasTex(256, 512, (g) => {
  g.fillStyle = c; g.fillRect(0, 0, 256, 512); const fg = k % 2 ? "#f2e2b8" : "#e8c070", fg2 = k % 3 ? "#1a1410" : "#f4f0e0";
  g.strokeStyle = fg; g.fillStyle = fg; g.lineWidth = 5;
  if (k % 4 === 0) for (let y = 0; y < 512; y += 48) for (let x = 0; x < 256; x += 48) { for (const [dx, dy] of [[0, -12], [12, 0], [0, 12], [-12, 0]]) { g.beginPath(); g.ellipse(x + 24 + dx, y + 24 + dy, 10, 6, dx ? 0 : Math.PI / 2, 0, 7); g.fill(); } }
  else if (k % 4 === 1) for (let i = -10; i < 20; i++) { g.beginPath(); g.moveTo(i * 40, 0); g.lineTo(i * 40 + 512, 512); g.lineWidth = 9; g.stroke(); g.lineWidth = 3; g.strokeStyle = fg2; g.beginPath(); g.moveTo(i * 40 + 14, 0); g.lineTo(i * 40 + 526, 512); g.stroke(); g.strokeStyle = fg; }
  else if (k % 4 === 2) for (let i = 0; i < 26; i++) { const x = hash(i * 3.1 + k) * 256, y = hash(i * 5.7 + k) * 512; for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2; g.beginPath(); g.ellipse(x + 11 * Math.cos(a), y + 11 * Math.sin(a), 9, 5, a, 0, 7); g.fill(); } g.fillStyle = fg2; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); g.fillStyle = fg; }
  else for (let y = 0; y < 512; y += 36) { g.fillRect(0, y, 256, 10); g.fillStyle = fg2; g.fillRect(0, y + 16, 256, 4); g.fillStyle = fg; }
  g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(0, 0, 256, 14); g.fillRect(0, 498, 256, 14);
}));
const signT = (txt: string, bg: string) => canvasTex(512, 128, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.fillStyle = "#fff6e0"; g.font = "bold 58px Georgia"; g.textAlign = "center"; g.fillText(txt, 256, 84); g.strokeStyle = "#fff6e0"; g.lineWidth = 6; g.strokeRect(10, 10, 492, 108); });
const brickT = canvasTex(256, 256, (g) => { g.fillStyle = "#9a4a2e"; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 16; r++) for (let c = 0; c < 5; c++) { const b = 0.8 + 0.35 * hash(r * 7 + c * 13); g.fillStyle = `rgb(${(170 * b) | 0},${(82 * b) | 0},${(52 * b) | 0})`; g.fillRect(c * 52 + (r % 2) * 26 - 26, r * 16 + 1, 50, 14); } });
brickT.wrapS = brickT.wrapT = THREE.RepeatWrapping;

export class PasarBali {
  root = new THREE.Group(); sunDir = V(0.45, 0.7, 0.35).normalize();
  drinks: THREE.Group[] = []; private cloths: { m: THREE.Mesh; i: number }[] = []; private palms: THREE.Object3D[] = []; private birds: Birds;
  constructor() {
    const g = this.root;
    const sk = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false }));
    sk.rotation.y = 2.2; sk.layers.set(NOINK); g.add(sk);
    // ground: paved lane, packed earth on the sides, road beyond the houses
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(LANE.x * 2, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ ...pbr("concrete_floor_02", 2, 30), color: "#f4eee4", roughness: 0.9 })); // light paving (v3a looked like dirt)
    lane.receiveShadow = true; g.add(lane);
    for (const s of [-1, 1]) { const side = new THREE.Mesh(new THREE.PlaneGeometry(40, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ ...pbr("sandy_gravel_02", 12, 18), color: "#c8b89a", roughness: 1 }));
      side.position.set(s * (LANE.x + 20), -0.005, 0); side.receiveShadow = true; g.add(side);
      box(g, 0.12, 0.08, 60, std("#8a8478", { roughness: 0.9 }), [s * (LANE.x + 0.04), 0.04, 0]); } // kerb
    this.stalls(); this.backdrop(); this.gate(); this.coconuts();
    const hemi = new THREE.HemisphereLight("#cfe4ff", "#b89a70", 0.75); g.add(hemi);
    const sun = new THREE.DirectionalLight("#fff0d8", 2.6); sun.position.copy(this.sunDir).multiplyScalar(30); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 80 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    g.add(sun, sun.target);
    this.birds = new Birds(g, 5, V(0, 16, -30), 18, 0.9);
  }
  /** a wooden stall: counter with goods, four posts, a thatch/zinc roof, sarongs hanging from a rail at the back */
  private stall(side: number, z: number, k: number) {
    const g = new THREE.Group(), x = side * COUNTER_X; g.position.set(x, 0, z); g.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; this.root.add(g);
    // local frame: +z = towards the lane (front), x along the lane
    const wood = std(["#6a4528", "#7a5434", "#5a3a22"][k % 3], { roughness: 0.75 }), W = 2.3;
    box(g, W, 0.06, 0.7, wood, [0, COUNTER_H, 0]); box(g, W - 0.06, COUNTER_H - 0.06, 0.04, wood, [0, (COUNTER_H - 0.06) / 2, 0.33]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.08, 2.5, 0.08, wood, [sx * (W / 2 - 0.05), 1.25, sz * 0.33 - 0.5 * (sz < 0 ? 1 : 0)]);
    const roofM = std(k % 2 ? "#b8a07a" : "#a86a4a", { roughness: 0.85 }), roof = box(g, W + 0.5, 0.05, 1.9, roofM, [0, 2.52, -0.25]); roof.rotation.x = -0.14;
    box(g, W + 0.5, 0.22, 0.03, std(BATIK[k % BATIK.length]), [0, 2.38, 0.68]); // the roof's front valance
    // goods on the counter (models), by stall kind
    const kind = k % 4, put = (n: string, px: number, pz = 0, s = 1, ry = 0) => at(g, mdl(n, s), [px, COUNTER_H + 0.03, pz], ry);
    if (kind === 0) { put("bananas", -0.75, 0.05, 1.1, 0.4); put("basket1", -0.15, 0, 0.9); put("pears", 0.5, 0.05, 1.1, 1); put("bananas", 0.9, -0.1, 0.9, 2);
      for (let i = 0; i < 9; i++) put(i % 2 ? "lime" : "apple", -0.15 + 0.08 * Math.cos(i * 1.7), 0.08 * Math.sin(i * 1.7), 1, i);
      at(g, mdl("crate", 1), [0.6, 0, 0.75], 0.3); at(g, mdl("basket2", 1), [-0.7, 0, 0.75], 0); }
    else if (kind === 1) { put("elephant", -0.8, 0, 1, 0.5); put("elephant", -0.45, 0.1, 0.8, -0.4); put("cplate", 0.1, -0.15, 1, 0); put("bowl1", 0.55, 0.05, 1); put("bowl2", 0.9, -0.05, 1); put("elephant", 0.25, 0.15, 0.6, 1.2); }
    else if (kind === 2) { put("diya", -0.8, 0, 1); put("diya", -0.5, 0.1, 0.8); put("bowl1", -0.05, 0, 1); put("cplate", 0.45, -0.15, 0.9); put("bucket", 0.85, 0.05, 0.9); }
    else { put("basket1", -0.7, 0, 1); put("basket2", 0, 0, 0.9); put("bowl2", 0.6, 0, 1); put("lychee", 0.62, 0.02, 1.2); put("lychee", 0.58, -0.03, 1.2); at(g, mdl("bucket", 1), [0.9, 0, 0.8]); }
    // sarongs hanging from a rail at the back of the stall (they sway)
    box(g, W, 0.03, 0.03, std("#3a2a1a"), [0, 2.2, -0.75]); // rail at the back: the keeper stands between it and the counter
    for (let i = 0; i < 4; i++) { const t = clothT[(k * 3 + i) % clothT.length], geo = new THREE.PlaneGeometry(0.5, 1.25, 1, 4); geo.translate(0, -0.62, 0);
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.95 })); m.castShadow = true; m.receiveShadow = true;
      m.position.set(-0.84 + i * 0.56, 2.19, -0.75); g.add(m); this.cloths.push({ m, i: k * 4 + i }); }
    // a shop sign on some stalls
    if (k % 3 === 0) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.22), new THREE.MeshStandardMaterial({ map: signT(["SENI UBUD", "KAIN BALI", "BUAH SEGAR", "UKIRAN"][k % 4], BATIK[(k + 1) % 8]), roughness: 0.6 })); sg.position.set(0, 2.38, 0.7); g.add(sg); }
    if (k % 5 === 2) at(this.root, mdl("umbrella", 1), [x - side * 0.2, 0, z + 1.25]);
  }
  private stalls() {
    let k = 0;
    for (const side of [-1, 1]) for (let z = -20; z <= 20; z += 2.6) { const kk = side > 0 && Math.abs(z - FRUIT_Z) < 1.3 ? 0 : k; this.stall(side, z, kk); k++; }
    // a fruit cart and crates in the lane edges (out of the walking strip)
    at(this.root, mdl("crate", 1), [1.5, 0, -3.1], 0.4); at(this.root, mdl("basket1", 1.1), [-1.5, 0, 7.6], 0);
  }
  /** shophouses, palms and shrubs behind the stalls */
  private backdrop() {
    const g = this.root, T = ["town_a", "town_c", "town_d", "town_h"];
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = -26 + i * 6.5 + (s > 0 ? 2 : 0); at(g, mdl(T[(i + (s > 0 ? 1 : 0)) % 4], 0.75), [s * 8.5, 0, z], s > 0 ? -Math.PI / 2 : Math.PI / 2); }
    for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, z = -24 + i * 3.6, p = mdl(i % 3 ? "coco" : "coco2", 0.75 + 0.3 * hash(i * 3.7)); at(g, p, [s * (4.6 + 0.8 * hash(i)), 0, z], hash(i * 5) * 6); this.palms.push(p); }
  }
  /** a candi bentar (split gate) at the far end of the lane, brick with stone caps */
  private gate() {
    const g = this.root, brick = new THREE.MeshStandardMaterial({ map: brickT, roughness: 0.9 }), stone = std("#8a8a80", { roughness: 0.95 });
    for (const s of [-1, 1]) { const x = s * 2.2, z = -23.5;
      for (let i = 0; i < 6; i++) { const w = 2.0 - i * 0.26, h = i === 0 ? 1.4 : 0.9 - i * 0.06, y = i === 0 ? 0.7 : 1.4 + i * 0.86 - 0.43; const b = box(g, w, h, w * 0.8, brick, [x + s * 0.3, y, z]); (b.material as THREE.MeshStandardMaterial).map!.repeat.set(w, h);
        box(g, w + 0.12, 0.1, w * 0.8 + 0.12, stone, [x + s * 0.3, y + h / 2 + 0.05, z]); }
      box(g, 0.25, 0.5, 0.25, stone, [x + s * 0.3, 6.6, z]); }
  }
  /** two young coconuts with a top cut off and a straw */
  private coconuts() {
    const shell = std("#5f9a36", { roughness: 0.55 }), flesh = std("#f6f2e2", { roughness: 0.7 }), straw = std("#e8505a", { roughness: 0.4 });
    COCO.forEach((p, k) => { const G = new THREE.Group(); G.position.set(...p); this.root.add(G); this.drinks.push(G);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16, 0, Math.PI * 2, 0.55, Math.PI - 0.55), shell); b.scale.y = 0.95; G.add(shad(b));
      const top = new THREE.Mesh(new THREE.CircleGeometry(0.039, 20).rotateX(-Math.PI / 2), flesh); top.position.y = 0.0625; G.add(top);
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.17, 8), straw); s.position.set(0.012 * (k ? -1 : 1), 0.12, 0); s.rotation.z = (k ? 1 : -1) * 0.22; G.add(shad(s)); });
  }
  update(t: number) {
    this.cloths.forEach(({ m, i }) => { m.rotation.x = 0.1 * Math.sin(t * 1.6 + i * 1.3) + 0.04 * Math.sin(t * 3.1 + i); m.rotation.y = 0.05 * Math.sin(t * 1.1 + i * 2.1); });
    this.palms.forEach((p, i) => sway(p, t, i, 0.02)); this.birds.update(t);
  }
}

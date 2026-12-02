// World detail for "Pilot Tukang Banting" (added on top of bandara.ts):
// - The sky: the sun disc and halo, 3D cumulus clouds (instanced puffs), a low dark deck and scud for rain/storm.
// - Lightning: jagged bolts with branches, plus a flash that lifts the sky and the lights.
// - Horizon: volcano cones and a city (one merged mesh, windows lit when it rains), with traffic on the perimeter road.
// - Airport life: service vehicles at each gate, a moving baggage train, a windsock, taxiway signs, runway
//   distance-remaining boards, the localizer array past the runway end, the glide-slope mast, a radar dome, a fuel farm.
// Everything is a pure function of the scene time t (tick).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTex } from "../ketindihan2/sets";
import { rnd, seedRnd } from "../../lib/world2/textures";
import { hash } from "../../lib/acting";
import { NOINK } from "../bridge/ink";

type Wx = "sun" | "cloud" | "storm" | "rain" | "damp";
type V3 = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
const box = (w: number, h: number, d: number, m: THREE.Material, p: V3, shadow = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(...p); o.castShadow = shadow; o.receiveShadow = true; return o; };
const cyl = (r: number, h: number, m: THREE.Material, p: V3, rx = 0, rz = 0, seg = 16) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); o.position.set(...p); o.rotation.set(rx, 0, rz); o.castShadow = true; o.receiveShadow = true; return o; };
const radial = (stops: [number, string][]) => canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [k, c] of stops) gr.addColorStop(k, c); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const sunT = radial([[0, "rgba(255,255,255,1)"], [0.22, "rgba(255,252,236,1)"], [0.3, "rgba(255,240,200,0.5)"], [1, "rgba(255,220,160,0)"]]);
const haloT = radial([[0, "rgba(255,240,210,0.55)"], [0.4, "rgba(255,230,190,0.16)"], [1, "rgba(255,220,180,0)"]]);
const signT = (txt: string, bg: string, fg: string) => canvasTex(256, 96, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 256, 96); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(5, 5, 246, 86); g.fillStyle = fg; g.font = "bold 66px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 128, 52); });
const winT = canvasTex(256, 256, (g) => { g.fillStyle = "#6e7680"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 32) { const k = hash(x * 1.7 + y * 3.1); g.fillStyle = k > 0.25 ? `rgb(${(150 + 60 * k) | 0},${(172 + 50 * k) | 0},${(190 + 40 * k) | 0})` : "#2a3038"; g.fillRect(x + 5, y + 7, 22, 18); } });
const winLitT = canvasTex(256, 256, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 32) { const k = hash(x * 2.3 + y * 1.9 + 4); if (k > 0.45) { g.fillStyle = k > 0.8 ? "#ffe6b0" : "#ffd28a"; g.fillRect(x + 5, y + 7, 22, 18); } } });
[winT, winLitT].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });

/** a box for the merged city mesh, uv in metres (window grid 8 m x 8 m per texture tile = 8 floors of 1 m? no: 32 px = 4 m) */
const cityBox = (x: number, z: number, w: number, h: number, d: number, rot: number) => {
  const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0); const uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); const su = ny > 0.5 ? 0 : nx > 0.5 ? d : w; uv.setXY(i, (uv.getX(i) * su) / 32, ny > 0.5 ? 0.02 : (uv.getY(i) * h) / 32); }
  g.rotateY(rot); g.translate(x, 0, z); return g;
};

/** one cumulus: puffs (centre offset, radius) in a flat-bottomed dome */
const cumulus = (seed: number, size: number): [THREE.Vector3, number][] => { const out: [THREE.Vector3, number][] = []; const n = 9 + Math.floor(hash(seed) * 8);
  for (let i = 0; i < n; i++) { const a = hash(seed + i * 3.1) * Math.PI * 2, r = hash(seed + i * 5.3) * 0.9, s = (0.35 + 0.4 * hash(seed + i * 7.7)) * (1 - 0.5 * r);
    out.push([V(Math.cos(a) * r * size, s * size * (0.5 + 0.9 * (1 - r)), Math.sin(a) * r * size * 0.6), s * size]); }
  return out; };

/** a jagged lightning bolt from (0, top, 0) down to the ground, with two branches, as one merged ribbon mesh */
const boltGeo = (seed: number, top: number) => {
  const parts: THREE.BufferGeometry[] = [];
  const seg = (a: THREE.Vector3, b: THREE.Vector3, w: number) => { const d = b.clone().sub(a), L = d.length(); const c = new THREE.CylinderGeometry(w, w, L, 5, 1, true); c.translate(0, L / 2, 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); c.translate(a.x, a.y, a.z); parts.push(c); };
  const walk = (p0: THREE.Vector3, steps: number, dy: number, w: number, s: number, branch: boolean) => { let p = p0.clone();
    for (let i = 0; i < steps; i++) { const q = p.clone().add(V((hash(s + i * 1.3) - 0.5) * dy * 0.9, -dy * (0.6 + 0.6 * hash(s + i * 2.9)), (hash(s + i * 4.1) - 0.5) * dy * 0.9)); if (q.y < 0) q.y = 0; seg(p, q, w);
      if (branch && (i === 3 || i === 7)) walk(p, 5, dy * 0.7, w * 0.5, s + 100 + i, false); p = q; if (p.y <= 0) break; } };
  walk(V(0, top, 0), 40, top / 14, 1.6, seed, true); return mergeGeometries(parts);
};

export type DuniaHost = { root: THREE.Group; world: THREE.Group; wx: Wx; sunDirW: THREE.Vector3; hemi: THREE.HemisphereLight; skyMat: THREE.MeshBasicMaterial; indoor: boolean; hdr?: boolean };

export class Dunia {
  bolts: THREE.Mesh[] = []; boltT: number[] = []; flashL!: THREE.DirectionalLight; hemiK: number; skyCol = new THREE.Color(1, 1, 1);
  cars!: THREE.InstancedMesh; carData: { lane: number; x0: number; v: number }[] = []; train = new THREE.Group(); sock = new THREE.Group(); clouds?: THREE.InstancedMesh; radar = new THREE.Group();
  flash = 0;
  constructor(private H: DuniaHost) {
    this.hemiK = H.hemi.intensity; seedRnd(77);
    this.sky(); this.horizon(); this.airport();
  }

  private sky() {
    const { world: W, wx, sunDirW } = this.H;
    if (!this.H.hdr && (wx === "sun" || wx === "cloud")) { // the sun: a disc + halo far out along the sun direction (no fog), hidden behind cloud cover
      const p = sunDirW.clone().multiplyScalar(2350); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunT, color: wx === "sun" ? "#fffaf0" : "#d8dce4", fog: false, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, opacity: wx === "sun" ? 1 : 0.35 }));
      s.scale.setScalar(wx === "sun" ? 230 : 420); s.position.copy(p); s.layers.set(NOINK); W.add(s);
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloT, fog: false, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, opacity: wx === "sun" ? 0.9 : 0.3 })); h.scale.setScalar(1400); h.position.copy(p); h.layers.set(NOINK); W.add(h);
    }
    // cumulus: instanced soft puffs; white with a blue-grey belly in sun, grey in cloud, dark in rain/storm
    const col: Record<Wx, [string, string, number]> = { sun: ["#ffffff", "#9fb2c8", 0.42], cloud: ["#d4d8de", "#7c8694", 0.32], storm: ["#5c6470", "#3a4048", 0.18], rain: ["#525a66", "#363c46", 0.16], damp: ["#e6eaee", "#8a96a4", 0.36] };
    const [c0, ce, ek] = col[wx]; const mat = new THREE.MeshStandardMaterial({ color: c0, roughness: 1, emissive: ce, emissiveIntensity: ek, flatShading: false });
    const n = this.H.hdr ? 0 : wx === "sun" ? 64 : wx === "cloud" ? 80 : 0; /* the photo sky has real clouds */ const puffs: [THREE.Vector3, number][] = [];
    for (let i = 0; i < n; i++) { const az = rnd() * Math.PI * 2, d = 500 + rnd() * 1500, alt = wx === "sun" ? 170 + rnd() * 300 : wx === "cloud" ? 200 + rnd() * 160 : 140 + rnd() * 130, size = (wx === "sun" ? 60 : 90) + rnd() * 90;
      const c = V(Math.cos(az) * d, alt, Math.sin(az) * d); for (const [o, r] of cumulus(i * 17 + 3, size)) puffs.push([o.applyAxisAngle(V(0, 1, 0), az).add(c), r]); }
    const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), mat, puffs.length); const m4 = new THREE.Matrix4();
    puffs.forEach(([p, r], i) => im.setMatrixAt(i, m4.compose(p, new THREE.Quaternion(), V(r, r * 0.78, r)))); im.layers.set(NOINK); W.add(im); this.clouds = im;
    if (wx === "rain" || wx === "storm") { // the low deck: a dark ceiling with soft holes
      const deckT = canvasTex(512, 512, (g) => { for (let y = 0; y < 512; y += 4) for (let x = 0; x < 512; x += 4) { const k = 0.55 + 0.45 * hash(Math.floor(x / 48) * 7.1 + Math.floor(y / 48) * 3.3) * 0.6 + 0.2 * hash(x * 0.3 + y * 0.7); const v = (60 + 40 * k) | 0; g.fillStyle = `rgb(${v},${v + 4},${v + 10})`; g.fillRect(x, y, 4, 4); } });
      deckT.wrapS = deckT.wrapT = THREE.RepeatWrapping; deckT.repeat.set(12, 12);
      const deck = new THREE.Mesh(new THREE.PlaneGeometry(7000, 7000).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ map: deckT, roughness: 1, side: THREE.DoubleSide, color: "#8a929c" })); void deck;
      // lightning: four bolts around the airport, each shown in its own flash window
      const bm = new THREE.MeshBasicMaterial({ color: "#eef4ff", toneMapped: false, fog: false, transparent: true });
      for (let i = 0; i < 4; i++) { const az = -0.6 + i * 1.7 + hash(i) * 0.6, d = 700 + 500 * hash(i * 3); const b = new THREE.Mesh(boltGeo(i * 31 + 5, 420), bm.clone()); b.position.set(Math.cos(az) * d, 0, Math.sin(az) * d); b.visible = false; b.layers.set(NOINK); W.add(b); this.bolts.push(b);
        const gsp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloT, color: "#cfe0ff", fog: false, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); gsp.scale.set(260, 520, 1); gsp.position.y = 220; gsp.layers.set(NOINK); b.add(gsp); }
      this.boltT = [0.35, 1.9, 3.3, 4.6].map((t, i) => t + 0.3 * hash(i * 9 + (wx === "storm" ? 1 : 2)));
      this.flashL = new THREE.DirectionalLight("#dce8ff", 0); this.flashL.position.set(200, 400, 300); this.H.root.add(this.flashL);
    }
  }

  private horizon() {
    const { world: W, wx } = this.H; const wet = wx === "rain" || wx === "storm";
    // volcano cones (lathe), hazed by the fog
    const vm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    for (const [az, d, h, r] of [[-2.3, 2350, 290, 1000], [-1.55, 2400, 210, 760], [2.4, 2300, 250, 900], [0.5, 2420, 190, 700]] as const) {
      const pts: THREE.Vector2[] = []; for (let i = 0; i <= 24; i++) { const v = i / 24, rr = r * (1 - v) ** 1.9 + r * 0.09; pts.push(new THREE.Vector2(rr, h * v)); }
      const g = new THREE.LatheGeometry(pts, 48); const p = g.attributes.position, cols: number[] = [];
      for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y / h, a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, y + (Math.sin(a * 9) * 0.5 + Math.sin(a * 23) * 0.3) * 30 * k * (1 - k) * 4); cols.push(0.2 + 0.16 * k, 0.28 + 0.04 * k, 0.26 + 0.06 * k); }
      g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, vm); m.position.set(Math.cos(az) * d, -20, Math.sin(az) * d); if (!wet) W.add(m);
    }
    // the city: towers north-west beyond the terminal, mid-rise east past the runway end, low town south
    const geos: THREE.BufferGeometry[] = []; seedRnd(123);
    for (let i = 0; i < 110; i++) { const x = -1500 + rnd() * 1200, z = -700 - rnd() * 1000; if (Math.hypot(x, z) > 2050) continue; const h = 40 + rnd() * rnd() * 170; geos.push(cityBox(x, z, 22 + rnd() * 26, h, 22 + rnd() * 26, rnd() * 0.4)); }
    for (let i = 0; i < 90; i++) { const x = 1150 + rnd() * 800, z = -800 + rnd() * 1500; if (Math.hypot(x, z) > 2100) continue; geos.push(cityBox(x, z, 18 + rnd() * 24, 16 + rnd() * 60, 18 + rnd() * 24, rnd())); }
    for (let i = 0; i < 160; i++) { const x = -1600 + rnd() * 3000, z = 560 + rnd() * 900; if (Math.hypot(x, z) > 2050) continue; geos.push(cityBox(x, z, 12 + rnd() * 20, 8 + rnd() * 26, 12 + rnd() * 20, rnd())); }
    const cm = new THREE.MeshStandardMaterial({ map: winT, roughness: 0.6, metalness: 0.15, emissive: "#ffffff", emissiveMap: winLitT, emissiveIntensity: wet ? 0.9 : 0.0 });
    const city = new THREE.Mesh(mergeGeometries(geos), cm); city.receiveShadow = true; W.add(city);
    // perimeter-road traffic (z = 190 / 194) and a few cars parked by the hangars
    const carG = mergeGeometries([new THREE.BoxGeometry(4.3, 0.8, 1.8).translate(0, 0.65, 0), new THREE.BoxGeometry(2.3, 0.6, 1.6).translate(-0.2, 1.35, 0)]);
    const ccols = ["#c83a30", "#e8e8ea", "#2a2c30", "#3a62b0", "#9aa0a8", "#e8c040"]; this.cars = new THREE.InstancedMesh(carG, std("#ffffff", { roughness: 0.35, metalness: 0.4 }), 30);
    for (let i = 0; i < 30; i++) { const lane = i % 2; this.carData.push({ lane, x0: -1000 + hash(i * 3.7) * 2000, v: (lane ? -1 : 1) * (14 + 6 * hash(i)) }); this.cars.setColorAt(i, new THREE.Color(ccols[i % ccols.length])); }
    this.cars.castShadow = true; W.add(this.cars);
    if (wet) { const hl = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloT, color: "#fff0c8", transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); hl.scale.setScalar(5); void hl; }
  }

  private airport() {
    const W = this.H.world;
    const yel = std("#e8b820", { roughness: 0.5 }), wht = std("#eef0f2", { roughness: 0.45 }), dk = std("#26282c", { roughness: 0.6 }), gry = std("#8a9098", { roughness: 0.5, metalness: 0.4 }), tyre = std("#151517", { roughness: 0.9 });
    const wheels = (g: THREE.Group, L: number, Wd: number, r = 0.35) => { for (const x of [-L / 2 + r + 0.2, L / 2 - r - 0.2]) for (const s of [-1, 1]) g.add(cyl(r, 0.25, tyre, [x, r, s * (Wd / 2)], Math.PI / 2)); };
    const tug = (col = yel) => { const g = new THREE.Group(); g.add(box(3.0, 0.8, 1.6, col, [0, 0.75, 0])); g.add(box(1.0, 0.9, 1.4, dk, [-0.6, 1.6, 0])); g.add(box(0.1, 0.6, 1.3, std("#9ab0c4", { roughness: 0.1, metalness: 0.5 }), [-0.08, 1.7, 0])); wheels(g, 3, 1.5, 0.32); return g; };
    const cart = (s: number) => { const g = new THREE.Group(); g.add(box(2.6, 0.12, 1.5, gry, [0, 0.55, 0])); for (const x of [-1.25, 1.25]) for (const z of [-0.7, 0.7]) g.add(box(0.06, 1.3, 0.06, gry, [x, 1.2, z])); g.add(box(2.6, 0.06, 1.5, std("#3a62a8"), [0, 1.86, 0]));
      for (let i = 0; i < 5; i++) { const b = box(0.5 + 0.3 * hash(s + i), 0.4 + 0.3 * hash(s + i * 2), 0.5, std(["#2a2c30", "#8a2a2a", "#3a5a8a", "#6a5a3a", "#2a6a4a"][i % 5], { roughness: 0.6 }), [-1 + i * 0.5, 0.85, (hash(s + i * 3) - 0.5) * 0.6]); g.add(b); } wheels(g, 2.6, 1.3, 0.25); return g; };
    const fuel = () => { const g = new THREE.Group(); g.add(box(2.4, 2.2, 2.4, wht, [3.6, 1.6, 0])); g.add(box(0.1, 0.9, 2.0, std("#9ab0c4", { roughness: 0.1 }), [4.82, 2.0, 0])); g.add(cyl(1.25, 6.5, std("#e8eaec", { roughness: 0.3, metalness: 0.5 }), [-0.9, 1.9, 0], 0, Math.PI / 2, 24)); g.add(box(7, 0.3, 2.2, dk, [0.4, 0.55, 0])); wheels(g, 9, 2.1, 0.5); return g; };
    const cater = () => { const g = new THREE.Group(); g.add(box(2.2, 2.0, 2.3, wht, [3.2, 1.5, 0])); g.add(box(5.5, 2.6, 2.4, std("#f4f4f2"), [-0.6, 3.9, 0])); for (const s of [-1, 1]) { const a = box(5.2, 0.12, 0.12, gry, [-0.6, 1.8, s * 1.0]); a.rotation.z = 0.32; g.add(a); const b = a.clone(); b.rotation.z = -0.32; g.add(b); } g.add(box(6.5, 0.4, 2.3, dk, [0.2, 0.6, 0])); wheels(g, 8, 2.1, 0.45); return g; };
    const loader = () => { const g = new THREE.Group(); g.add(box(4, 0.8, 1.6, yel, [0, 0.8, 0])); const belt = box(7, 0.25, 0.9, dk, [0.8, 2.0, 0]); belt.rotation.z = 0.32; g.add(belt); wheels(g, 4, 1.5, 0.3); return g; };
    const gpu = () => { const g = new THREE.Group(); g.add(box(1.8, 1.2, 1.1, std("#d8d8d0"), [0, 0.85, 0])); wheels(g, 1.8, 1.0, 0.22); return g; };
    const place = (o: THREE.Object3D, x: number, z: number, ry: number) => { o.position.set(x, 0, z); o.rotation.y = ry; W.add(o); return o; };
    // around each gate plane (x = -150, 0, 150; nose at z -230 toward the terminal, so the plane sits z -248 .. -212)
    for (const [i, gx] of [-150, 0, 150].entries()) {
      place(loader(), gx + 7, -212, -Math.PI / 2 + 0.25); place(tug(), gx + 14, -200, 0.4); for (let k = 0; k < 3; k++) place(cart(i * 10 + k), gx + 17 + k * 3.2, -197 + k * 0.6, 0.2);
      place(i === 1 ? fuel() : cater(), gx - 13, -214 + i * 3, i === 1 ? Math.PI / 2 : -Math.PI / 2 - 0.1); place(gpu(), gx - 5, -246, 0.3);
    }
    // the baggage train that drives along the apron front (animated)
    this.train.add(tug()); for (let k = 0; k < 4; k++) { const c = cart(50 + k); c.position.x = -3.4 - k * 3.1; this.train.add(c); } W.add(this.train);
    // windsock by the touchdown zone, north side
    const sx = -470, sz = 52; W.add(box(0.2, 8, 0.2, gry, [sx, 4, sz])); this.sock.position.set(sx, 7.6, sz); W.add(this.sock);
    for (let k = 0; k < 5; k++) { const r0 = 0.55 - k * 0.07, s = new THREE.Mesh(new THREE.CylinderGeometry(r0 - 0.07, r0, 0.9, 16, 1, true).rotateZ(Math.PI / 2), std(k % 2 ? "#f4f4f4" : "#ff5a1a", { side: THREE.DoubleSide, roughness: 0.8 })); s.position.x = 0.45 + k * 0.9; this.sock.add(s); }
    // taxiway signs at the stubs (yellow on black location / black on yellow direction), red holding signs
    const sb = (txt: string, bg: string, fg: string, x: number, z: number, ry = 0) => { const g = new THREE.Group(); const t = signT(txt, bg, fg); const face = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 0.3), [dk, dk, dk, dk, new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.25 }), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })]); face.position.y = 0.85; face.castShadow = true; g.add(face); for (const x2 of [-0.9, 0.9]) g.add(box(0.08, 0.45, 0.08, gry, [x2, 0.22, 0])); g.position.set(x, 0, z); g.rotation.y = ry; W.add(g); };
    for (const [k, x] of [-480, 0, 480].entries()) { sb(["A1", "A2", "A3"][k], "#16181a", "#f2c020", x - 16, -36, 0); sb("09-27", "#c81e1e", "#ffffff", x + 16, -36, 0); sb(["B1", "B2", "B3"][k], "#f2c020", "#16181a", x - 16, -86, Math.PI); }
    // runway distance-remaining boards (thousands of feet), both sides
    for (let n = 1; n <= 4; n++) { const x = RWY_X1 - n * 305; for (const s of [-1, 1]) { const t = signT(String(n), "#111214", "#ffffff"); const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.3, 0.3), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.3 })); b.position.set(x, 0.95, s * 34); b.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; b.castShadow = true; W.add(b); } }
    // the glide-slope mast near the touchdown zone
    // (the localizer array past the runway end was removed: it read as two stray wooden beams)
    W.add(box(1.2, 14, 1.2, std("#d8d8d8"), [-410, 7, 62])); for (const y of [4, 8, 12]) W.add(box(2.4, 1.2, 0.3, std("#e84020"), [-410, y, 61.2]));
    // radar on a lattice tower by the hangars, a fuel farm on the far side
    const rt = new THREE.Group(); rt.position.set(640, 0, -340); W.add(rt); for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { const l = box(0.3, 22, 0.3, gry, [x * 0.7, 11, z * 0.7]); rt.add(l); } rt.add(box(5, 0.4, 5, gry, [0, 22, 0]));
    this.radar.position.set(0, 23, 0); this.radar.add(box(9, 2.6, 0.4, std("#e8eaec", { roughness: 0.3 }), [0, 1.4, 0])); rt.add(this.radar);
    for (const [k, x] of [-860, -830, -800, -770].entries()) { W.add(cyl(11, 12, std("#f0f0ec", { roughness: 0.4, metalness: 0.2 }), [x, 6, -340 - (k % 2) * 26], 0, 0, 28)); }
  }

  /** per-frame: lightning flashes, traffic, the baggage train, the windsock, the radar */
  tick(t: number, scene?: THREE.Scene) {
    const H = this.H;
    if (this.bolts.length) { let f = 0; this.bolts.forEach((b, i) => { const a = t - this.boltT[i]; const k = a < 0 || a > 0.5 ? 0 : a < 0.05 ? 1 : a < 0.09 ? 0.15 : a < 0.15 ? 0.95 : Math.exp(-(a - 0.15) * 14) * 0.7; b.visible = k > 0.08; (b.material as THREE.MeshBasicMaterial).opacity = Math.min(1, k * 1.2); f = Math.max(f, k); });
      this.flash = f; H.hemi.intensity = this.hemiK + 2.6 * f; this.flashL.intensity = 5 * f; H.skyMat.color.setScalar(1 + 1.6 * f); const sc = scene ?? (H.root.parent as THREE.Scene | null); if (sc?.fog && f > 0) sc.fog.color.multiplyScalar(1 + 1.4 * f); }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = V(1, 1, 1);
    this.carData.forEach((c, i) => { let x = c.x0 + c.v * t; x = ((((x + 1000) % 2000) + 2000) % 2000) - 1000; this.cars.setMatrixAt(i, m4.compose(V(x, 0, c.lane ? 194.5 : 189.5), q.setFromAxisAngle(V(0, 1, 0), c.v > 0 ? 0 : Math.PI), one)); });
    this.cars.instanceMatrix.needsUpdate = true;
    this.train.position.set(-260 + ((t * 6 + 120) % 520), 0, -158);
    this.sock.rotation.set(0.05 * Math.sin(t * 7), 0.55 + 0.12 * Math.sin(t * 1.3), -0.08 + 0.06 * Math.sin(t * 5.3));
    this.radar.rotation.y = t * 1.6;
  }
}
const RWY_X1 = 700;

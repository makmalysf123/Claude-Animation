// The airport world for "Pilot Tukang Banting". Everything is 3D (downloaded models + procedural textured geometry);
// only people are cards. Layout in metres (the camera mostly looks north, -z, across the runway at the terminal):
//   RUNWAY     centreline on z = 0 from x = -700 (threshold "09", planes land toward +x) to x = +700 (end, red lights)
//   beyond the end: 30 m blast pad, then wet grass (the overrun ends around x = 790), a fence at x = 980
//   TAXIWAY    parallel at z = -110, stubs at x = -480, 0, +480
//   APRON      x -240..240, z -150..-262; the terminal's glass front at z = -280; the control tower at (330, -262)
// Weather: sun (bright day), cloud (grey day), storm (dark grey, wet), rain (the rainy afternoon: heavy rain, wet runway
// with mirror puddles, every light glowing). Rooms (cabin, cockpit, office, counter) are built in ruang.ts at the
// origin; when a room is set, the whole world is moved so the room sits at `at` (so its windows look at the airport).
import * as THREE from "three";
import { Dunia } from "./dunia";
import { airliner } from "./jet3d";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { canvasTex } from "../ketindihan2/sets";
import { fbm, rnd, seedRnd } from "../../lib/world2/textures";
import { NOINK } from "../bridge/ink";
import { hash } from "../../lib/acting";
import { mdl, recolor, pbr, sky as skyHdr, SkyHdr, parts } from "./models";
import { photoMat, noiseT } from "./photo";
import { buildRoom, Room, RoomKit } from "./ruang";

export type V3 = [number, number, number];
export type Wx = "sun" | "cloud" | "storm" | "rain" | "damp"; // damp: just after rain, bright sky, wet runway with a few puddles, no rain falling
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
export const rep = (t: THREE.Texture, u: number, v: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(u, v); c.needsUpdate = true; return c; };
const box = (w: number, h: number, d: number, m: THREE.Material, p: V3, shadow = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(...p); o.castShadow = shadow; o.receiveShadow = true; return o; };
/** a flat decal on the ground (y up), long side along x; polygonOffset keeps it off the surface below */
const decal = (w: number, d: number, m: THREE.Material, x: number, z: number, y = 0.03) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); o.position.set(x, y, z); o.receiveShadow = true; return o; };
/** runway/taxiway paint: the asphalt scan tinted light, so the grain and cracks show through the paint like real markings */
const paintM = (c: string, op = 1, off = -2) => photoMat("asphalt_02", 7, { color: new THREE.Color(c).multiplyScalar(2.05), roughness: 0.92, transparent: op < 1, opacity: op, polygonOffset: true, polygonOffsetFactor: off, polygonOffsetUnits: off, depthWrite: op >= 1, macro: noiseT, macroTile: 30, macroK: 0.3 });

const deco = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 };

export const RWY = { x0: -700, x1: 700, w: 45 }, TWY_Z = -110, APRON = { x0: -240, x1: 240, z0: -262, z1: -150 }, TERM_Z = -280, TOWER = V(330, 0, -262);

// ---------------- textures ----------------
seedRnd(41);
const concreteT = (() => { const t = canvasTex(1024, 1024, (g) => {
  for (let y = 0; y < 1024; y += 2) for (let x = 0; x < 1024; x += 2) { const n = fbm(x, y, 1024, 16, 5), s = fbm(x + 90, y + 40, 1024, 3, 3); const v = 168 + 26 * n - 18 * Math.max(0, s); g.fillStyle = `rgb(${v | 0},${(v - 1) | 0},${(v - 5) | 0})`; g.fillRect(x, y, 2, 2); }
  g.fillStyle = "rgba(60,58,56,0.8)"; for (let k = 0; k <= 4; k++) { g.fillRect(k * 256 - 2, 0, 4, 1024); g.fillRect(0, k * 256 - 2, 1024, 4); } // slab joints, 5 m slabs (4 per tile)
  for (let i = 0; i < 30; i++) { const x = rnd() * 1024, y = rnd() * 1024, r = 10 + rnd() * 40; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(40,36,30,0.25)"); gr.addColorStop(1, "rgba(40,36,30,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } // oil stains
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; })();
/** worn white paint (stripes look sprayed, a little patchy) */
/** black rubber skid marks in the touchdown zone (alpha) */
const skidT = (() => canvasTex(2048, 256, (g) => {
  for (let i = 0; i < 260; i++) { const z = 128 + (rnd() > 0.5 ? 1 : -1) * (24 + rnd() * 52), x0 = rnd() * 1900, l = 60 + rnd() * 380; const gr = g.createLinearGradient(x0, 0, x0 + l, 0); gr.addColorStop(0, "rgba(14,12,12,0.0)"); gr.addColorStop(0.1, `rgba(14,12,12,${0.35 + 0.4 * rnd()})`); gr.addColorStop(1, "rgba(14,12,12,0)");
    g.fillStyle = gr; g.fillRect(x0, z - 2 - rnd() * 3, l, 3 + rnd() * 5); }
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0.2, "rgba(20,18,18,0)"); gr.addColorStop(0.5, "rgba(20,18,18,0.22)"); gr.addColorStop(0.8, "rgba(20,18,18,0)"); g.fillStyle = gr; g.fillRect(0, 0, 2048, 256);
}))();
const numT = (s: string) => canvasTex(256, 512, (g) => { g.clearRect(0, 0, 256, 512); g.fillStyle = "#fff"; g.font = "bold 230px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.save(); g.translate(128, 256); g.scale(0.62, 1.95); g.fillText(s, 0, 0); g.restore(); });
/** the terminal's glass front: mullions, people-height shadows, warm lights inside, sky reflection gradient */
const glassT = (() => { const t = canvasTex(1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#8fb2cf"); gr.addColorStop(0.55, "#5a7690"); gr.addColorStop(1, "#3a4a58"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 40; i++) { const x = rnd() * 1024, y = 180 + rnd() * 300, w = 20 + rnd() * 90; g.fillStyle = `rgba(255,${(214 + 30 * rnd()) | 0},160,${0.18 + 0.22 * rnd()})`; g.fillRect(x, y, w, 6 + rnd() * 10); } // lights inside
  for (let i = 0; i < 26; i++) { const x = rnd() * 1024; g.fillStyle = "rgba(30,34,40,0.35)"; g.fillRect(x, 430 + rnd() * 30, 6, 40); } // people inside
  g.fillStyle = "rgba(255,255,255,0.10)"; for (let i = 0; i < 6; i++) { g.save(); g.translate(rnd() * 1024, 0); g.transform(1, 0, 0.6, 1, 0, 0); g.fillRect(0, 0, 40 + rnd() * 70, 512); g.restore(); } // reflections
  g.fillStyle = "#d8dde2"; for (let x = 0; x <= 1024; x += 64) g.fillRect(x - 3, 0, 6, 512); for (const y of [0, 170, 340, 508]) g.fillRect(0, y - 4, 1024, 8);
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
const panelWallT = (() => { const t = canvasTex(512, 512, (g) => { for (let y = 0; y < 512; y += 2) for (let x = 0; x < 512; x += 2) { const n = fbm(x, y, 512, 8, 4); const v = 210 + 14 * n; g.fillStyle = `rgb(${v | 0},${(v + 2) | 0},${(v + 6) | 0})`; g.fillRect(x, y, 2, 2); }
  g.fillStyle = "rgba(90,96,104,0.6)"; for (let k = 0; k <= 4; k++) { g.fillRect(k * 128 - 1, 0, 2, 512); g.fillRect(0, k * 128 - 1, 512, 2); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
// ---------------- the jet ----------------
/** one airliner: the downloaded model turned to fly toward +x, wheels that spin, and its lights.
 *  `pose(x, y, z, heading, pitch, roll)` puts the MAIN GEAR contact point at (x, y, z). */
export class Jet {
  g = new THREE.Group(); body = new THREE.Group(); wheels: { p: THREE.Object3D; main: boolean; r: number }[] = []; lights: THREE.Sprite[] = []; spot: THREE.SpotLight; spotT = new THREE.Object3D();
  static GEAR = V(1.14, 0, 0); // main gear contact, relative to the model centre (after the turn to +x)
  fans: THREE.Object3D[];
  constructor(parent: THREE.Object3D, glowT: THREE.Texture, livery: "blue" | "teal" = "blue") {
    const A = airliner(livery), m = A.g; m.rotation.y = Math.PI / 2; this.body.add(m); this.g.add(this.body); parent.add(this.g); this.wheels = A.wheels; this.fans = A.fans;
    const L = (col: string, s: number, p: V3) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.scale.setScalar(s); sp.position.set(...p); sp.renderOrder = 9; sp.layers.set(NOINK); this.body.add(sp); this.lights.push(sp); return sp; };
    L("#fffbe8", 3.2, [3.7, 2.75, 3.1]); L("#fffbe8", 3.2, [3.7, 2.75, -3.1]); // landing lights (wing roots)
    L("#ff3a2a", 1.4, [-3.2, 4.25, -16.95]); L("#3aff6a", 1.4, [-3.2, 4.25, 16.95]); // nav lights: left (port, -z... seen from behind the plane flying +x, port is +z? kept red at -z, green at +z) wingtips
    L("#ff2a20", 1.2, [-2, 6.5, 0]); // beacon on top
    this.spot = new THREE.SpotLight("#fff4dc", 0, 260, 0.32, 0.5, 1.2); this.spot.position.set(4.2, 2.4, 0); this.spotT.position.set(60, -6, 0); this.body.add(this.spot, this.spotT); this.spot.target = this.spotT;
  }
  pose(x: number, y: number, z: number, heading = 0, pitch = 0, roll = 0) {
    this.g.visible = true; this.body.rotation.set(roll, 0, pitch, "XYZ"); this.g.rotation.set(0, heading, 0);
    const gear = Jet.GEAR.clone().applyEuler(this.body.rotation); this.g.position.set(x, y, z); this.body.position.copy(gear).multiplyScalar(-1);
  }
  /** wheels turned by `dist` metres rolled (main and nose spin separately: main gear touches first) */
  spin(mainDist: number, noseDist = mainDist) { for (const w of this.wheels) w.p.rotation.x = (w.main ? mainDist : noseDist) / Math.max(0.2, w.r); }
  /** lights: landing light brightness 0..1, beacon blink time */
  lit(land: number, t: number, nav = 1) {
    this.lights[0].visible = this.lights[1].visible = land > 0.01; this.lights[0].material.opacity = this.lights[1].material.opacity = land;
    this.lights[2].material.opacity = this.lights[3].material.opacity = nav; this.lights[4].material.opacity = (t % 1.2) < 0.12 ? 1 : 0.0;
    this.spot.intensity = land * 900; for (const f of this.fans) f.rotation.z = -t * 2.6;
  }
  /** world position of a point on the plane given in turned-model coords (x forward, y up, z right wing) */
  pt(p: V3) { this.g.updateMatrixWorld(true); return this.body.localToWorld(V(...p)); }
  /** main-gear wheel contact points (left, right) in world space */
  gearPts() { return [this.pt([1.14, 0.05, -2.65]), this.pt([1.14, 0.05, 2.65])]; }
}

// ---------------- grass ----------------
/** where the ground is paved (no grass): runway + shoulders, taxiway, stubs, apron, apron link, perimeter road */
const paved = (x: number, z: number) => (Math.abs(z) < 34 && x > RWY.x0 - 40 && x < RWY.x1 + 60) || (Math.abs(z - TWY_Z) < 14 && Math.abs(x) < 672) || ([-480, 0, 480].some((sx) => Math.abs(x - sx) < 14) && z < 0 && z > TWY_Z) ||
  (x > APRON.x0 - 2 && x < APRON.x1 + 2 && z > APRON.z0 - 30 && z < APRON.z1 + 2) || (Math.abs(x) < 72 && z > -152 && z < -108) || Math.abs(z - 192) < 6 || z < TERM_Z + 10;
/** scanned grass clumps (Poly Haven) on a fixed world grid around the camera: each cell has a hashed offset, size and
 *  turn, so a clump never moves when the camera does; far cells thin out by SHRINKING (no popping); a little wind sway */
export class Grass {
  ims: THREE.InstancedMesh[] = []; cap = 900; m4 = new THREE.Matrix4(); q = new THREE.Quaternion(); e = new THREE.Euler(); col = new THREE.Color();
  constructor(parent: THREE.Object3D, public wet: boolean) {
    for (const { geo, mat } of parts("grass")) { const m = (mat as THREE.MeshStandardMaterial).clone(); Object.assign(m, { transparent: false, alphaTest: 0.45, depthWrite: true, side: THREE.DoubleSide, roughness: wet ? 0.55 : 0.85 }); m.color.set(wet ? "#c0d89c" : "#e8f6c0");
      const im = new THREE.InstancedMesh(geo, m, this.cap); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 3).fill(1), 3); im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; parent.add(im); this.ims.push(im); }
  }
  at(t: number, cam: THREE.Camera, world: THREE.Object3D) {
    const c = world.worldToLocal(cam.position.clone()), f = world.worldToLocal(cam.position.clone().add(cam.getWorldDirection(V(0, 0, 0)))).sub(c); f.y = 0; f.normalize();
    const RAD = Math.min(70, 40 + c.y * 1.2), G = 0.5, nV = this.ims.length; const cnt = new Array(nV).fill(0); const sway = this.wet ? 0.16 : 0.07;
    const i0 = Math.floor((c.x - RAD) / G), i1 = Math.ceil((c.x + RAD) / G), j0 = Math.floor((c.z - RAD) / G), j1 = Math.ceil((c.z + RAD) / G);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const h1 = hash(i * 12.9898 + j * 78.233), h2 = hash(i * 39.346 + j * 11.135 + 3.1), h3 = hash(i * 73.156 + j * 52.235 + 7.7);
      const x = (i + h1) * G, z = (j + h2) * G, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); if (d > RAD || dx * f.x + dz * f.z < -4) continue; if (paved(x, z)) continue;
      const dens = d < 12 ? 1 : Math.max(0.08, 1 - (d - 12) / (RAD - 12)); const k = THREE.MathUtils.clamp((dens - h3) * 5, 0, 1); if (k <= 0.02) continue;
      const v = Math.floor(hash(i * 5.17 + j * 9.31) * nV) % nV; if (cnt[v] >= this.cap) continue;
      const sc = (0.75 + 0.7 * h1) * k * (1 + d * 0.012); const w = sway * Math.sin(t * 1.9 + h2 * 6.28 + x * 0.05);
      this.q.setFromEuler(this.e.set(w * 0.6, h3 * 6.28, w)); this.m4.compose(V(x, 0, z), this.q, V(sc, sc * (0.8 + 0.4 * h2), sc));
      const im = this.ims[v]; im.setMatrixAt(cnt[v], this.m4); this.col.setRGB(0.85 + 0.25 * h2, 0.9 + 0.15 * h1, 0.8 + 0.2 * h3); im.setColorAt(cnt[v], this.col); cnt[v]++; }
    this.ims.forEach((im, v) => { im.count = cnt[v]; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; });
  }
}

// ---------------- rain ----------------
/** falling streaks in a box that follows the camera; every position is a pure function of time */
export class Rain {
  n: number; geo = new THREE.BufferGeometry(); lines: THREE.LineSegments; pos: Float32Array;
  constructor(parent: THREE.Object3D, n = 5000, col = "#c8d2dc", op = 0.42) {
    this.n = n; this.pos = new Float32Array(n * 6); this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    this.lines = new THREE.LineSegments(this.geo, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, fog: true })); this.lines.frustumCulled = false; this.lines.renderOrder = 7; this.lines.layers.set(NOINK); parent.add(this.lines);
  }
  /** k 0..1 = amount; box W x H x W around `c`; wind tilts the streaks toward +x */
  at(t: number, c: THREE.Vector3, k = 1, W = 26, H = 16, len = 0.75, speed = 11, wind = 0.12, excl?: (x: number, y: number, z: number) => boolean) {
    const m = Math.round(this.n * k); this.geo.setDrawRange(0, m * 2);
    for (let i = 0; i < m; i++) { const hx = hash(i * 1.37 + 0.3), hz = hash(i * 2.71 + 0.7), hy = hash(i * 3.13 + 0.1), sp = speed * (0.85 + 0.3 * hash(i * 5.3));
      let x = c.x + (hx - 0.5) * W, z = c.z + (hz - 0.5) * W, y = c.y + H * 0.5 - (((t * sp + hy * H) % H) + H) % H; const j = i * 6; if (excl && (excl(x, y, z) || excl(x - wind * len, y + len, z))) { x = 0; y = -500; z = 0; }
      this.pos[j] = x; this.pos[j + 1] = y; this.pos[j + 2] = z; this.pos[j + 3] = x - wind * len; this.pos[j + 4] = y + len; this.pos[j + 5] = z; }
    this.geo.attributes.position.needsUpdate = true; this.lines.visible = m > 0;
  }
}

// ---------------- the set ----------------
export type BandaraOpts = { wx?: Wx; room?: Room; at?: { x: number; z: number; y?: number; rot: number }; shadowAt?: V3; shadowSize?: number; jets?: number; parked?: boolean; puddles?: boolean; fireTruck?: V3 | null; bus?: V3 | null; rainN?: number };
export class Bandara {
  root = new THREE.Group(); world = new THREE.Group(); sunDir = new THREE.Vector3(); sun!: THREE.DirectionalLight; jets: Jet[] = []; rain: Rain | null = null; room: RoomKit | null = null;
  glowT = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.18, "rgba(255,255,255,0.6)"); gr.addColorStop(0.5, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  wet: boolean; stormy: boolean; wx: Wx; atRot = 0; fire?: THREE.Object3D; busO?: THREE.Object3D; lightsK: number;
  constructor(public o: BandaraOpts = {}) {
    seedRnd(41); const wx = (this.wx = o.wx ?? "sun"), wet = (this.wet = wx === "rain" || wx === "storm" || wx === "damp"); this.stormy = wx === "rain" || wx === "storm"; const R = this.root, Wd = this.world; R.add(Wd);
    this.lightsK = wx === "rain" ? 1 : wx === "storm" ? 0.8 : wx === "cloud" ? 0.35 : wx === "damp" ? 0.16 : 0.12;
    this.lightDir(); this.ground(); this.runway(); this.airside(); this.terminal(o.room === "office" || o.room === "counter"); this.surroundings(); this.sky();
    for (let i = 0; i < (o.jets ?? 2); i++) { const j = new Jet(Wd, this.glowT); j.g.visible = false; this.jets.push(j); }
    if (o.fireTruck) { const f = mdl("firetruck"); const bx = new THREE.Box3().setFromObject(f), k = f.scale.x; f.position.set(...o.fireTruck); f.rotation.y = -Math.PI / 2; Wd.add(f); this.fire = f;
      // emergency lights: a red light bar at each end of the roof (two lamps each), white strobes, two red lights that
      // really light the wet ground and the people around the truck
      const sz = bx.getSize(V(0, 0, 0)), long = sz.x > sz.z ? "x" : "z", top = bx.max.y + 0.06, half = (long === "x" ? sz.x : sz.z) * 0.42, wide = (long === "x" ? sz.z : sz.x) * 0.34;
      const at = (a: number, b: number, y = top) => (long === "x" ? V(a, y, b) : V(b, y, a)).divideScalar(k);
      const lamp = (on: string) => new THREE.MeshStandardMaterial({ color: "#3a0806", emissive: on, emissiveIntensity: 0, roughness: 0.2, toneMapped: false });
      for (const e of [-1, 1]) { { const bar = new THREE.Mesh(new THREE.BoxGeometry(...(long === "x" ? [0.3, 0.12, wide * 2.2] : [wide * 2.2, 0.12, 0.3]) as [number, number, number]).scale(1 / k, 1 / k, 1 / k), std("#16181c", { roughness: 0.4 })); bar.position.copy(at(e * half, 0, top - 0.02)); f.add(bar); }
        for (const s2 of [-1, 1]) { const m = lamp(e * s2 > 0 ? "#ff2010" : "#ff3018"), me = new THREE.Mesh(new THREE.BoxGeometry(...(long === "x" ? [0.26, 0.14, wide * 0.8] : [wide * 0.8, 0.14, 0.26]) as [number, number, number]).scale(1 / k, 1 / k, 1 / k), m); me.position.copy(at(e * half, s2 * wide * 0.55, top + 0.05)); f.add(me);
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowT, color: "#ff2a18", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.position.copy(me.position); sp.scale.setScalar(2.4 / k); sp.layers.set(NOINK); sp.renderOrder = 9; f.add(sp); this.sirenL.push({ m, sp, ph: (e + 1) * 0.25 + (s2 + 1) * 0.125, strobe: false }); }
        const ws = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowT, color: "#ffffff", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); ws.position.copy(at(e * half, 0, top + 0.08)); ws.scale.setScalar(2.0 / k); ws.layers.set(NOINK); f.add(ws); this.sirenL.push({ m: null, sp: ws, ph: e > 0 ? 0 : 0.5, strobe: true });
        const pl = new THREE.PointLight("#ff2a14", 0, 34, 1.5); pl.position.copy(at(e * half * 1.2, 0, top + 0.4)); f.add(pl); this.sirenP.push(pl); }
    }
    if (o.bus) { const b = mdl("bus"); b.position.set(...o.bus); b.rotation.y = Math.PI / 2; Wd.add(b); this.busO = b; }
    this.lights();
    this.dunia = new Dunia({ root: R, world: Wd, wx, sunDirW: this.worldSun, hemi: this.hemi, skyMat: this.skyMat, indoor: false, hdr: true });
    if (this.stormy) this.rain = new Rain(R, o.rainN ?? (wx === "rain" ? 6000 : 3500));
    if (!o.room || o.room === "none") this.grass = new Grass(Wd, wet);
    if (o.room && o.room !== "none") { this.room = buildRoom(o.room, R, wx); this.setAt(o.at ?? { x: 0, z: 0, rot: 0 }); }
  }
  /** move the world so the room (at the origin, facing -z) sits at (x, y, z) in the airport, turned by rot about y */
  setAt(a: { x: number; z: number; y?: number; rot: number; pitch?: number; roll?: number }) {
    const m = new THREE.Matrix4().compose(V(a.x, a.y ?? 0, a.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(a.pitch ?? 0, a.rot, a.roll ?? 0, "YXZ")), V(1, 1, 1));
    this.world.matrixAutoUpdate = false; this.world.matrix.copy(m.invert()); this.world.matrixWorldNeedsUpdate = true; this.atRot = a.rot;
    const d = this.worldSun.clone().applyAxisAngle(V(0, 1, 0), -a.rot); this.sunDir.copy(d); if (this.sun) { this.sun.position.copy(this.sunAt).addScaledVector(d, 80); this.sun.target.position.copy(this.sunAt); }
  }
  worldSun = new THREE.Vector3(); sunAt = new THREE.Vector3();
  dunia!: Dunia; hemi!: THREE.HemisphereLight; skyMat!: THREE.MeshBasicMaterial;
  grass: Grass | null = null;
  time = 0;
  update(t: number, scene?: THREE.Scene, cam?: THREE.Camera) { this.time = t; this.skyFrame(scene); this.siren(t); this.dunia.tick(t, scene); if (this.grass && cam) this.grass.at(t, cam, this.world); }

  private ground() {
    const W = this.world, wet = this.wet;
    const gm = photoMat("leafy_grass", 2.4, { color: wet ? "#7aac5c" : "#82c052", roughness: wet ? 0.6 : 1, macro: pbr("aerial_grass_rock").map, macroTile: 46, macroK: 0.3, macroAvg: 0.36, mow: true });
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(5400, 5400).rotateX(-Math.PI / 2), gm); gp.receiveShadow = true; W.add(gp);
  }
  private runway() {
    const W = this.world, wet = this.wet, L = RWY.x1 - RWY.x0, cx = (RWY.x0 + RWY.x1) / 2;
    const am = photoMat("asphalt_02", 7, { color: wet ? "#7c8086" : "#d4d2ce", roughness: wet ? 0.38 : 1, ...deco, macro: noiseT, macroTile: 140, macroK: 0.35 });
    if (!(wet && this.o.puddles !== false)) W.add(decal(L + 60, RWY.w + 6, am, cx + 15, 0, 0.02)); // runway + blast pad (the wet mirror below replaces it: two layers 4 mm apart fight in the depth buffer far away)
    const sm = photoMat("asphalt_02", 5.3, { color: wet ? "#8a8e90" : "#e2ddd2", roughness: wet ? 0.45 : 1, ...deco, macro: noiseT, macroTile: 90, macroK: 0.4 });
    for (const s of [-1, 1]) W.add(decal(L, 7, sm, cx, s * (RWY.w / 2 + 6.5), 0.015)); // shoulders
    const pm = paintM(wet ? "#c8cacc" : "#e8e6e0"); if (wet) { pm.emissive.set("#8c9298"); pm.emissiveIntensity = 0.55; } // wet paint still reads white next to the mirror
    for (const s of [-1, 1]) W.add(decal(L, 0.9, pm, cx, s * (RWY.w / 2 - 1.2))); // edge lines
    const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(30, 0.9).rotateX(-Math.PI / 2), pm, 30); let n = 0; for (let x = RWY.x0 + 140; x < RWY.x1 - 60; x += 50) { dash.setMatrixAt(n++, new THREE.Matrix4().makeTranslation(x, 0.03, 0)); } dash.count = n; dash.receiveShadow = true; W.add(dash);
    for (const [x0, sgn] of [[RWY.x0, 1], [RWY.x1, -1]] as [number, number][]) {
      for (let i = 0; i < 16; i++) { const zz = (i < 8 ? -1 : 1) * (3 + (i % 8) * 2.45); W.add(decal(30, 1.8, pm, x0 + sgn * 21, zz)); } // threshold piano keys
      const nm = new THREE.MeshStandardMaterial({ map: numT(sgn > 0 ? "09" : "27"), color: "#cfcdc8", roughness: 0.9, envMapIntensity: 0.3, transparent: true, alphaTest: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); const num = decal(18, 9, nm, x0 + sgn * 60, 0, 0.032); num.rotation.z = sgn > 0 ? Math.PI / 2 : -Math.PI / 2; num.rotation.order = "XYZ"; num.rotation.set(-Math.PI / 2, 0, sgn > 0 ? Math.PI / 2 : -Math.PI / 2); W.add(num);
      for (const s of [-1, 1]) W.add(decal(45, 9, pm, x0 + sgn * 300, s * 10)); // aiming point
      for (const d of [150, 450, 600]) for (const s of [-1, 1]) for (let k = 0; k < (d === 150 ? 3 : d === 450 ? 2 : 1); k++) W.add(decal(22.5, 1.8, pm, x0 + sgn * d, s * (16 - k * 3)));
    }
    const km = new THREE.MeshBasicMaterial({ map: skidT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, color: wet ? "#bbbbbb" : "#ffffff" });
    const sk = decal(420, 22, km, RWY.x0 + 470, 0, 0.034); sk.renderOrder = 1; W.add(sk);
    // blast pad chevrons beyond the end
    const ym = paintM("#e8b830"); for (let k = 0; k < 2; k++) for (const s of [-1, 1]) { const c = decal(20, 1.4, ym, RWY.x1 + 12 + k * 14, s * 8); c.rotation.set(-Math.PI / 2, 0, s * 0.55); W.add(c); }
    if (wet && this.o.puddles !== false) { // the whole runway is a wet mirror: real reflections of the lights, the planes and the
      // sky, rippled by the rain, mixed with the dark asphalt scan; standing water (a noise mask) mirrors almost fully
      const asph = pbr("asphalt_02").map!, nz = noiseT.clone(); nz.wrapS = nz.wrapT = THREE.RepeatWrapping; nz.needsUpdate = true;
      const shader = { name: "WetRunway", uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { color: { value: new THREE.Color(1, 1, 1) }, tDiffuse: { value: null }, textureMatrix: { value: null }, tAsph: { value: null }, tNoise: { value: null }, uTime: { value: 0 }, uDamp: { value: 0 } }]),
        vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec2 vP; varying vec3 vW;
#include <common>
#include <fog_pars_vertex>
void main() { vUv = textureMatrix * vec4(position, 1.0); vP = position.xy; vW = (modelMatrix * vec4(position, 1.0)).xyz; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
        fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse, tAsph, tNoise; uniform float uTime, uDamp; varying vec4 vUv; varying vec2 vP; varying vec3 vW;
#include <common>
#include <fog_pars_fragment>
void main() {
  vec2 p = vP; float n1 = texture2D(tNoise, p / 70.0).r, n2 = texture2D(tNoise, p / 11.0 + 0.37).r;
  float pud = smoothstep(0.5, 0.66, n1 * 0.75 + n2 * 0.25 + 0.06 - 0.085 * uDamp);                  // standing water
  float ruts = (1.0 - smoothstep(2.0, 5.0, abs(abs(p.y) - 3.2))) * (1.0 - 0.5 * uDamp);                         // the wheel tracks hold water
  float wet = clamp(max(pud, 0.55 * ruts), 0.0, 1.0);
  vec2 rp = p * 0.55; vec2 rip = vec2(texture2D(tNoise, rp + vec2(uTime * 0.9, 0.0)).r - texture2D(tNoise, rp * 1.7 - vec2(0.0, uTime * 1.1)).r, texture2D(tNoise, rp + vec2(0.31, uTime * 0.8)).r - texture2D(tNoise, rp * 1.3 + vec2(uTime, 0.6)).r);
  vec4 uv = vUv; uv.xy += rip * 0.02 * uv.w * (1.2 - 0.7 * wet) * (1.0 - 0.92 * uDamp); // damp: no rain, the puddles lie still
  vec3 refl = texture2DProj(tDiffuse, uv).rgb, asph = texture2D(tAsph, p / 7.0).rgb * color;
  vec3 c = mix(asph * (0.42 + 0.26 * uDamp) + refl * (0.38 - 0.24 * uDamp), refl * 0.95 + asph * 0.04, wet);
  float ct = abs(normalize(cameraPosition - vW).y), fres = 0.04 + 0.96 * pow(1.0 - ct, 5.0);   // grazing view = a mirror
  vec3 sk = refl * 1.05;
  #ifdef USE_FOG
  sk += fogColor * 0.12;   // a little of the bright overcast horizon in the water film
  #endif
  c = mix(c, sk, clamp(fres * (0.75 + 0.25 * wet) * (1.0 - 0.72 * uDamp * (1.0 - wet)), 0.0, 0.92));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}` };
      const rw = new Reflector(new THREE.PlaneGeometry(L + 60, RWY.w + 6), { textureWidth: 1080, textureHeight: 1920, color: 0xffffff, clipBias: 0.003, shader });
      const um = rw.material as THREE.ShaderMaterial; um.fog = true; um.uniforms.tAsph.value = asph; um.uniforms.tNoise.value = nz; um.uniforms.color.value.set(this.wx === "damp" ? "#a2a4a8" : "#8e9298"); um.uniforms.uDamp.value = this.wx === "damp" ? 1 : 0; this.wetRwy = um;
      rw.rotation.x = -Math.PI / 2; rw.position.set(cx + 15, 0.024, 0); rw.camera.layers.enable(NOINK); rw.renderOrder = 1; W.add(rw);
    }
  }
  wetRwy: THREE.ShaderMaterial | null = null;
  sirenL: { m: THREE.MeshStandardMaterial | null; sp: THREE.Sprite; ph: number; strobe: boolean }[] = []; sirenP: THREE.PointLight[] = [];
  /** the fire truck's lights: red lamps rotating left-right-front-back, a double white strobe, red light on the ground */
  siren(t: number) { if (!this.sirenL.length) return;
    for (const L of this.sirenL) { const p = (((t * (L.strobe ? 1.6 : 2.2) + L.ph) % 1) + 1) % 1; const on = L.strobe ? (p < 0.05 || (p > 0.11 && p < 0.16) ? 1 : 0) : Math.max(0, Math.cos((p - 0.12) * Math.PI * 2)) ** 6;
      if (L.m) L.m.emissiveIntensity = 0.4 + 7 * on; L.sp.material.opacity = on; L.sp.visible = on > 0.02; }
    this.sirenP.forEach((pl, i) => { const p = (t * 2.2 + i * 0.5) % 1; pl.intensity = 160 * Math.max(0, Math.cos((p - 0.12) * Math.PI * 2)) ** 4; }); }
  private airside() {
    const W = this.world, wet = this.wet;
    const am = photoMat("asphalt_02", 6.2, { color: wet ? "#80848a" : "#cfccc6", roughness: wet ? 0.4 : 1, ...deco, macro: noiseT, macroTile: 120, macroK: 0.35 });
    W.add(decal(1320, 23, am, 0, TWY_Z, 0.018));
    for (const x of [-480, 0, 480]) W.add(decal(23, 92, am, x, TWY_Z / 2 - 1, 0.019));
    const yl = paintM("#e8b42a"); W.add(decal(1320, 0.3, yl, 0, TWY_Z)); for (const x of [-480, 0, 480]) W.add(decal(0.3, 92, yl, x, TWY_Z / 2 - 1));
    const cm = photoMat("concrete_floor_02", 5, { color: wet ? "#8e8e8a" : "#e8e6e2", roughness: wet ? 0.4 : 1, ...deco, macro: concreteT, macroTile: 20, macroK: 0.8, macroAvg: 0.6 });
    W.add(decal(APRON.x1 - APRON.x0, APRON.z1 - APRON.z0 + 18, cm, 0, (APRON.z0 + APRON.z1) / 2 - 9, 0.018));
    W.add(decal(140, 40, am, 0, -130, 0.017)); // apron link
    for (const x of [-150, 0, 150]) { W.add(decal(0.3, 70, yl, x, -215)); const p = airliner(x === 0 ? "teal" : "blue").g; p.rotation.y = Math.PI; p.position.set(x, 0, -230); if (this.o.parked !== false) W.add(p); } // parked at the gates, noses to the terminal
    for (const [x, z] of [[-60, -200], [-56, -198], [70, -206], [210, -190]]) { const c = mdl("cone"); c.position.set(x, 0, z); W.add(c); }
    // the fire station by the tower (two bays)
    const fs = new THREE.Group(); fs.position.set(420, 0, -200); W.add(fs); const wm = new THREE.MeshStandardMaterial({ map: rep(panelWallT, 4, 2), roughness: 0.7 });
    fs.add(box(36, 9, 18, wm, [0, 4.5, 0])); for (const x of [-9, 9]) fs.add(box(12, 6.5, 0.3, std("#b8261c", { roughness: 0.5 }), [x, 3.25, 9.05], false)); fs.add(box(38, 0.6, 20, std("#3a3d42"), [0, 9.3, 0]));
  }
  private terminal(inside = false) {
    const W = this.world; const T = new THREE.Group(); T.position.set(0, 0, TERM_Z - 20); W.add(T); T.visible = !inside;
    const gm = new THREE.MeshStandardMaterial({ map: rep(glassT, 14, 1), roughness: 0.12, metalness: 0.4, envMapIntensity: 1.3 });
    T.add(box(420, 18, 40, std("#d6d8dc", { map: rep(panelWallT, 40, 3) }), [0, 9, 0])); const front = new THREE.Mesh(new THREE.PlaneGeometry(400, 14), gm); front.position.set(0, 8, 20.05); T.add(front);
    T.add(box(432, 1.2, 52, std("#eef0f2", { roughness: 0.5 }), [0, 18.6, 4])); T.add(box(432, 0.6, 1.4, std("#5a6068", { roughness: 0.5 }), [0, 18.0, 30])); // roof slab + fascia
    for (let x = -200; x <= 200; x += 40) T.add(box(0.9, 18, 0.9, std("#e8eaec", { roughness: 0.4 }), [x, 9, 29.6])); // columns
    // jet bridges to the parked planes
    for (const x of [-150, 0, 150]) { T.add(box(4, 3.4, 26, std("#c9ccd0", { map: rep(panelWallT, 2, 6) }), [x - 6, 6, 33])); T.add(box(0.5, 6, 0.5, std("#5a5e64"), [x - 6, 3, 44])); }
    // sign over the entrance side (no airline name)
    const sT = canvasTex(1024, 128, (g) => { g.fillStyle = "#1a3a6a"; g.fillRect(0, 0, 1024, 128); g.fillStyle = "#fff"; g.font = "bold 74px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("TERMINAL 1", 512, 66); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(40, 5), new THREE.MeshStandardMaterial({ map: sT, roughness: 0.5, emissive: "#ffffff", emissiveMap: sT, emissiveIntensity: 0.25 })); sg.position.set(-120, 16.2, 30.8); T.add(sg);
    // the control tower: concrete shaft, a wide glass cab, a roof, an antenna mast
    const Tw = new THREE.Group(); Tw.position.copy(TOWER); W.add(Tw); const cm = std("#d8d6d0", { map: rep(panelWallT, 3, 8) });
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.2, 34, 24), cm); sh.position.y = 17; sh.castShadow = sh.receiveShadow = true; Tw.add(sh);
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 3.6, 2.6, 24), std("#e4e6e8")); fl.position.y = 35.3; Tw.add(fl);
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.0, 5, 24, 1, true), new THREE.MeshStandardMaterial({ color: "#3a5068", roughness: 0.08, metalness: 0.6, side: THREE.DoubleSide })); cab.position.y = 39.1; Tw.add(cab);
    const rf = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7.0, 1.1, 24), std("#f0f2f4")); rf.position.y = 42.1; Tw.add(rf); Tw.add(box(0.4, 9, 0.4, std("#c82a20"), [0, 47, 0])); Tw.add(box(6, 0.3, 0.3, std("#c8ccd0"), [0, 46, 0]));
    for (const y of [36.6, 41.5]) Tw.add(box(0.25, 0.25, 0.25, std("#222"), [0, y, 0], false));
  }
  private surroundings() {
    const W = this.world, wet = this.wet;
    // perimeter fence (south side and beyond the runway end): concrete posts + three wires
    const post = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 2.6, 0.14).translate(0, 1.3, 0), std("#9a9c9e", { roughness: 0.7 }), 900); let n = 0; const m4 = new THREE.Matrix4();
    for (let x = -1000; x <= 980; x += 4) { post.setMatrixAt(n++, m4.makeTranslation(x, 0, 160)); } for (let z = -300; z < 160; z += 4) post.setMatrixAt(n++, m4.makeTranslation(980, 0, z)); post.count = n; post.castShadow = true; W.add(post);
    const wm = std("#6a6c70", { roughness: 0.5, metalness: 0.5 }); for (const y of [0.8, 1.6, 2.4]) { W.add(box(1980, 0.025, 0.025, wm, [-10, y, 160], false)); W.add(box(0.025, 0.025, 460, wm, [980, y, -70], false)); }
    // palm trees: lines along the perimeter road, clusters near the terminal, a row past the runway end
    seedRnd(9); const palms: [number, number][] = [];
    for (let x = -980; x < 960; x += 26 + rnd() * 18) palms.push([x, 176 + rnd() * 10]);
    for (let z = -260; z < 150; z += 22 + rnd() * 14) palms.push([1000 + rnd() * 14, z]);
    for (let x = -260; x < 260; x += 30 + rnd() * 20) palms.push([x, TERM_Z - 46 - rnd() * 10]);
    for (let i = 0; i < 40; i++) palms.push([-900 + rnd() * 1800, 260 + rnd() * 300]);
    for (const [x, z] of palms) { const p = mdl(rnd() > 0.5 ? "palm" : "palm2", 0.8 + rnd() * 0.5); p.position.set(x, 0, z); p.rotation.y = rnd() * 6.28; W.add(p); }
    // street lights on the perimeter road and the apron edge
    for (let x = -900; x < 900; x += 90) { const l = mdl("streetlight"); l.position.set(x, 0, 170); l.rotation.y = Math.PI; W.add(l); }
    for (let x = -220; x <= 220; x += 55) { const l = mdl("streetlight", 1.4); l.position.set(x, 0, APRON.z1 + 6); W.add(l); }
    // the airport road + a few buildings beyond the fence (hangars, offices), then the hill ring
    const rd = photoMat("asphalt_02", 6, { color: wet ? "#7a7e84" : "#bdbab2", roughness: wet ? 0.4 : 1, ...deco }); W.add(decal(2000, 9, rd, 0, 192, 0.02));
    const hm = new THREE.MeshStandardMaterial({ map: rep(panelWallT, 8, 2), roughness: 0.6, color: "#cfd4da" });
    for (const [x, z, w, h, d] of [[-420, -300, 70, 16, 50], [-520, -300, 70, 16, 50], [560, -330, 40, 22, 30], [-700, -260, 60, 12, 40]]) { W.add(box(w, h, d, hm, [x, h / 2, z])); const r = new THREE.Mesh(new THREE.CylinderGeometry(d / 2, d / 2, w, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), std("#b8bcc2", { roughness: 0.5, metalness: 0.4 })); r.scale.set(1, 0.35, 1); r.position.set(x, h, z); W.add(r); }
    for (let i = 0; i < 18; i++) { const b = mdl(i % 3 ? "building2" : "building", 0.8 + rnd() * 0.8); b.position.set(-1200 + rnd() * 2400, 0, 620 + rnd() * 400); b.rotation.y = rnd() * 6; W.add(b); }
    // the hill ring
    const geo = new THREE.PlaneGeometry(1, 1, 160, 8); const p = geo.attributes.position, cols: number[] = [];
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, a = u * Math.PI * 2, r = 1700 + 500 * v, h = v * (90 + 160 * Math.max(0, Math.sin(a * 3 + 1) * 0.6 + Math.sin(a * 7) * 0.3 + Math.sin(a * 13) * 0.15)) * (1 - 0.3 * v);
      p.setXYZ(i, Math.cos(a) * r, h, Math.sin(a) * r); const k = 0.6 + 0.4 * v; cols.push(0.28 * k, 0.4 * k, 0.3 * k); }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals(); if (!this.stormy) W.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })));
  }
  /** the sky: a scanned HDR panorama drawn behind everything (a skybox at infinity, so it never parallaxes), turned so
   *  its sun sits where our sun light comes from; it also lights and reflects in everything (scene.environment) and sets
   *  the fog colour so the far ground melts into the real horizon. Rain and storm use the overcast sky, darkened. */
  hdr!: SkyHdr; skyK = 1; skyYaw = 0; skyMesh!: THREE.Mesh; skyU!: Record<string, THREE.IUniform>;
  private sky() {
    const wx = this.wx, wet = this.wet; this.hdr = skyHdr(wx === "sun" ? "sky_sun" : wx === "cloud" || wx === "damp" ? "sky_cloud" : "sky_dark");
    const target = { sun: 1.35, cloud: 1.0, storm: 0.4, rain: 0.32, damp: 0.82 }[wx]; const hl = this.hdr.horizon; this.skyK = target / (0.2126 * hl.r + 0.7152 * hl.g + 0.0722 * hl.b);
    this.skyMat = new THREE.MeshBasicMaterial(); // colour = lightning flash multiplier (Dunia writes it)
    this.skyU = { uMap: { value: this.hdr.tex }, uRot: { value: new THREE.Matrix3() }, uYaw: { value: 0 }, uK: { value: this.skyK }, uCap: { value: wx === "sun" ? 60 : 3 }, uTint: { value: new THREE.Color(1, 1, 1) },
      uFog: { value: new THREE.Color() }, uHaze: { value: this.stormy ? 0.24 : wx === "cloud" || wx === "damp" ? 0.07 : 0.04 }, uCon: { value: this.stormy ? 2.1 : 1.0 }, uMean: { value: Math.max(0.01, this.hdr.mean * this.skyK) }, uGrade: { value: this.stormy ? new THREE.Color(0.8, 0.88, 1.02) : new THREE.Color(1, 1, 1) } };
    const m = new THREE.ShaderMaterial({ uniforms: this.skyU, depthWrite: false, depthTest: false, side: THREE.BackSide, fog: false,
      vertexShader: `varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; gl_Position.z *= 0.99999; }`,
      fragmentShader: `uniform sampler2D uMap; uniform mat3 uRot; uniform float uYaw, uK, uCap, uHaze, uCon, uMean; uniform vec3 uTint, uFog, uGrade; varying vec3 vDir;
void main() { vec3 d = normalize(uRot * vDir); float c = cos(uYaw), s = sin(uYaw); d = vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z);
  vec2 uv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
  vec3 col = min(texture2D(uMap, uv).rgb * uK, vec3(uCap));
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col *= pow(max(l, 1e-4) / uMean, uCon - 1.0); col = min(col * uGrade, vec3(uCap)); // storm: darker cloud bellies, brighter gaps
  col = mix(col, uFog, 1.0 - smoothstep(-0.01, uHaze, d.y)); // the horizon melts into the same fog as the far ground (no band)
  gl_FragColor = vec4(col * uTint, 1.0);
  #include <colorspace_fragment>
}` });
    const sk = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), m); sk.frustumCulled = false; sk.renderOrder = -100; sk.layers.set(NOINK); this.root.add(sk); this.skyMesh = sk;
    // yaw: turn the panorama about y so its sun's azimuth matches the light's
    const hs = this.hdr.sun; this.skyYaw = Math.atan2(hs.z, hs.x) - Math.atan2(this.worldSun.z, this.worldSun.x);
  }
  /** per frame: sky orientation (rooms turn the world), lightning tint, environment light and fog colour */
  private skyFrame(scene?: THREE.Scene) {
    this.world.updateMatrixWorld(); const r = new THREE.Matrix3().setFromMatrix4(this.world.matrixWorld); this.skyU.uRot.value.copy(r).transpose(); this.skyU.uYaw.value = this.skyYaw;
    this.skyU.uTint.value.copy(this.skyMat.color);
    const hz = this.hdr.horizon.clone().multiplyScalar(this.skyK), fk = this.stormy ? 0.82 : 0.9; this.skyU.uFog.value.setRGB(hz.r * fk, hz.g * fk, hz.b * fk).multiply(this.skyU.uGrade.value);
    if (!scene) return; if (scene.fog) (scene.fog as THREE.FogExp2).color.copy(this.skyU.uFog.value);
    if (!this.room) { scene.environment = this.hdr.env; scene.environmentIntensity = this.envK * this.skyK; scene.environmentRotation.set(0, this.skyYaw, 0); }
    if (this.wetRwy) this.wetRwy.uniforms.uTime.value = this.time;
  }
  envK = 0.5;
  private lightDir() { this.worldSun.copy((this.wx === "sun" || this.wx === "damp" ? V(0.5, 0.46, 0.74) : V(0.3, 0.9, 0.4)).normalize()); }
  private lights() {
    const R = this.root, wx = this.wx, at = V(...(this.o.shadowAt ?? [0, 0, 0])), S = this.o.shadowSize ?? 40;
    const dir = this.worldSun.clone(); this.sunAt.copy(at);
    const I: Record<Wx, number> = { sun: 3.6, cloud: 1.3, storm: 0.8, rain: 0.55, damp: 2.5 };
    const sun = new THREE.DirectionalLight(wx === "sun" ? "#fff2de" : wx === "damp" ? "#fbf0e2" : "#e4ecf4", I[wx]); sun.position.copy(at).addScaledVector(dir, 80); sun.target.position.copy(at); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
    Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 10, far: 200 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.04; sun.shadow.radius = wx === "sun" ? 3 : wx === "damp" ? 5 : 8; R.add(sun, sun.target); this.sun = sun; this.sunDir.copy(dir);
    const H: Record<Wx, [string, string, number]> = { sun: ["#b8d4ff", "#7a8a58", 1.2], cloud: ["#c8d0dc", "#6a7260", 1.5], storm: ["#9aa6b6", "#4a5048", 1.3], rain: ["#8c98aa", "#3e443e", 1.15], damp: ["#c0d0e6", "#6a7858", 1.35] };
    const [a, b, k] = H[wx]; this.hemi = new THREE.HemisphereLight(a, b, k); R.add(this.hemi); const fill = new THREE.DirectionalLight("#a8c0ff", wx === "sun" || wx === "damp" ? 0.4 : 0.25); fill.position.set(-10, 8, -6); R.add(fill);
    // runway edge lights, threshold (green), end (red), approach lights before the threshold: glow sprites + small posts
    const W = this.world, K = this.lightsK, gl = (col: string, s: number, p: V3, op = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowT, color: col, transparent: true, opacity: op * K, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.scale.setScalar(s); sp.position.set(...p); sp.layers.set(NOINK); sp.renderOrder = 6; W.add(sp); };
    const fx = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.12, 0.42, 8).translate(0, 0.21, 0), std("#e8c030", { roughness: 0.5 }), 500); let n = 0; const m4 = new THREE.Matrix4();
    const put = (x: number, z: number) => { fx.setMatrixAt(n++, m4.makeTranslation(x, 0, z)); };
    for (let x = RWY.x0; x <= RWY.x1; x += 30) for (const s of [-1, 1]) { put(x, s * (RWY.w / 2 + 1.5)); gl(x > RWY.x1 - 600 ? "#ffcf80" : "#fff6e0", 2.2, [x, 0.5, s * (RWY.w / 2 + 1.5)]); }
    // in-pavement centreline lights (white, red/white over the last 900 m, red over the last 300 m) and the touchdown zone bars
    for (let x = RWY.x0 + 8, i = 0; x <= RWY.x1 - 4; x += 15, i++) { const left = RWY.x1 - x; gl(left < 300 ? "#ff3a2a" : left < 900 && i % 2 ? "#ff3a2a" : "#f4f8ff", 0.9, [x, 0.12, 0.6], 0.95); }
    for (let x = RWY.x0 + 60; x < RWY.x0 + 900; x += 30) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) gl("#f4f8ff", 0.7, [x, 0.1, s * (9 + k * 1.5)], 0.85);
    for (let z = -20; z <= 20; z += 4) { put(RWY.x0 - 3, z); gl("#40ff70", 2.0, [RWY.x0 - 3, 0.5, z]); put(RWY.x1 + 3, z); gl("#ff3020", 2.0, [RWY.x1 + 3, 0.5, z]); }
    for (let x = RWY.x0 - 60; x > RWY.x0 - 600; x -= 30) for (let k = -2; k <= 2; k++) { const h = 0.5 + (RWY.x0 - x) * 0.012; W.add(box(0.12, h, 0.12, std("#c82a20"), [x, h / 2, k * 1.2], false)); gl("#fff4d8", 1.6, [x, h + 0.2, k * 1.2]); }
    for (let k = 0; k < 4; k++) { const x = RWY.x0 + 300, z = -(RWY.w / 2 + 14 + k * 9); W.add(box(1.6, 0.9, 1.0, std("#d8d8d0"), [x, 0.45, z])); gl(k < 2 ? "#ffffff" : "#ff3020", 2.2, [x + 0.6, 0.6, z]); } // PAPI
    for (let x = -630; x <= 630; x += 60) for (const s of [-1, 1]) { put(x, TWY_Z + s * 12.5); gl("#3a7cff", 1.4, [x, 0.5, TWY_Z + s * 12.5], 0.9); } // taxiway edges (blue)
    fx.count = n; fx.castShadow = true; W.add(fx);
    if (wx !== "sun" && wx !== "damp") for (let x = -220; x <= 220; x += 55) gl("#ffd8a0", 6, [x, 1.4 * 9 - 0.6, APRON.z1 + 6 - 2.4], 0.8); // apron floodlights glow
  }
  /** rain + room per frame (call from act): `c` = the camera position */
  weather(t: number, cam: THREE.Camera, k = 1) { if (this.rain) this.rain.at(t, cam.position, k, 26, 16, 0.75, 11, 0.12, this.room?.inside); if (this.room) this.room.tick(t, cam); }
}

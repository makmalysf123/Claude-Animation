// The Bali villa of "Telepon Pak Wayan" v2 (user notes 2026-11-27: "change location, still on holiday" and "him in
// front of a villa drinking coffee at night"): a stone terrace in front of a thatched villa, an infinity pool that ends
// over a green slope down to the sea, a sun deck with two daybeds (right of the pool), a lounge chair + fire pit for the
// night. Props are downloaded Poly Haven models (daybeds, lounge chair, tables, tea set, lanterns, fire pit, sofa,
// frames, plants) and the coconut palms from the Garam film.
//   x: pool -8 .. 1.5, sun deck 1.5 .. 9 (both z -7 .. -2); terrace z -2 .. 8; villa front at z 8; sea at -z far below
//   day   sun, the couple on the daybeds facing the pool (-x), a guest swimming, a waiter on the terrace
//   night pool lights, lanterns and the fire pit (all shimmer), warm villa windows, Wayan in the lounge chair (coffee)
import * as THREE from "three";
import { canvasTex } from "../ketindihan2/sets";
import { hash } from "../../lib/acting";
import { NOINK } from "../bridge/ink";
import { mdl, pbr, skyTex } from "./models";
import { glow, seaN, thatchT, nightSkyT } from "./bali";
import { Birds, flick, shim, sway } from "./life";

type V3 = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const shad = <T extends THREE.Object3D>(o: T, cast = true) => { o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
const at = <T extends THREE.Object3D>(g: THREE.Object3D, o: T, p: V3, ry = 0) => { o.position.set(...p); o.rotation.y = ry; g.add(o); return o; };
const box = (g: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, p: V3, ry = 0) => at(g, shad(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)), p, ry);

// ---------------- layout (shared with the film) ----------------
export const POOL = { x0: -8, x1: 1.5, z0: -7, z1: -2, y: -0.08 };
/** the daybeds face the pool (-x); where each person sits (card x, z) and the seat height */
const BED_A: [number, number] = [3.55, -3.5], BED_B: [number, number] = [3.55, -6.0]; // daybed centres (z) — the people sit at their near ends
export const BED_W: [number, number] = [3.55, -4.0], BED_I: [number, number] = [3.55, -5.5], BED_SEAT = 0.42;
export const SIDE_T: V3 = [2.92, 0.49 * 0.5, -4.75]; // the little round table between the beds (top height)
/** night: the lounge chair in front of the villa, facing the sea (-z) */
export const LOUNGE: [number, number] = [0.9, 2.6], LOUNGE_SEAT = 0.42, CTABLE: V3 = [2.05, 0.49 * 0.75, 2.75];

const tileT = canvasTex(256, 256, (g) => { g.fillStyle = "#2a9ab0"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const b = 0.85 + 0.25 * hash(x * 7 + y * 13); g.fillStyle = `rgb(${(40 * b) | 0},${(170 * b) | 0},${(196 * b) | 0})`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); } });
tileT.wrapS = tileT.wrapT = THREE.RepeatWrapping;
const slopeT = canvasTex(512, 512, (g) => { g.fillStyle = "#4a7a3a"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 5000; i++) { const x = hash(i * 1.3) * 512, y = hash(i * 2.9) * 512, c = hash(i * 5.1); g.fillStyle = `rgba(${(40 + 60 * c) | 0},${(90 + 70 * c) | 0},${(30 + 30 * c) | 0},0.7)`; g.beginPath(); g.arc(x, y, 2 + 7 * hash(i * 3.7), 0, 7); g.fill(); } });
slopeT.wrapS = slopeT.wrapT = THREE.RepeatWrapping;

export class Vila {
  root = new THREE.Group(); sunDir = new THREE.Vector3(); night: boolean; glasses: THREE.Group[] = []; // [Wayan, wife]
  private water!: THREE.Mesh; private lamps: { l: THREE.PointLight; base: number; g?: THREE.Sprite; go?: number; fire?: boolean }[] = []; private fire: THREE.Sprite[] = [];
  private palms: THREE.Object3D[] = []; private birds?: Birds; private sea!: THREE.Mesh;
  constructor(o: { night?: boolean } = {}) {
    this.night = !!o.night; this.sunDir.copy(this.night ? V(-0.3, 0.55, -0.8) : V(0.6, 0.62, -0.5)).normalize();
    this.skyAndSea(); this.pool(); this.terrace(); this.villa(); this.furniture(); this.lights();
    if (!this.night) this.birds = new Birds(this.root, 6, V(-6, 14, -40), 22, 0.9);
  }
  private skyAndSea() {
    const g = this.root, n = this.night;
    const sk = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), n ? new THREE.MeshBasicMaterial({ map: nightSkyT, side: THREE.BackSide, fog: false }) : new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, color: new THREE.Color(0.85, 0.85, 0.85) }));
    sk.rotation.y = n ? 0.4 : 1.6; sk.layers.set(NOINK); g.add(sk);
    if (n) { const m = glow(g, "#fff6dc", 60, [220, 300, -760], 1); m.material.blending = THREE.NormalBlending; glow(g, "#9ab0e0", 200, [220, 300, -760], 0.3); }
    const sn = seaN.clone(); sn.repeat.set(140, 100); sn.needsUpdate = true;
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(2600, 1400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: n ? "#0c1e32" : "#2a8aa8", roughness: 0.32, metalness: 0.05, normalMap: sn, normalScale: new THREE.Vector2(0.3, 0.3), envMapIntensity: n ? 0.4 : 1 }));
    this.sea.position.set(0, -30, -740); g.add(this.sea);
    // the green slope from the pool edge down to the shore, palms on it, a strip of sand
    const L = Math.hypot(34, 29), sl = new THREE.Mesh(new THREE.PlaneGeometry(260, L).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: slopeT, color: n ? "#2a3440" : "#a8b898", roughness: 1 }));
    (sl.material as THREE.MeshStandardMaterial).map!.repeat.set(26, 5); sl.rotation.x = -Math.atan2(29, 34); sl.position.set(0, -0.8 - 14.5, -7.5 - 17); sl.receiveShadow = true; g.add(sl);
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(160, 8).rotateX(-Math.PI / 2), std(n ? "#6a6470" : "#ecd8b0", { roughness: 1 })); sand.position.set(0, -29.8, -45); g.add(sand);
    for (let i = 0; i < 26; i++) { const x = -62 + i * 5 + 2.5 * hash(i * 3.3), d = 3 + 26 * hash(i * 5.9), y = -0.8 - d * (29 / 34), z = -7.5 - d, p = mdl(i % 2 ? "coco" : "coco2", 0.8 + 0.4 * hash(i * 7.1)); at(g, p, [x, y, z], hash(i) * 6); this.palms.push(p); }
    for (let i = 0; i < 30; i++) { const d = 1.5 + 20 * hash(i * 2.3); at(g, mdl("shrub", 1.4 + hash(i) * 1.6), [-60 + i * 4.2, -0.8 - d * (29 / 34), -7.5 - d], hash(i * 9) * 6); }
    for (const [z, hMax, col, x0, x1] of [[-900, 110, n ? "#121a2c" : "#8fa8b4", -1400, -150], [-700, 60, n ? "#0c1220" : "#5f7f62", 200, 1300]] as [number, number, string, number, number][]) { // far headlands across the bay
      const N = 120, pos: number[] = [], idx: number[] = []; for (let i = 0; i <= N; i++) { const u = i / N, x = x0 + (x1 - x0) * u, e = Math.min(1, Math.min(u, 1 - u) * 5), h = hMax * e * (0.4 + 0.6 * Math.abs(Math.sin(i * 0.21 + z) * Math.cos(i * 0.07))); pos.push(x, -32, z, x, -30 + h, z); if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, fog: true }))); }
    for (const [x, z, r] of [[-70, -120, 0.3], [90, -160, 2.4], [-20, -260, 1.1]] as V3[]) { const b = at(g, mdl("boat", 1.3), [x, -30.1, z], r); this.palms.push(b); b.userData.boat = true; }
  }
  private pool() {
    const g = this.root, { x0, x1, z0, z1, y } = POOL, W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, depth = 1.3;
    const tile = new THREE.MeshStandardMaterial({ map: tileT.clone(), roughness: 0.3 }); tile.map!.repeat.set(W, 1); tile.map!.needsUpdate = true;
    box(g, W, 0.05, D, tile, [cx, y - depth, cz]); for (const [w, d, p] of [[W, 0.1, [cx, y - depth / 2, z1 + 0.05]], [0.1, D, [x0 - 0.05, y - depth / 2, cz]], [0.1, D, [x1 + 0.05, y - depth / 2, cz]]] as [number, number, V3][]) box(g, w, depth, d, tile, p);
    box(g, W, depth + 0.3, 0.2, std("#c8bca8", { roughness: 0.6 }), [cx, y - depth / 2 - 0.2, z0 - 0.1]); // the infinity edge (water spills over it)
    const sn = seaN.clone(); sn.repeat.set(5, 3); sn.needsUpdate = true;
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(W, D + 0.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: this.night ? "#1a7a9a" : "#1e8aa6", roughness: 0.24, metalness: 0.05, normalMap: sn, normalScale: new THREE.Vector2(0.06, 0.06), transparent: true, opacity: 0.9, emissive: this.night ? "#0a5a7a" : "#000000", envMapIntensity: 1.2 }));
    this.water.position.set(cx, y, cz - 0.1); this.water.renderOrder = 3; g.add(this.water);
    const spill = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.5), new THREE.MeshStandardMaterial({ color: this.night ? "#2a8aaa" : "#8ae0ea", roughness: 0.1, transparent: true, opacity: 0.6 })); spill.position.set(cx, y - 0.25, z0 - 0.21); g.add(spill);
    if (this.night) for (let i = 0; i < 4; i++) { const l = new THREE.PointLight("#5ad0ff", 4.5, 6, 1.6); l.position.set(x0 + 1.2 + i * 2.4, y - 0.7, z1 - 0.4); g.add(l); this.lamps.push({ l, base: 4.5 }); glow(g, "#7ae0ff", 0.5, [x0 + 1.2 + i * 2.4, y - 0.6, z1 - 0.15], 0.8); }
  }
  private terrace() {
    const g = this.root, stone = new THREE.MeshStandardMaterial({ ...pbr("marble_01", 6, 4), color: this.night ? "#b8ac9c" : "#efe4d0", roughness: 0.55 });
    box(g, 18, 0.3, 10, stone, [0, -0.15, 3]); box(g, 1, 0.3, 5, stone, [-8.5, -0.15, -4.5]); box(g, 7.5, 0.3, 5, stone, [5.25, -0.15, -4.5]);
    const cope = std("#d8ccb8", { roughness: 0.5 }); box(g, POOL.x1 - POOL.x0 + 0.2, 0.06, 0.3, cope, [(POOL.x0 + POOL.x1) / 2, 0.03, POOL.z1 + 0.15]);
    // planters with frangipani-ish shrubs and ferns along the sun deck edge, calathea and pachira by the villa
    for (const [x, z] of [[8.4, -6.5], [8.4, -2.6], [1.9, -6.6]] as [number, number][]) { at(g, mdl("planter", 0.9), [x, 0, z], Math.PI / 2); at(g, mdl("fern", 1.2), [x, 0.32, z]); }
    for (const [x, z, n, s] of [[-7.6, 7.2, "pachira", 1.2], [7.4, 7.2, "pachira", 1.0], [-3.9, 7.3, "calathea", 1.2], [4.9, 7.3, "calathea", 1.1], [-8.4, 1.0, "shrub", 1.3], [8.5, 1.5, "shrub", 1.4], [8.6, 4.5, "plant1", 1.2], [-8.5, 4.8, "plant1", 1.1]] as [number, number, string, number][])
      at(g, mdl(n, s), [x, 0, z], hash(x * 3 + z) * 6);
    for (const [x, z, n] of [[-10.5, -1, "coco2"], [10.8, -0.5, "coco"], [-11, 6, "coco"], [11.5, 7, "coco2"]] as [number, number, string][]) this.palms.push(at(g, mdl(n, 0.9), [x, -0.3, z], hash(x) * 6));
  }
  private villa() {
    const g = this.root, n = this.night, Z = 8.4, wall = new THREE.MeshStandardMaterial({ ...pbr("painted_plaster_wall", 5, 1.2), color: n ? "#e8dccb" : "#efe6d6", roughness: 1 });
    const wood = std("#4a2e1a", { roughness: 0.55 }), stoneW = new THREE.MeshStandardMaterial({ ...pbr("concrete_floor_02", 2, 1), color: "#8a8478", roughness: 0.9 });
    box(g, 20, 3.4, 0.3, wall, [0, 1.7, Z + 4.2]); for (const s of [-1, 1]) box(g, 0.3, 3.4, 4.2, wall, [s * 9.9, 1.7, Z + 2.1]);
    // the front: stone pillars + three big glass doors with wooden frames, interior visible
    for (const x of [-9.6, -3.2, 3.2, 9.6]) box(g, 0.6, 3.2, 0.5, stoneW, [x, 1.6, Z]);
    const glass = new THREE.MeshPhysicalMaterial({ color: "#c8dce4", transparent: true, opacity: n ? 0.08 : 0.18, roughness: 0.04, depthWrite: false });
    for (const cx of [-6.4, 0, 6.4]) { for (const k of [-1, 0, 1]) box(g, 0.08, 2.9, 0.1, wood, [cx + k * 2.95, 1.45, Z]); box(g, 6, 0.1, 0.1, wood, [cx, 2.9, Z]); box(g, 6, 0.08, 0.12, wood, [cx, 0.04, Z]);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 2.85), glass); gl.position.set(cx, 1.45, Z); g.add(gl); }
    // inside: floor, sofa, coffee table, frames, lamp glow
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(19.5, 4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ ...pbr("laminate_floor_02", 5, 1), color: "#9a7a5a", roughness: 0.5 })); fl.position.set(0, 0.002, Z + 2.1); g.add(fl);
    at(g, mdl("sofa", 1), [-6.2, 0, Z + 3.4], 0); at(g, mdl("mtable", 0.9), [-6.2, 0, Z + 2.2]); at(g, mdl("sofa", 1), [6.4, 0, Z + 3.4], 0); at(g, mdl("plant1", 1.1), [-2.2, 0, Z + 3.6]); at(g, mdl("vase", 1.3), [-6.2, 0.4, Z + 2.2]);
    for (const [x, n] of [[-6.2, "hframe1"], [6.4, "hframe2"], [0.8, "frame1"]] as [number, string][]) { const f = mdl(n, 1); const G = new THREE.Group(); G.add(f); G.position.set(x, 1.9, Z + 4.03); G.rotation.y = Math.PI; g.add(G); }
    const ceilIn = new THREE.Mesh(new THREE.PlaneGeometry(19.5, 4.2).rotateX(Math.PI / 2), std("#d8c8b0")); ceilIn.position.set(0, 3.2, Z + 2.1); g.add(ceilIn);
    // the thatched (alang-alang) roof with a deep overhang over the terrace, on wooden posts
    for (const x of [-9.6, -4.8, 0, 4.8, 9.6]) box(g, 0.18, 3.3, 0.18, wood, [x, 1.65, 5.6]);
    box(g, 20, 0.2, 0.25, wood, [0, 3.3, 5.6]);
    const roofM = new THREE.MeshStandardMaterial({ map: thatchT, color: "#c8a868", roughness: 1, side: THREE.DoubleSide }); roofM.map!.repeat.set(6, 2);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(21.5, 0.45, 9.5), roofM); roof.position.set(0, 4.3, 9.2); roof.rotation.x = 0.3; g.add(shad(roof));
    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(9.5, 3.4, 4, 1).rotateY(Math.PI / 4), roofM); roof2.scale.set(1.2, 1, 0.55); roof2.position.set(0, 6.6, 11); g.add(shad(roof2));
    // lanterns: two big wooden floor lanterns by the steps, little hanging lanterns on the posts
    for (const x of [-4.8, 4.8]) at(g, mdl("lantern_w", 1.6), [x + 0.5, 0, 6.6]);
    for (const x of [-9.6, -4.8, 4.8, 9.6]) at(g, mdl("lantern", 1), [x, 2.25, 5.35]);
    if (n) { // warm light inside the villa
      for (const x of [-6, 0, 6]) { const l = new THREE.PointLight("#ffc07a", 11, 9, 1.4); l.position.set(x, 2.6, Z + 2.2); g.add(l); this.lamps.push({ l, base: 11 }); }
      for (const x of [-4.8, 4.8]) { const l = new THREE.PointLight("#ffa850", 2.2, 5, 1.6); l.position.set(x + 0.5, 0.55, 6.6); g.add(l); this.lamps.push({ l, base: 2.2, g: glow(g, "#ffb060", 0.9, [x + 0.5, 0.5, 6.6]), go: 0.8, fire: true }); }
      for (const x of [-9.6, -4.8, 4.8, 9.6]) { const l = new THREE.PointLight("#ffb060", 1.4, 4.5, 1.6); l.position.set(x, 2.1, 5.2); g.add(l); this.lamps.push({ l, base: 1.4, g: glow(g, "#ffc070", 0.6, [x, 2.1, 5.3]), go: 0.9, fire: true }); }
    }
  }
  private furniture() {
    const g = this.root, n = this.night;
    // sun deck: two daybeds facing the pool, a round side table between them, towels
    for (const [x, z] of [BED_A, BED_B]) at(g, mdl("daybed", 1), [x + 0.2, 0, z], -Math.PI / 2); // backrest on +x, the open side faces the pool
    at(g, mdl("ctable", 0.5), [SIDE_T[0], 0, SIDE_T[2]]);
    const glassM = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.02, transmission: 1, thickness: 0.01, ior: 1.45, transparent: true, opacity: 0.35 });
    for (const k of [0, 1]) { const G = new THREE.Group(); G.position.set(SIDE_T[0] - 0.1, SIDE_T[1], SIDE_T[2] + (k ? -0.14 : 0.14)); g.add(G); this.glasses.push(G); // iced juice, the film puts them in their hands
      const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.14, 20), glassM); c1.position.y = 0.07; G.add(c1); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.027, 0.1, 20), std(k ? "#f58a3a" : "#e8c040", { roughness: 0.2, emissive: "#3a1a00" })); d.position.y = 0.052; G.add(d);
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.17, 0.006), std("#e83a4a")); st.position.set(0.01, 0.13, 0); st.rotation.z = 0.25; G.add(st); const lime = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.006, 16), std("#8ac83a", { roughness: 0.5 })); lime.position.set(0.03, 0.14, 0); lime.rotation.z = 1.3; G.add(lime); }
    at(g, mdl("pillows", 1), [BED_A[0] + 0.5, 0.45, BED_A[1] + 0.55], -Math.PI / 2); at(g, mdl("pillows", 1), [BED_B[0] + 0.5, 0.45, BED_B[1] - 0.55], -Math.PI / 2);
    // terrace: the patio set, the lounge chair with its side table + tea set, the fire pit
    at(g, mdl("patio", 1), [-5.6, 0, 2.6], 0.4); at(g, mdl("lounge", 1), [LOUNGE[0], 0, LOUNGE[1] + 0.15], Math.PI);
    at(g, mdl("ctable", 0.75), [CTABLE[0], 0, CTABLE[2]]); at(g, mdl("teaset", 0.7), [CTABLE[0], CTABLE[1], CTABLE[2]], 0.5);
    at(g, mdl("firepit", 1), [-1.1, 0.19, 0.9]);
    if (n) { // the fire: flickering flame sprites + a warm light
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, r = i ? 0.22 : 0; this.fire.push(glow(g, i % 2 ? "#ff8a2a" : "#ffc060", 0.55, [-1.1 + r * Math.cos(a), 0.45, 0.9 + r * Math.sin(a)], 0.9)); }
      const l = new THREE.PointLight("#ff9a40", 5, 7, 1.5); l.position.set(-1.1, 0.8, 0.9); g.add(l); this.lamps.push({ l, base: 5, fire: true });
    }
  }
  private lights() {
    const g = this.root, n = this.night, tgt = V(1, 0.8, 0);
    const sun = new THREE.DirectionalLight(n ? "#8aa0d8" : "#fff0d8", n ? 0.4 : 3.2); sun.position.copy(tgt).addScaledVector(this.sunDir, 30); sun.target.position.copy(tgt); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 5, far: 80 }); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3; g.add(sun, sun.target);
    g.add(new THREE.HemisphereLight(n ? "#2a3a6a" : "#d0e4ff", n ? "#2a2018" : "#c8b088", n ? 0.45 : 1.0));
  }
  update(t: number) {
    const w = this.water.material as THREE.MeshStandardMaterial; w.normalMap!.offset.set(t * 0.01, t * 0.017); if (this.night) w.emissiveIntensity = 0.8 + 0.12 * Math.sin(t * 1.3);
    (this.sea.material as THREE.MeshStandardMaterial).normalMap!.offset.set(t * 0.003, t * 0.008);
    this.lamps.forEach((L, i) => { const k = L.fire ? flick(t, i) : shim(t, i, 0.06); L.l.intensity = L.base * k; if (L.g) L.g.material.opacity = (L.go ?? 1) * Math.min(1.2, k); });
    this.fire.forEach((f, i) => { const k = flick(t * 1.3, i * 3); f.scale.set(0.45 * k, 0.75 * k * (1 + 0.3 * Math.sin(t * 9 + i)), 1); f.position.y = 0.42 + 0.06 * Math.sin(t * 7 + i * 2); });
    this.palms.forEach((p, i) => { if (p.userData.boat) { p.position.y = -30.1 + 0.15 * Math.sin(t * 1.1 + i); p.rotation.z = 0.04 * Math.sin(t * 0.9 + i); } else sway(p, t, i, 0.018); });
    this.birds?.update(t);
  }
}

// The evening taxi ride of "Telepon Pak Wayan": a Bali street at dusk (shophouses, a split temple gate, palms, lit
// streetlights, scooters) and the taxi, built here (no car model in the project). The car points to -z.
//   inside  the car stays at the origin and the street slides past (+z), looped every SEG metres; cameras sit inside
//   outside the street stays and the car drives along the road: carZ(t) gives its position (for the passing shot)
// Car layout (right-hand drive, as in Indonesia): driver front right (x = +0.38), Wayan rear left, his wife rear right.
// Everything is a pure function of t.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { canvasTex, LiveTex } from "../ketindihan2/sets";
import { hash } from "../../lib/acting";
import { NOINK } from "../bridge/ink";
import { mdl, pbr } from "./models";

type V3 = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const shad = <T extends THREE.Object3D>(o: T, cast = true) => { o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
const at = <T extends THREE.Object3D>(g: THREE.Object3D, o: T, p: V3, ry = 0) => { o.position.set(...p); o.rotation.y = ry; g.add(o); return o; };
const box = (g: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, p: V3, rot: V3 = [0, 0, 0]) => { const o = at(g, shad(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)), p); o.rotation.set(...rot); return o; };
const rbox = (g: THREE.Object3D, w: number, h: number, d: number, r: number, m: THREE.Material, p: V3, rot: V3 = [0, 0, 0]) => { const o = at(g, shad(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m)), p); o.rotation.set(...rot); return o; };
const glowT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const glow = (g: THREE.Object3D, col: string, s: number, p: V3, op = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.scale.setScalar(s); sp.position.set(...p); sp.layers.set(NOINK); sp.renderOrder = 6; g.add(sp); return sp; };

export const SEG = 72, ROAD_W = 7.2, SPEED = 9, WORLD_X = 1.8; // the road is shifted so the taxi drives in the LEFT lane (Indonesia) // m, m, m/s (about 32 km/h)
/** rear seat card spots (x, z) in car space and the seat cushion height */
export const REAR_L: [number, number] = [-0.4, 0.62], REAR_R: [number, number] = [0.4, 0.62], DRIVER: [number, number] = [0.38, -0.32], SEAT_Y = 0.5;

const duskT = canvasTex(1024, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#14204a"); gr.addColorStop(0.3, "#3a3f78"); gr.addColorStop(0.42, "#8a5a8a"); gr.addColorStop(0.47, "#e88a5a"); gr.addColorStop(0.5, "#f8c07a"); gr.addColorStop(0.53, "#3a3048"); gr.addColorStop(1, "#1a1820"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 40; i++) { const x = hash(i * 3.1) * 1024, y = 150 + hash(i * 5.3) * 90, w = 60 + hash(i * 7.7) * 160; g.fillStyle = `rgba(${230 + 20 * hash(i)},${130 + 60 * hash(i * 2)},${120 + 40 * hash(i * 9)},0.28)`; g.beginPath(); g.ellipse(x, y, w, 6 + 6 * hash(i * 4.1), 0, 0, 7); g.fill(); }
  for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(255,255,240,${0.3 + 0.5 * hash(i * 6.6)})`; g.fillRect(hash(i * 1.9) * 1024, hash(i * 8.3) * 120, 1.5, 1.5); } });
const meterT = new LiveTex(256, 96);
const signT = canvasTex(256, 64, (g) => { g.fillStyle = "#f4f2ea"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#1a5a6a"; g.font = "bold 44px Arial"; g.textAlign = "center"; g.fillText("TAKSI", 128, 48); });
const stoneT = canvasTex(256, 256, (g) => { g.fillStyle = "#8a6a5a"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 16) for (let x = (y / 16) % 2 ? 0 : 16; x < 256; x += 32) { const k = 0.85 + 0.3 * hash(x * 1.3 + y * 2.1); g.fillStyle = `rgb(${(150 * k) | 0},${(92 * k) | 0},${(70 * k) | 0})`; g.fillRect(x + 1, y + 1, 30, 14); } });
stoneT.wrapS = stoneT.wrapT = THREE.RepeatWrapping;

export type JalanOpts = { mode: "inside" | "outside"; carZ?: (t: number) => number; noFrontLeft?: boolean; noFront?: boolean };
export class Jalan {
  root = new THREE.Group(); sunDir = V(-0.2, 0.25, -0.95).normalize(); car = new THREE.Group(); frontL = new THREE.Group(); frontR = new THREE.Group(); fresh?: THREE.Object3D; dash?: THREE.Object3D; private world = new THREE.Group(); private segs: THREE.Group[] = [];
  private sweep!: THREE.PointLight; private scoots: { o: THREE.Object3D; lane: number; v: number; z0: number; lamp: THREE.Sprite }[] = []; private wheels: THREE.Object3D[] = [];
  constructor(public o: JalanOpts) {
    const g = this.root; g.add(this.world, this.car);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 48, 24), new THREE.MeshBasicMaterial({ map: duskT, side: THREE.BackSide, fog: false })); sky.rotation.y = Math.PI * 0.5; sky.layers.set(NOINK); g.add(sky);
    for (let k = -2; k < 4; k++) { const s = this.segment(k); if (k < 0 || k > 2) { const L: THREE.Object3D[] = []; s.traverse((o) => { if ((o as THREE.PointLight).isPointLight) L.push(o); }); L.forEach((o) => o.removeFromParent()); } this.segs.push(s); this.world.add(s); } // extra pieces carry no real lights (glows only) // six pieces: no empty end of the street in any direction
    this.world.position.x = WORLD_X; this.backdrop();
    this.buildCar(); this.lights(); this.frontL.visible = !o.noFrontLeft && !o.noFront; this.frontR.visible = !o.noFront; if (this.fresh) this.fresh.visible = !o.noFront; if (this.dash) this.dash.visible = !o.noFront; // noFront: the dashboard camera shot (seats would fill the frame)
    for (let i = 0; i < 4; i++) { const o = mdl(i % 2 ? "scooter2" : "scooter"); o.rotation.y = 0; this.world.add(o); const lamp = glow(o, "#fff2d0", 1.6, [0, 0.9, 0.9], 0.9); lamp.scale.multiplyScalar(1 / o.scale.x); this.scoots.push({ o, lane: 1.7, v: 7 + 3 * hash(i * 2.3), z0: -60 + i * 37, lamp }); } // oncoming, nose first (+z), in the other lane
  }
  /** where each scooter is (car space) — the film seats a rider card on it, facing +z */
  riders() { return this.scoots.map((s) => ({ x: s.o.position.x + this.world.position.x, z: s.o.position.z + this.world.position.z })); }
  /** the town beyond the street: rows of taller buildings and palms behind the shophouses, hills + a volcano on the sky */
  private backdrop() {
    const g = this.root;
    for (const s of [-1, 1]) for (let i = 0; i < 30; i++) { const z = -230 + i * 13 + 5 * hash(i * 2.2 + s), x = WORLD_X + s * (22 + 18 * hash(i * 4.4 + s * 3)), n = ["town_a", "town_c", "town_d", "town_h", "building"][Math.floor(hash(i * 5.5 + s) * 5)];
      at(g, mdl(n, n === "building" ? 0.6 + 0.3 * hash(i) : 1.1 + 0.5 * hash(i * 1.1)), [x, 0, z], s > 0 ? -Math.PI / 2 : Math.PI / 2); if (i % 3 === 0) at(g, mdl("coco2", 1.0 + 0.3 * hash(i * 7)), [x - s * 6, 0, z + 5], hash(i) * 6); }
    for (const z of [-250, 160]) for (let i = 0; i < 9; i++) at(g, mdl(i % 2 ? "town_c" : "building", i % 2 ? 1.4 : 0.8), [WORLD_X - 40 + i * 10, 0, z + 6 * hash(i * 3.1)], z > 0 ? Math.PI : 0);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 600).rotateX(-Math.PI / 2), std("#4a4650", { roughness: 1 })); ground.position.set(0, -0.02, -40); g.add(ground);
    for (const [x, z, r, h] of [[-160, -420, 180, 120], [140, -380, 160, 70], [60, 400, 200, 90], [-200, 300, 150, 60]] as [number, number, number, number][]) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 24, 1, true), new THREE.MeshBasicMaterial({ color: "#2a2848", fog: true })); m.position.set(x, h / 2 - 2, z); g.add(m); }
  }
  /** one SEG-long piece of street centred on z = -k * SEG */
  private segment(k: number) {
    const g = new THREE.Group(), z0 = -k * SEG;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, SEG).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ ...pbr("asphalt_02", 2, 20), color: "#9a98a0", roughness: 0.75 })); road.position.set(0, 0, z0); road.receiveShadow = true; g.add(road);
    const line = std("#e8e4d4", { roughness: 0.6 }); for (let z = -SEG / 2; z < SEG / 2; z += 6) box(g, 0.12, 0.004, 3, line, [0, 0.003, z0 + z]);
    for (const s of [-1, 1]) { box(g, 2.4, 0.16, SEG, new THREE.MeshStandardMaterial({ ...pbr("concrete_floor_02", 1, 24), color: "#b8b0a4", roughness: 0.9 }), [s * (ROAD_W / 2 + 1.2), 0.08, z0]); box(g, 0.18, 0.2, SEG, std("#d8d0c0"), [s * (ROAD_W / 2 + 0.09), 0.1, z0]); }
    // shophouses both sides (fronts face the road), with warm lit windows/shopfronts
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = z0 - SEG / 2 + 6 + i * 12 + (s > 0 ? 4 : 0); if (s < 0 && i === 2 && k % 2 === 0) { this.gate(g, -(ROAD_W / 2 + 4.5), z); continue; }
      this.ruko(g, s, z, k * 7 + i * 3 + (s > 0 ? 1 : 0)); }
    // palms between the houses, streetlights on the right kerb every 24 m
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; at(g, mdl(i % 3 ? "palm" : "coco", 0.8 + 0.2 * hash(k * 9 + i)), [s * (ROAD_W / 2 + 1.6), 0.16, z0 - SEG / 2 + 4 + i * 12], hash(i * 3.3 + k) * 6); }
    for (let i = 0; i < 3; i++) { const z = z0 - SEG / 2 + 6 + i * 24, x = ROAD_W / 2 + 0.6; const o = mdl("streetlight"); o.rotation.y = -Math.PI / 2; at(g, o, [x, 0.16, z], -Math.PI / 2); glow(g, "#ffd8a0", 2.4, [x - 1.6, 7.0, z], 0.9);
      const l = new THREE.PointLight("#ffcc88", 2.5, 16, 1.5); l.position.set(x - 1.6, 6.6, z); g.add(l); }
    return g;
  }
  /** a two-storey shophouse (ruko) facing the road: plaster front, a lit shop below with a sign, a tiled overhang,
   *  windows above, a terracotta roof; colours vary by seed */
  private ruko(g: THREE.Group, s: number, z: number, seed: number) {
    seed = Math.abs(seed);
    const cols = ["#e8dcc4", "#d8c0a0", "#c8d4c8", "#e4c8a8", "#d0c8d8", "#f0e4cc"], tiles = ["#a8482a", "#8a3a26", "#b45a34"], w = 10, d = 9, h = 7.4, x = s * (ROAD_W / 2 + 2.4 + d / 2), face = s * (ROAD_W / 2 + 2.4);
    const wall = new THREE.MeshStandardMaterial({ ...pbr("painted_plaster_wall", 3, 2), color: cols[seed % cols.length], roughness: 1 }), tile = std(tiles[seed % 3], { roughness: 0.85 });
    box(g, d, h, w - 0.3, wall, [x, 0.16 + h / 2, z]);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(d, w) * 0.5, 2.4, 4).rotateY(Math.PI / 4), tile); roof.scale.set(d / Math.hypot(d, w) * 1.42, 1, (w - 0.3) / Math.hypot(d, w) * 1.42); roof.position.set(x, 0.16 + h + 1.2, z); g.add(shad(roof));
    const ov = box(g, 1.6, 0.08, w - 0.4, tile, [face - s * 0.7 * -1 - s * 0.0, 3.3, z], [0, 0, s * 0.22]); ov.position.x = face - s * 0.75;
    const shop = new THREE.Mesh(new THREE.PlaneGeometry(w - 1.6, 2.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.08, 0.66), toneMapped: false })); shop.position.set(face - s * 0.01, 1.5, z); shop.rotation.y = -s * Math.PI / 2; g.add(shop);
    for (let j = 0; j < 4; j++) { const sh = box(g, 0.05, 2.6, 0.08, std("#3a3a3a"), [face - s * 0.02, 1.5, z - (w - 1.6) / 2 + j * (w - 1.6) / 3]); void sh; }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(w - 1.2, 0.7), new THREE.MeshStandardMaterial({ color: ["#c83a2a", "#2a6aa8", "#e8b030", "#3a8a4a"][seed % 4], roughness: 0.5, emissive: "#201008" })); sign.position.set(face - s * 0.03, 3.05, z); sign.rotation.y = -s * Math.PI / 2; g.add(sign);
    for (let j = 0; j < 3; j++) { const wy = 5.3, wz = z - 3 + j * 3, lit = hash(seed * 3.3 + j) > 0.4; const wn = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), lit ? new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 0.95, 0.6), toneMapped: false }) : std("#2a3040", { roughness: 0.2 })); wn.position.set(face - s * 0.02, wy, wz); wn.rotation.y = -s * Math.PI / 2; g.add(wn); box(g, 0.08, 1.6, 1.6, std("#f4f0e8"), [face + s * 0.03, wy, wz]).scale.set(1, 1, 1); }
    const pl = new THREE.PointLight("#ffbe78", 1.6, 8, 1.6); pl.position.set(face - s * 1.2, 1.8, z); g.add(pl);
  }
  /** a candi bentar: the Balinese split gate, two stepped brick towers with a gap between */
  private gate(g: THREE.Group, x: number, z: number) {
    const m = new THREE.MeshStandardMaterial({ map: stoneT, color: "#e8c8b0", roughness: 0.9 }), dark = std("#5a5048", { roughness: 0.95 });
    for (const s of [-1, 1]) { const G = new THREE.Group(); G.position.set(x, 0.16, z + s * 1.6); g.add(G);
      for (let i = 0; i < 6; i++) { const w = 2.2 - i * 0.3, h = 0.9 - i * 0.04; box(G, w, h, w * 0.8, i % 2 ? dark : m, [0, 0.9 * i + h / 2, s * (w * 0.4 - 1.1) * 0.5]); } }
    box(g, 0.6, 0.1, 4.2, std("#7a6a5a"), [x + 2.2, 0.21, z]);
  }
  private buildCar() {
    const C = this.car, paint = new THREE.MeshPhysicalMaterial({ color: "#f2f2ee", roughness: 0.3, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08 }), black = std("#16161a", { roughness: 0.5 }), trim = std("#2a2a30", { roughness: 0.6 }), W = 1.76;
    // lower body, hollow so the cabin is open: two thin side panels with the full profile, a hood block and a trunk block
    const ext = (sh: THREE.Shape, depth: number, x: number) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 12 }), paint); m.geometry.translate(0, 0, -depth / 2); m.geometry.rotateY(-Math.PI / 2); m.position.x = x; C.add(shad(m)); return m; };
    const side = new THREE.Shape(); side.moveTo(-2.3, 0.32); side.lineTo(-2.33, 0.62); side.quadraticCurveTo(-2.3, 0.8, -2.0, 0.84); side.lineTo(-0.95, 0.96); side.lineTo(1.55, 0.98); side.quadraticCurveTo(2.2, 0.97, 2.28, 0.86); side.lineTo(2.3, 0.34); side.lineTo(-2.3, 0.32);
    for (const s of [-1, 1]) ext(side, 0.05, s * (W / 2 - 0.05));
    const hood = new THREE.Shape(); hood.moveTo(-2.3, 0.32); hood.lineTo(-2.33, 0.62); hood.quadraticCurveTo(-2.3, 0.8, -2.0, 0.84); hood.lineTo(-0.95, 0.96); hood.lineTo(-0.95, 0.32); hood.lineTo(-2.3, 0.32); ext(hood, W - 0.12, 0);
    const trunk = new THREE.Shape(); trunk.moveTo(1.08, 0.32); trunk.lineTo(1.08, 0.975); trunk.lineTo(1.55, 0.98); trunk.quadraticCurveTo(2.2, 0.97, 2.28, 0.86); trunk.lineTo(2.3, 0.34); trunk.lineTo(1.08, 0.32); ext(trunk, W - 0.12, 0);
    for (const s of [-1, 1]) box(C, 0.02, 0.07, 4.5, std("#1a6a7a", { roughness: 0.4 }), [s * (W / 2 + 0.0), 0.66, 0]); // teal stripe on each flank only (v2 bug: a solid slab across the cabin read as a big blue block inside)
    box(C, W - 0.1, 0.16, 0.18, black, [0, 0.38, -2.36]); box(C, W - 0.1, 0.16, 0.16, black, [0, 0.38, 2.36]); // bumpers
    // greenhouse: pillars, roof, glass (side glass very clear so the street reads from inside)
    const glassM = new THREE.MeshPhysicalMaterial({ color: "#c8d8e0", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
    for (const s of [-1, 1]) { const x = s * (W / 2 - 0.08);
      box(C, 0.06, 0.07, 0.86, black, [x, 1.2, -0.62], [-0.656, 0, 0]); box(C, 0.06, 0.6, 0.06, black, [x, 1.2, 0.3]); box(C, 0.06, 0.08, 0.8, black, [x, 1.215, 1.275], [0.626, 0, 0]);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.46), glassM); sg.position.set(x, 1.2, 0.3); sg.rotation.y = Math.PI / 2; C.add(sg);
      box(C, 0.05, 0.03, 2.3, trim, [x, 0.98, 0.3]); // window sill trim
      const mir = rbox(C, 0.06, 0.1, 0.18, 0.02, paint, [s * (W / 2 + 0.06), 1.02, -0.85]); void mir; }
    rbox(C, W - 0.08, 0.06, 1.3, 0.03, paint, [0, 1.47, 0.32]); // roof
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.14, 0.82), glassM); ws.position.set(0, 1.21, -0.62); ws.rotation.set(0.915, 0, 0); C.add(ws);
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.14, 0.76), glassM); rw.position.set(0, 1.215, 1.275); rw.rotation.set(-0.944, 0, 0); C.add(rw);
    // roof sign
    rbox(C, 0.5, 0.15, 0.2, 0.03, std("#f4f2ea", { emissive: "#fff4d8", emissiveIntensity: 0.6 }), [0, 1.58, 0.35]); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.12), new THREE.MeshBasicMaterial({ map: signT, toneMapped: false })); p.position.set(0, 1.58, 0.35 + s * 0.101); p.rotation.y = s > 0 ? 0 : Math.PI; C.add(p); }
    // wheels
    const tyre = std("#121214", { roughness: 0.9 }), rim = std("#b8bcc4", { roughness: 0.3, metalness: 0.8 });
    for (const [x, z] of [[-1, -1.42], [1, -1.42], [-1, 1.42], [1, 1.42]]) { const w = new THREE.Group(); w.position.set(x * (W / 2 - 0.04), 0.32, z); C.add(w); this.wheels.push(w);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 28).rotateZ(Math.PI / 2), tyre); w.add(shad(t)); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.23, 10).rotateZ(Math.PI / 2), rim); w.add(r);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.05, 8, 20, Math.PI), black); arch.rotation.y = Math.PI / 2; arch.position.set(x * (W / 2 + 0.01), 0.32, z); C.add(arch); }
    // lights
    for (const s of [-1, 1]) { box(C, 0.36, 0.1, 0.05, new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.95, 1.8), toneMapped: false }), [s * 0.6, 0.72, -2.36]); glow(C, "#fff4dc", 1.1, [s * 0.6, 0.72, -2.45], 0.9);
      box(C, 0.34, 0.1, 0.05, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.1, 0.08), toneMapped: false }), [s * 0.62, 0.8, 2.34]); glow(C, "#ff3020", 0.6, [s * 0.62, 0.8, 2.42], 0.8); }
    const beam = new THREE.SpotLight("#fff2d8", 30, 30, 0.45, 0.5, 1.4); beam.position.set(0, 0.75, -2.4); beam.target.position.set(0, 0, -14); C.add(beam, beam.target);
    // ---------------- interior ----------------
    const cloth = new THREE.MeshStandardMaterial({ ...pbr("fabric_pattern_07", 2, 2), color: "#9a7452", roughness: 0.8 }) /* warm brown upholstery (v1 grey-blue read as a big blue block) */, plastic = std("#26262a", { roughness: 0.55 }), beige = std("#b8ad98", { roughness: 0.9 });
    box(C, W - 0.14, 0.04, 3.2, std("#202024", { roughness: 1 }), [0, 0.3, 0.1]); // floor
    box(C, W - 0.16, 0.02, 1.25, beige, [0, 1.43, 0.32]); // headliner
    for (const s of [-1, 1]) box(C, 0.04, 0.6, 2.2, beige, [s * (W / 2 - 0.1), 0.68, 0.3]); // door panels below the windows
    const D = new THREE.Group(); C.add(D); this.dash = D;
    // dashboard + instrument hood + steering wheel (right) + taxi meter + rear-view mirror
    rbox(D, W - 0.14, 0.26, 0.5, 0.06, plastic, [0, 0.86, -0.98]); rbox(D, 0.42, 0.1, 0.16, 0.04, plastic, [0.38, 1.02, -0.86]);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 10, 32), plastic); wheel.position.set(0.38, 0.98, -0.62); wheel.rotation.x = -0.42; D.add(shad(wheel)); box(D, 0.05, 0.05, 0.3, plastic, [0.38, 0.92, -0.72], [-0.42, 0, 0]);
    const meter = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.06), new THREE.MeshBasicMaterial({ map: meterT.tex, toneMapped: false })); meter.position.set(0.0, 1.03, -0.82); meter.rotation.x = -0.2; D.add(meter); rbox(D, 0.19, 0.08, 0.06, 0.01, plastic, [0, 1.03, -0.85], [-0.2, 0, 0]);
    rbox(D, 0.22, 0.06, 0.03, 0.01, plastic, [0, 1.36, -0.5]); box(D, 0.02, 0.06, 0.02, plastic, [0, 1.41, -0.5]);
    const fresh = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 4), std("#3ab060")); fresh.position.set(0.02, 1.26, -0.5); D.add(fresh); this.fresh = fresh;
    // seats: two front buckets, one rear bench (cushion top at SEAT_Y)
    for (const x of [-0.38, 0.38]) { const G = new THREE.Group(); C.add(G); if (x < 0) this.frontL = G; else this.frontR = G; rbox(G, 0.52, 0.12, 0.5, 0.05, cloth, [x, 0.46, -0.3]); rbox(G, 0.5, 0.62, 0.12, 0.05, cloth, [x, 0.8, -0.02], [-0.15, 0, 0]); rbox(G, 0.26, 0.16, 0.1, 0.04, cloth, [x, 1.2, 0.04], [-0.1, 0, 0]); }
    rbox(C, W - 0.2, 0.14, 0.52, 0.05, cloth, [0, SEAT_Y - 0.07, 0.68]); rbox(C, W - 0.2, 0.6, 0.12, 0.05, cloth, [0, 0.82, 0.98], [-0.18, 0, 0]);
    // dashboard lights glowing on the plastic
    const dl = new THREE.PointLight("#9ad0ff", 0.12, 1.2, 2); dl.position.set(0.3, 1.05, -0.8); C.add(dl);
  }
  private lights() {
    const g = this.root;
    g.add(new THREE.HemisphereLight("#6a6aa8", "#3a2a2a", 0.85));
    const sun = new THREE.DirectionalLight("#ffa070", 0.9); sun.position.copy(this.sunDir).multiplyScalar(40); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 5, far: 90 }); sun.shadow.bias = -0.0003; g.add(sun, sun.target);
    this.sweep = new THREE.PointLight("#ffcc88", 0, 5, 1.4); g.add(this.sweep); // a streetlight's glow passing over the passengers (inside mode)
    const cab = new THREE.PointLight("#ffd8b0", 0.08, 1.8, 2); cab.position.set(0, 1.0, 0.1); this.car.add(cab);
  }
  update(t: number) {
    const inside = this.o.mode === "inside", cz = inside ? 0 : this.o.carZ ? this.o.carZ(t) : 0, run = inside ? SPEED * t : -cz;
    this.car.position.z = cz;
    if (inside) { const off = ((run % SEG) + SEG) % SEG; this.world.position.z = off; } else this.world.position.z = 0;
    this.segs.forEach((s, k) => { s.position.z = 0; s.visible = true; void k; });
    for (const w of this.wheels) w.rotation.x = -run / 0.32;
    // scooters coming the other way in the left lane
    const span = SEG * 3; this.scoots.forEach((s) => { let z = s.z0 + s.v * t + (inside ? SPEED * t : 0); z = ((z + span) % span + span) % span - span + SEG / 2; s.o.position.set(s.lane, 0, z - this.world.position.z); });
    // inside: a streetlight passes every 24 m; its warm light slides over the cabin from front to back
    if (inside) { const ph = ((run + 6) % 24 + 24) % 24, zl = -12 + ph; this.sweep.position.set(1.8, 3.2, zl); this.sweep.intensity = 3.2 * Math.exp(-((zl - 0.3) ** 2) / 6); }
    meterT.draw("m" + Math.floor(t / 4), (g, w, h) => { g.fillStyle = "#0a0606"; g.fillRect(0, 0, w, h); g.fillStyle = "#ff3a2a"; g.font = "bold 58px monospace"; g.textAlign = "right"; g.fillText(String(87500 + Math.floor(t / 4) * 500).replace(/\B(?=(\d{3})+(?!\d))/g, "."), w - 10, 70); });
  }
}

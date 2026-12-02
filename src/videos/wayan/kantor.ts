// Office sets of "Telepon Pak Wayan" (all built here around scanned Poly Haven props and the desk/chair models):
//   office   the open-plan floor years earlier: rows of desks, young Wayan's desk at the origin facing the window wall
//            (-z, city outside), a wall clock and a desk calendar he keeps looking at; a corridor runs behind a glass
//            wall on +x (x 8.2 .. 10.6) with the town-hall poster and a second clock
//   komite   the global committee's boardroom: a long table, chairs, a big screen with a world map, a wall calendar
// opts.clock(t) gives the hours shown on the clocks (fast for the five-day montage); opts.day(t) the desk calendar
// page; opts.sun(t) 0..1 the daylight through the windows (time-lapse). All pure functions of t.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { canvasTex, LiveTex } from "../ketindihan2/sets";
import { hash } from "../../lib/acting";
import { NOINK } from "../bridge/ink";
import { mdl, pbr, skyTex } from "./models";
import { shim } from "./life";
import { glow } from "./bali";

type V3 = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const shad = <T extends THREE.Object3D>(o: T, cast = true) => { o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
const at = <T extends THREE.Object3D>(g: THREE.Object3D, o: T, p: V3, ry = 0) => { o.position.set(...p); o.rotation.y = ry; g.add(o); return o; };
const box = (g: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, p: V3, ry = 0) => at(g, shad(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)), p, ry);
const rbox = (g: THREE.Object3D, w: number, h: number, d: number, r: number, m: THREE.Material, p: V3, ry = 0) => at(g, shad(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m)), p, ry);
const plane = (g: THREE.Object3D, w: number, h: number, m: THREE.Material, p: V3, ry = 0) => at(g, new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), p, ry);

export const ROOM = { x0: -8, x1: 8.2, z0: -6, z1: 6, h: 3.0 }, CORR = { x0: 8.2, x1: 10.6, z0: -6, z1: 14 };
export const DESK_TOP = 0.75;
/** young Wayan's desk: he sits at (0, 0.55) facing -z; his phone lies at PHONE_AT */
export const WAYAN_SEAT: [number, number] = [0, 0.62], PHONE_AT: V3 = [0.28, DESK_TOP + 0.006, 0.12];
export const CLOCK_AT: V3 = [-1.2, 2.25, ROOM.z1 - 0.06], CAL_AT: V3 = [-0.42, DESK_TOP, 0.1];
export const NAMEPLATE_AT: V3 = [0.05, 0.75 + 0.02, -1.22];
export const POSTER_AT: V3 = [CORR.x0 + 0.07, 1.55, 3.2];

const posterT = canvasTex(600, 840, (g) => { // v3: a clear notice (v2 "TOWN HALL" on plain blue read as a blue panel with words)
  g.fillStyle = "#fbfaf6"; g.fillRect(0, 0, 600, 840); g.fillStyle = "#1c3a6e"; g.fillRect(0, 0, 600, 150); g.fillStyle = "#f4c23a"; g.fillRect(0, 150, 600, 12);
  g.textAlign = "center"; g.fillStyle = "#ffffff"; g.font = "bold 58px Arial"; g.fillText("PENGUMUMAN", 300, 98);
  // pictogram: a podium with a speaker and an audience
  g.fillStyle = "#1c3a6e"; g.fillRect(250, 250, 100, 90); g.beginPath(); g.arc(300, 222, 24, 0, 7); g.fill(); g.fillRect(284, 244, 32, 10);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 7; k++) { const x = 105 + k * 65, y = 390 + r * 46; g.fillStyle = r ? "#3a5a8e" : "#2a4a7e"; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.fillRect(x - 20, y + 14, 40, 22); }
  g.fillStyle = "#16161a"; g.font = "bold 52px Arial"; g.fillText("PERTEMUAN", 300, 540); g.fillText("SELURUH KANTOR", 300, 600);
  g.fillStyle = "#c8302a"; g.font = "bold 64px Arial"; g.fillText("HARI INI  14.00", 300, 700); g.fillStyle = "#3a3e46"; g.font = "36px Arial"; g.fillText("Aula Lantai 5", 300, 770);
});
const notesT = (seed: number) => canvasTex(300, 220, (g) => { g.fillStyle = "#f4f2ea"; g.fillRect(0, 0, 300, 220); g.fillStyle = ["#2a5aa8", "#c83a2a", "#3a8a4a"][seed % 3]; g.fillRect(0, 0, 300, 40); g.fillStyle = "rgba(40,40,50,0.5)"; for (let y = 60; y < 210; y += 22) g.fillRect(16, y, 200 + 60 * hash(seed + y), 8); });
const mapT = canvasTex(1600, 900, (g) => { // the boardroom screen: a dotted world map (dots on a lat/long grid, land from simple blobs) + a title
  g.fillStyle = "#0c1a30"; g.fillRect(0, 0, 1600, 900);
  const land = (x: number, y: number) => { const B: [number, number, number, number][] = [[330, 300, 170, 120], [420, 540, 90, 150], [800, 270, 120, 80], [840, 470, 110, 160], [1050, 300, 260, 130], [1180, 460, 60, 50], [1270, 620, 110, 60], [1320, 520, 40, 40]];
    return B.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1 + 0.25 * Math.sin(x * 0.05) * Math.cos(y * 0.04)); };
  for (let y = 120; y < 820; y += 16) for (let x = 100; x < 1500; x += 16) if (land(x, y)) { g.fillStyle = "#3a8ad8"; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  for (const [x, y] of [[300, 320], [860, 300], [1240, 520], [1180, 360], [450, 560]] as [number, number][]) { g.fillStyle = "#f4c23a"; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.strokeStyle = "rgba(244,194,58,0.5)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(1240, 520); g.stroke(); }
  g.fillStyle = "#ffffff"; g.font = "bold 64px Arial"; g.fillText("KOMITE GLOBAL", 100, 90); g.fillStyle = "#9ab8e0"; g.font = "40px Arial"; g.fillText("Rapat promosi Mitra Senior", 640, 90); });

export type KantorOpts = { room: "office" | "komite" | "mitra"; night?: boolean; clock?: (t: number) => number; day?: (t: number) => number; sun?: (t: number) => number };
export class Kantor {
  deskTop = 0.75; root = new THREE.Group(); sunDir = V(0.35, 0.55, -0.76).normalize(); private clocks: { h: THREE.Object3D; m: THREE.Object3D }[] = []; private cal = new LiveTex(256, 256);
  private sun!: THREE.DirectionalLight; private hemi!: THREE.HemisphereLight; private skyM!: THREE.MeshBasicMaterial; private ceil: THREE.PointLight[] = []; private panels: THREE.MeshBasicMaterial[] = []; private warm: { l: THREE.PointLight; base: number; g?: THREE.Sprite }[] = [];
  constructor(public o: KantorOpts) {
    const g = this.root; this.sky();
    if (o.room === "office") { this.office(); this.corridor(); } else if (o.room === "mitra") this.mitra(); else this.boardroom();
    this.lights();
  }
  private sky() { this.skyM = new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, color: new THREE.Color(0.8, 0.8, 0.8) }); const s = new THREE.Mesh(new THREE.SphereGeometry(600, 40, 20), this.skyM); s.rotation.y = 1.0; s.layers.set(NOINK); this.root.add(s);
    // the city outside, floors below and around us (we are on the 5th floor: y 0 = 15 m up)
    for (let i = 0; i < 26; i++) { const x = -160 + i * 13 + 6 * hash(i * 3.1), z = -40 - 70 * hash(i * 5.7), n = i % 3 === 0 ? "building2" : "building"; const o = mdl(n, 0.8 + 0.6 * hash(i * 7.3)); at(this.root, o, [x, -16, z], hash(i) * 3); }
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2), std("#7a7a70", { roughness: 1 })); gr.position.y = -16; this.root.add(gr); }
  private clock(g: THREE.Object3D, p: V3, ry: number, s = 1) { const c = mdl("clock", s); c.position.y = -0.17 * s; /* the model already stands upright facing +z (v2 turned it face-down) */ const G = new THREE.Group(); G.position.set(...p); G.rotation.y = ry; G.add(c); g.add(G);
    const hm = std("#16161a", { roughness: 0.4 }), h = new THREE.Group(), m = new THREE.Group(); h.position.z = m.position.z = 0.035 * s; G.add(h, m);
    const hh = new THREE.Mesh(new THREE.BoxGeometry(0.012 * s, 0.075 * s, 0.004), hm); hh.position.y = 0.032 * s; h.add(hh); const mm = new THREE.Mesh(new THREE.BoxGeometry(0.008 * s, 0.115 * s, 0.004), hm); mm.position.y = 0.05 * s; m.add(mm);
    this.clocks.push({ h, m }); }
  private art(g: THREE.Object3D, n: string, p: V3, ry: number, s = 1) { const f = mdl(n, s); f.position.set(...p); f.rotation.y = ry; g.add(f); return f; }
  private shell(x0: number, x1: number, z0: number, z1: number, H: number, wallC: string, floor: THREE.Material, winWall = true) {
    const g = this.root, W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), floor); fl.position.set(cx, 0, cz); fl.receiveShadow = true; g.add(fl);
    const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), std("#f2f2ee", { roughness: 1 })); ce.position.set(cx, H, cz); g.add(ce);
    for (let x = x0 + 1.2; x < x1; x += 2.4) for (let z = z0 + 1.5; z < z1; z += 3) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.38, 1.3), toneMapped: false })); p.position.set(x, H - 0.01, z); g.add(p); this.panels.push(p.material as THREE.MeshBasicMaterial); }
    const wall = std(wallC, { roughness: 0.9 }); // clean flat paint (v2 plaster texture read as dirty walls)
    box(g, W, H, 0.14, wall, [cx, H / 2, z1 + 0.07]); box(g, 0.14, H, D, wall, [x0 - 0.07, H / 2, cz]);
    if (winWall) { // window wall at z0: floor-to-ceiling glass in mullions
      const mul = std("#3a3e46", { roughness: 0.4, metalness: 0.5 }); box(g, W, 0.3, 0.16, mul, [cx, 0.15, z0]); box(g, W, 0.2, 0.16, mul, [cx, H - 0.1, z0]); for (let x = x0; x <= x1 + 0.01; x += 1.6) box(g, 0.08, H, 0.16, mul, [x, H / 2, z0]);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshPhysicalMaterial({ color: "#d8e8f0", transparent: true, opacity: 0.1, roughness: 0.05, depthWrite: false })); gl.position.set(cx, H / 2, z0); g.add(gl);
    } else box(g, W, H, 0.14, wall, [cx, H / 2, z0 - 0.07]);
  }
  private deskSet(x: number, z: number, ry: number, seed: number, mine = false) {
    const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; this.root.add(G);
    const top = std("#e8e2d6", { roughness: 0.45 }), leg = std("#4a4e56", { roughness: 0.4, metalness: 0.6 });
    box(G, 1.5, 0.04, 0.75, top, [0, DESK_TOP - 0.02, 0]); for (const a of [-0.7, 0.7]) box(G, 0.05, DESK_TOP - 0.04, 0.68, leg, [a, (DESK_TOP - 0.04) / 2, 0]);
    box(G, 1.52, 0.2, 0.04, std("#6a7a8a", { roughness: 1 }), [0, DESK_TOP + 0.1, -0.39]); // low fabric divider in front
    // monitor + keyboard
    const mon = new THREE.Group(); mon.position.set(-0.42, DESK_TOP, -0.2); mon.rotation.y = 0.45; G.add(mon); // monitor to the side: faces stay visible from the front box(mon, 0.2, 0.012, 0.16, leg, [0, 0.006, 0]); box(mon, 0.04, 0.2, 0.03, leg, [0, 0.1, -0.02]);
    rbox(mon, 0.56, 0.34, 0.03, 0.01, std("#1a1c20", { roughness: 0.4 }), [0, 0.34, 0]); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.3), new THREE.MeshBasicMaterial({ map: notesT(seed), toneMapped: false, color: new THREE.Color(0.85, 0.85, 0.85) })); scr.position.set(0, 0.34, 0.017); mon.add(scr);
    rbox(G, 0.44, 0.02, 0.14, 0.006, std("#2a2c30", { roughness: 0.6 }), [-0.28, DESK_TOP + 0.01, 0.1], 0.3);
    // desk clutter (downloaded props): photo frame, stapler, binders, a box under the desk, a bin
    at(G, mdl("pframe", 1), [0.62, DESK_TOP, -0.25], -0.5); if (hash(seed * 4.3) > 0.3) at(G, mdl("stapler", 1), [0.05, DESK_TOP, -0.22], hash(seed) * 3); if (hash(seed * 5.1) > 0.45) at(G, mdl("binder", 0.8), [0.4, DESK_TOP, -0.3], 0.2);
    
    const ch = mdl("chair"); ch.rotation.y = Math.PI; at(G, ch, [0, 0, 0.62 + (mine ? 0.15 : 0)], Math.PI);
    if (!mine) { if (hash(seed * 2.1) > 0.4) at(G, mdl("coffee"), [0.45, DESK_TOP, 0.05]); if (hash(seed * 3.7) > 0.5) at(G, mdl("plant_small"), [0.6, DESK_TOP, -0.2]); at(G, mdl("notepads"), [0.3, DESK_TOP, -0.1], hash(seed) * 2); }
    return G;
  }
  private office() {
    const g = this.root, { x0, x1, z0, z1, h } = ROOM;
    this.shell(x0, x1, z0, z1, h, "#f4f2ee", new THREE.MeshStandardMaterial({ ...pbr("laminate_floor_02", 6, 5), color: "#c8b8a0", roughness: 0.45 })); // light wood floor (v2 dirty carpet read as shabby)
    // glass wall to the corridor (+x), with an opening at z 1.2 .. 2.6
    const mul = std("#3a3e46", { roughness: 0.4, metalness: 0.5 }), glass = new THREE.MeshPhysicalMaterial({ color: "#d8e8f0", transparent: true, opacity: 0.14, roughness: 0.05, depthWrite: false });
    for (const [za, zb] of [[z0, 1.2], [2.6, z1]] as [number, number][]) { plane(g, zb - za, h, glass, [x1, h / 2, (za + zb) / 2], Math.PI / 2); for (let z = za; z <= zb + 0.01; z += 1.5) box(g, 0.06, h, 0.06, mul, [x1, h / 2, Math.min(z, zb)]); }
    box(g, 0.08, 0.06, z1 - z0, mul, [x1, 1.05, 0]); box(g, 0.1, 0.4, 1.4, mul, [x1, h - 0.2, 1.9]);
    // desks: young Wayan's at the origin (facing -z), three rows of colleagues
    this.deskSet(0, 0, 0, 1, true);
    for (const [x, z, s] of [[-1.6, 0, 2], [1.6, 0, 3], [-3.2, 0, 4], [3.2, 0, 5], [-1.6, -2.6, 6], [0, -2.6, 7], [1.6, -2.6, 8], [-3.2, -2.6, 9], [3.2, -2.6, 10], [-1.6, 2.8, 11], [1.6, 2.8, 12], [-3.2, 2.8, 13], [3.2, 2.8, 14], [5.2, -1.3, 15], [-5.4, 1.3, 16]] as [number, number, number][]) this.deskSet(x, z, 0, s);
    // things round the room: filing drawers, plants, bookshelf wall, the clock on the back wall, a whiteboard
    for (const [x, z] of [[-7.4, 4.8], [-7.4, 3.8], [6.8, 5.4]] as [number, number][]) at(g, mdl("drawers"), [x, 0, z], Math.PI / 2);
    for (const [x, z] of [[-7.2, -5.2], [7.4, -5.2], [-7.3, 0.4], [4.6, 5.3]] as [number, number][]) at(g, mdl("plant_big"), [x, 0, z]);
    for (let i = 0; i < 4; i++) at(g, mdl("binder", 1), [-7.6, 1.02, 4.3 + i * 0.12], Math.PI / 2);
    this.clock(g, CLOCK_AT, Math.PI, 1.6);
    // the back wall (+z), seen in the flashback shots from the window side: frames, a company sign, shelves, plants
    for (const [x, n, s] of [[-5.6, "hframe1", 1.2], [-3.6, "frame2", 1.1], [0.6, "hframe2", 1.0], [5.6, "frame1", 1.1]] as [number, string, number][]) this.art(g, n, [x, 1.75, z1 - 0.06], Math.PI, s);
    const signT = canvasTex(800, 200, (c) => { c.fillStyle = "#1c3a6e"; c.fillRect(0, 0, 800, 200); c.fillStyle = "#f4c23a"; c.fillRect(0, 186, 800, 14); c.fillStyle = "#fff"; c.font = "bold 92px Georgia"; c.textAlign = "center"; c.fillText("MITRA & REKAN", 400, 128); });
    plane(g, 2.4, 0.6, new THREE.MeshStandardMaterial({ map: signT, roughness: 0.4 }), [-1.2, 2.62, z1 - 0.07], Math.PI);
    for (const x of [-6.6, -2.4, 4.2]) { at(g, mdl("drawers", 1), [x, 0, z1 - 0.35], Math.PI); at(g, mdl("books", 1), [x, 0.95, z1 - 0.35], Math.PI); at(g, mdl(x > 0 ? "plant1" : "calathea", 1.1), [x + 0.9, 0, z1 - 0.4]); }
    box(g, 2.4, 1.2, 0.04, std("#fbfbf8", { roughness: 0.2 }), [2.6, 1.6, z1 - 0.04]); box(g, 2.5, 1.3, 0.03, std("#9aa0a8", { metalness: 0.6, roughness: 0.3 }), [2.6, 1.6, z1 - 0.025]);
    const wb = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.1), new THREE.MeshBasicMaterial({ map: canvasTex(460, 220, (c) => { c.fillStyle = "#fbfbf8"; c.fillRect(0, 0, 460, 220); c.strokeStyle = "#2a5aa8"; c.lineWidth = 4; c.beginPath(); c.moveTo(30, 180); c.lineTo(120, 120); c.lineTo(210, 140); c.lineTo(320, 60); c.lineTo(420, 40); c.stroke(); c.fillStyle = "#c83a2a"; c.font = "bold 28px Arial"; c.fillText("TARGET Q3", 40, 50); }), color: new THREE.Color(0.9, 0.9, 0.9) })); wb.position.set(2.6, 1.6, z1 - 0.065); wb.rotation.y = Math.PI; g.add(wb);
    // young Wayan's desk details: desk calendar (page = opts.day), notepad, mug
    const cal = new THREE.Group(); cal.position.set(...CAL_AT); cal.rotation.y = 0.35; g.add(cal);
    const tri = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 3).rotateZ(Math.PI / 2), std("#2a2e36", { roughness: 0.5 })); tri.position.y = 0.045; tri.rotation.x = Math.PI / 6; cal.add(tri);
    const page = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.1), new THREE.MeshStandardMaterial({ map: this.cal.tex, roughness: 0.8 })); page.position.set(0, 0.05, 0.03); page.rotation.x = -0.52; cal.add(page);
    if (this.o.night) { at(g, mdl("desklamp", 1), [0.58, DESK_TOP, -0.22], -2.4); const l = new THREE.PointLight("#ffd49a", 1.6, 3, 1.6); l.position.set(0.45, DESK_TOP + 0.42, -0.1); g.add(l); this.warm.push({ l, base: 1.6, g: glow(g, "#ffe0a8", 0.25, [0.47, DESK_TOP + 0.4, -0.12], 0.6) }); }
    at(g, mdl("coffee"), [-0.58, DESK_TOP, -0.05]); at(g, mdl("notepads"), [0.5, DESK_TOP, -0.05], 0.4); at(g, mdl("stationery"), [-0.4, DESK_TOP, -0.25]);
  }
  private corridor() {
    const g = this.root, { x0, x1, z0, z1 } = CORR, H = ROOM.h;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ ...pbr("marble_01", 1.5, 8), color: "#e8e4dc", roughness: 0.3 })); fl.position.set((x0 + x1) / 2, 0.001, (z0 + z1) / 2); fl.receiveShadow = true; g.add(fl);
    const ce = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(Math.PI / 2), std("#f2f2ee", { roughness: 1 })); ce.position.set((x0 + x1) / 2, H, (z0 + z1) / 2); g.add(ce);
    for (let z = z0 + 1.5; z < z1; z += 3) { const p = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.45, 1.35), toneMapped: false })); p.position.set((x0 + x1) / 2, H - 0.01, z); g.add(p); }
    const wall = std("#eef0f2", { roughness: 0.9 });
    box(g, 0.14, H, z1 - z0, wall, [x1 + 0.07, H / 2, (z0 + z1) / 2]); box(g, x1 - x0, H, 0.14, wall, [(x0 + x1) / 2, H / 2, z0 - 0.07]); box(g, x1 - x0, H, 0.14, wall, [(x0 + x1) / 2, H / 2, z1 + 0.07]);
    box(g, 0.14, H, z1 - ROOM.z1, wall, [x0 - 0.07 + 0.0, H / 2, (ROOM.z1 + z1) / 2]); // the corridor's left wall past the office
    // the town-hall poster on the wall facing the corridor (on the office side, past the glass), doors, a bench, a plant
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.84), new THREE.MeshStandardMaterial({ map: posterT, roughness: 0.5 })); pm.position.set(...POSTER_AT); pm.position.x = x1 - 0.045; pm.rotation.y = -Math.PI / 2; g.add(pm); // in front of the frame's face (v1 sat ON it: flicker)
    box(g, 0.03, 0.9, 0.66, std("#c8c8c0", { metalness: 0.6, roughness: 0.3 }), [x1 - 0.005, POSTER_AT[1], POSTER_AT[2]]);
    for (const z of [7, 11]) { box(g, 0.06, 2.2, 1.0, std("#7a5a3a", { roughness: 0.6 }), [x1 - 0.01, 1.1, z]); box(g, 0.03, 0.04, 0.16, std("#c0c0c0", { metalness: 0.9, roughness: 0.2 }), [x1 - 0.06, 1.05, z - 0.36]); }
    this.clock(g, [x1 - 0.06, 2.3, 5.2], -Math.PI / 2, 1.3);
    for (const [z, n] of [[0.6, "hframe1"], [6.0, "hframe2"], [9.8, "hframe1"], [12.6, "hframe2"]] as [number, string][]) this.art(g, n, [x1 - 0.04, 1.55, z], -Math.PI / 2, 1);
    this.art(g, "extinguisher", [x1 - 0.18, 0, 8.2], -Math.PI / 2); this.art(g, "plant1", [x0 + 0.35, 0, 12.8], 0); 
    
  }
  private boardroom() {
    const g = this.root, x0 = -4.5, x1 = 4.5, z0 = -5, z1 = 4, H = 3.0;
    this.shell(x0, x1, z0, z1, H, "#f1ede6", new THREE.MeshStandardMaterial({ ...pbr("laminate_floor_02", 3, 3), color: "#9a7a5a", roughness: 0.45 }));
    box(g, 0.14, H, z1 - z0, std("#f1ede6", { roughness: 0.9 }), [x1 + 0.07, H / 2, (z0 + z1) / 2]);
    // long table along z, eight chairs; the screen on the back wall (z1) shows the world map
    rbox(g, 1.5, 0.06, 5.2, 0.02, std("#3a2416", { roughness: 0.55, envMapIntensity: 0.3 }), [0, 0.74, -0.4]); box(g, 0.9, 0.7, 4.4, std("#2a1a10", { roughness: 0.5 }), [0, 0.36, -0.4]);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) at(g, mdl("chair"), [s * 1.15, 0, -2.4 + i * 1.3], s > 0 ? -Math.PI / 2 : Math.PI / 2); // seat faces the table (the model faces +z; v2 had them turned away)
    box(g, 3.4, 1.95, 0.06, std("#111", { roughness: 0.3 }), [0, 1.65, z1 - 0.05]); const sc = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.86), new THREE.MeshBasicMaterial({ map: mapT, toneMapped: false })); sc.position.set(0, 1.65, z1 - 0.085); sc.rotation.y = Math.PI; g.add(sc);
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, z = -2.4 + Math.floor(i / 2) * 1.3; at(g, mdl("notepads"), [s * 0.45, 0.77, z], s * 0.3); if (i % 3 === 0) at(g, mdl("coffee"), [s * 0.5, 0.77, z + 0.3]); }
    at(g, mdl("plant_big"), [x0 + 0.5, 0, z1 - 0.5]); at(g, mdl("plant_big"), [x1 - 0.5, 0, z1 - 0.5]);
    this.clock(g, [x0 + 0.05, 2.3, -1], Math.PI / 2, 1.3);
    // details: laptops at each place, framed pictures, a sideboard with books + vase, pendant lamps over the table, plants
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, z = -2.4 + Math.floor(i / 2) * 1.3; at(g, mdl("laptop", 1), [s * 0.42, 0.77, z - 0.25], s > 0 ? Math.PI / 2 : -Math.PI / 2); } // screens face the person on that side
    for (const [x, z, n, ry] of [[x0 + 0.05, 1.6, "frame1", Math.PI / 2], [x0 + 0.05, -3.4, "frame2", Math.PI / 2], [x1 - 0.05, -1.0, "frame1", -Math.PI / 2], [x1 - 0.05, 2.0, "hframe2", -Math.PI / 2]] as [number, number, string, number][]) this.art(g, n, [x, 1.7, z], ry, 1);
    box(g, 2.2, 0.8, 0.45, std("#3a2416", { roughness: 0.45 }), [x1 - 0.3, 0.4, -3.6], Math.PI / 2); at(g, mdl("books", 1), [x1 - 0.3, 0.8, -3.9], Math.PI / 2); at(g, mdl("vase", 1), [x1 - 0.3, 0.8, -3.0]);
    for (const z of [-1.2, 1.2]) { const l = mdl("lamp_ceiling", 0.45); /* v3: two small lamps close to the ceiling (a big one hung in the middle of the head-of-table view) */ l.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(l); l.position.set(0, H - bb.max.y, z); g.add(l); const pl = new THREE.PointLight("#ffe2b8", 2.0, 5, 1.5); pl.position.set(0, H - 0.6, z); g.add(pl); this.warm.push({ l: pl, base: 2.0, g: glow(g, "#ffe0b0", 0.5, [0, H - 0.45, z], 0.5) }); }
    for (const [x, z] of [[x0 + 0.5, z0 + 0.6], [x1 - 0.5, z0 + 0.6]] as [number, number][]) at(g, mdl("pachira", 1.1), [x, 0, z]);
  }
  /** the Senior Partner's corner office: glass on two sides over the city, an executive desk with a brass nameplate */
  private mitra() {
    const g = this.root, x0 = -4, x1 = 4, z0 = -4, z1 = 4, H = 3.2;
    this.shell(x0, x1, z0, z1, H, "#efe9df", new THREE.MeshStandardMaterial({ ...pbr("laminate_floor_02", 3, 3), color: "#7a5a3c", roughness: 0.4 }));
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ ...pbr("fabric_pattern_07", 2, 2), color: "#3a4a5a", roughness: 1 })); rug.position.set(0.2, 0.004, 0.6); g.add(rug);
    // the desk (dark wood) facing the door (+z), leather chair behind it, the window at -z
    const D = at(g, mdl("desk", 1.25), [0, 0, -1.6], Math.PI); at(g, mdl("chair"), [0, 0, -2.35], 0); D.updateMatrixWorld(true); const dt = (this.deskTop = new THREE.Box3().setFromObject(D).max.y);
    at(g, mdl("laptop", 1), [-0.35, dt, -1.65], 2.68); /* screen towards his chair, the visitor sees the lid */ at(g, mdl("pframe", 1.2), [0.62, dt, -1.85], 2.6); at(g, mdl("stapler", 1), [0.35, dt, -1.95], 1);
    at(g, mdl("notepads", 1), [0.15, dt, -1.55], 0.2); at(g, mdl("vase", 0.9), [-0.75, dt, -1.95]);
    // the nameplate: a brass bar on a walnut block, engraved
    const plateT = canvasTex(512, 128, (c) => { const gr = c.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#e8c870"); gr.addColorStop(0.5, "#b8902a"); gr.addColorStop(1, "#d8b458"); c.fillStyle = gr; c.fillRect(0, 0, 512, 128);
      c.fillStyle = "#2a1e0a"; c.textAlign = "center"; c.font = "bold 46px Georgia"; c.fillText("WAYAN", 256, 58); c.font = "30px Georgia"; c.fillText("Mitra Senior", 256, 102); });
    const NP = new THREE.Group(); NP.position.set(NAMEPLATE_AT[0], dt, NAMEPLATE_AT[2]); g.add(NP); box(NP, 0.3, 0.05, 0.07, std("#3a2214", { roughness: 0.4 }), [0, 0.025, 0]);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.07), new THREE.MeshStandardMaterial({ map: plateT, roughness: 0.25, metalness: 0.7 })); pl.position.set(0, 0.075, 0.012); pl.rotation.x = -0.35; NP.add(pl); box(NP, 0.29, 0.075, 0.01, std("#2a1a10"), [0, 0.07, -0.004]).rotation.x = -0.35;
    // a sofa corner, bookshelves, frames, plants, flowers with a congratulations card
    at(g, mdl("sofa", 1), [2.6, 0, 2.4], -Math.PI / 2); at(g, mdl("mtable", 0.85), [1.6, 0, 2.4], Math.PI / 2); at(g, mdl("vase", 1.2), [1.6, 0.36, 2.5]); at(g, mdl("teaset", 0.6), [1.55, 0.36, 2.15], 0.4);
    for (let i = 0; i < 3; i++) { at(g, mdl("drawers", 1), [x0 + 0.3, 0, 0.4 + i * 1.0], Math.PI / 2); at(g, mdl("books", 1), [x0 + 0.3, 0.95, 0.4 + i * 1.0], Math.PI / 2); }
    this.art(g, "frame1", [x0 + 0.05, 2.0, 1.4], Math.PI / 2, 1.1); this.art(g, "hframe2", [0.6, 1.8, z1 - 0.05], Math.PI, 1);
    for (const [x, z] of [[x1 - 0.5, z0 + 0.5], [x0 + 0.5, z0 + 0.5], [x1 - 0.5, z1 - 0.5]] as [number, number][]) at(g, mdl(x > 0 && z > 0 ? "pachira" : "plant1", 1.2), [x, 0, z]);
    box(g, 0.14, H, z1 - z0, new THREE.MeshPhysicalMaterial({ color: "#d8e8f0", transparent: true, opacity: 0.08, roughness: 0.05, depthWrite: false }), [x1 + 0.07, H / 2, 0]);
    for (let z = z0; z <= z1; z += 1.6) box(g, 0.08, H, 0.08, std("#3a3e46", { roughness: 0.4, metalness: 0.5 }), [x1 + 0.04, H / 2, z]);
    // the glass door (+z) with his name in frosted letters
    const doorT = canvasTex(512, 256, (c) => { c.clearRect(0, 0, 512, 256); c.fillStyle = "rgba(255,255,255,0.85)"; c.textAlign = "center"; c.font = "bold 54px Arial"; c.fillText("WAYAN", 256, 110); c.font = "36px Arial"; c.fillText("Mitra Senior", 256, 170); });
    const door = box(g, 1.0, 2.15, 0.04, new THREE.MeshStandardMaterial({ color: "#3a4a58", roughness: 0.08, metalness: 0.5 }), [-2.4, 1.075, z1 - 0.04]); void door;
    for (const [w, h, x, y] of [[1.1, 0.06, -2.4, 2.18], [0.06, 2.2, -2.93, 1.1], [0.06, 2.2, -1.87, 1.1]] as [number, number, number, number][]) box(g, w, h, 0.08, std("#2a2c30", { roughness: 0.4, metalness: 0.6 }), [x, y, z1 - 0.05]);
    box(g, 0.03, 0.4, 0.04, std("#c8c8c8", { roughness: 0.2, metalness: 0.9 }), [-2.0, 1.05, z1 - 0.09]);
    const dl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: doorT, transparent: true, depthWrite: false })); dl.position.set(-2.4, 1.55, z1 - 0.07); dl.rotation.y = Math.PI; g.add(dl);
    for (const [x, z] of [[-1.5, -1], [1.5, -1], [0, 2]] as [number, number][]) { const l = new THREE.PointLight("#fff0dc", 1.4, 6, 1.4); l.position.set(x, H - 0.3, z); g.add(l); this.ceil.push(l); }
    const dlamp = new THREE.PointLight("#ffd8a0", 0.8, 2.5, 1.6); dlamp.position.set(0.8, 1.3, -1.9); g.add(dlamp); this.warm.push({ l: dlamp, base: 0.8 });
  }
  private lights() {
    const g = this.root;
    const sun = (this.sun = new THREE.DirectionalLight("#fff0da", 2.6)); const tgt = V(0, 0.8, -1); sun.position.copy(tgt).addScaledVector(this.sunDir, 20); sun.target.position.copy(tgt); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 4, far: 50 }); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3; g.add(sun, sun.target);
    this.hemi = new THREE.HemisphereLight("#e4ecf8", "#8a8070", 1.0); g.add(this.hemi);
    for (const [x, z] of [[-3, 2], [3, 2], [-3, -3], [3, -3], [9.4, 3], [9.4, 9], [0, 0]] as [number, number][]) { const l = new THREE.PointLight("#fff4e4", 1.3, 7, 1.4); l.position.set(x, 2.7, z); g.add(l); this.ceil.push(l); }
  }
  update(t: number) {
    const hrs = this.o.clock ? this.o.clock(t) : 10.1 + t / 3600;
    for (const c of this.clocks) { c.h.rotation.z = -((hrs % 12) / 12) * Math.PI * 2; c.m.rotation.z = -(hrs % 1) * Math.PI * 2; }
    const d = this.o.day ? this.o.day(t) : 1, day = Math.max(1, Math.min(5, Math.floor(d)));
    this.cal.draw("d" + day, (g2, w, h) => { g2.fillStyle = "#fbfaf6"; g2.fillRect(0, 0, w, h); g2.fillStyle = "#c83a2a"; g2.fillRect(0, 0, w, 64); g2.fillStyle = "#fff"; g2.font = "bold 44px Arial"; g2.textAlign = "center"; g2.fillText(["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT"][day - 1], w / 2, 48); g2.fillStyle = "#1a1a22"; g2.font = "bold 150px Arial"; g2.fillText(String(11 + day), w / 2, 210); });
    const k = this.o.sun ? this.o.sun(t) : 1; // daylight 0 (night) .. 1
    this.sun.intensity = 2.6 * k; this.hemi.intensity = 0.35 + 0.65 * k; this.skyM.color.setScalar(0.08 + 0.72 * k);
    const night = this.o.night ? 1 : 0;
    this.ceil.forEach((l, i) => (l.intensity = (night ? (i === this.ceil.length - 1 ? 0.5 : 0.05) : 1.3 + 0.6 * (1 - k)) * shim(t, i, 0.035)));
    this.panels.forEach((m, i) => m.color.setScalar((night ? (i % 9 === 4 ? 0.9 : 0.12) : 1.38) * shim(t, i + 20, 0.03)));
    this.warm.forEach((w, i) => { const f = shim(t, i + 40, 0.05); w.l.intensity = w.base * f; if (w.g) w.g.material.opacity = 0.5 * f; });
  }
}

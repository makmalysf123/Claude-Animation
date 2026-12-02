// The tronton (3-axle cab-over truck), built in code: there is no truck model in the project. Indonesian details:
// a painted wooden cargo body (bak kayu) with a blue tarp, a slogan on the headboard and tailgate, rows of amber marker
// lights, long mirror stalks, mud flaps. Inside (right-hand drive): a big flat steering wheel, a long floor gear lever,
// the exhaust brake toggle with its amber lamp, speedometer + tachometer, pedals, a curtain, a dash rug and a charm.
// Local frame: ground at y = 0, nose toward -z, x to the right. Everything is a pure function of what the film sets.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { canvasTex, LiveTex } from "../ketindihan2/sets";
import { hash } from "../../lib/acting";
import { pbr } from "./models";
import { V, V3, std, shad, glow } from "./road";

export const CW = 2.44, CAB_F = -5.6, CAB_B = -3.56, FLOOR = 1.42, ROOF = 3.0, BELT = 2.22, WIN_T = 2.86, WR = 0.53;
export const AX = [-4.45, 2.25, 3.6]; // axle z (front, rear tandem)
/** the driver's seat (card spot) and the passenger's: x, z, cushion height */
export const DRIVER: V3 = [0.56, -4.22, FLOOR + 0.5], PASSENGER: V3 = [-0.6, -4.22, FLOOR + 0.48];
export const WHEEL_C: V3 = [0.56, 2.3, -4.86], WHEEL_R = 0.25, WHEEL_TILT = -0.95;
export const LEVER_P: V3 = [0.1, FLOOR + 0.04, -4.55], LEVER_L = 0.74, PEDAL_P: V3 = [0.42, 1.98, -5.12];
export const EXH_SW: V3 = [0.92, 2.2, CAB_F + 0.43];
/** gear lever tilt per slot: [forward, left] radians */
export const GEARS = { N: [0.04, 0], LOW: [-0.3, 0.16], HIGH: [0.32, -0.12] } as const;

const box = (g: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, p: V3, rot: V3 = [0, 0, 0]) => { const o = shad(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); o.position.set(...p); o.rotation.set(...rot); g.add(o); return o; };
const rbox = (g: THREE.Object3D, w: number, h: number, d: number, r: number, m: THREE.Material, p: V3, rot: V3 = [0, 0, 0]) => { const o = shad(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m)); o.position.set(...p); o.rotation.set(...rot); g.add(o); return o; };
const cyl = (g: THREE.Object3D, r0: number, r1: number, h: number, m: THREE.Material, p: V3, rot: V3 = [0, 0, 0], seg = 20) => { const o = shad(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m)); o.position.set(...p); o.rotation.set(...rot); g.add(o); return o; };
const emit = (c: string, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });

export type TruckOpts = { cab: string; stripe: string; planks: string[]; tarp: string; head: string; back: string; backArt: "flowers" | "flames" | "mountain"; rim: string; winOpen?: [boolean, boolean]; interior?: boolean; xray?: boolean; seed?: number };
export const DARTO_T: TruckOpts = { cab: "#2f8a52", stripe: "#f2c230", planks: ["#2a6ab0", "#f2c230", "#2f8a52", "#e8e2d0", "#c83a2a"], tarp: "#2a62b8", head: "PELAN ASAL SAMPAI", back: "DOA IBU", backArt: "flowers", rim: "#e8e4dc", interior: true, seed: 1 };
export const RUDI_T: TruckOpts = { cab: "#c8322a", stripe: "#f4f2ec", planks: ["#1a1a22", "#f2c230", "#c8322a", "#f4f2ec", "#2a6ab0"], tarp: "#2a8a4a", head: "RAJA TURUNAN", back: "RAJA TURUNAN", backArt: "flames", rim: "#d8d8dc", interior: true, seed: 2 };
export const OTHER_T: TruckOpts = { cab: "#2a5aa8", stripe: "#f4f2ec", planks: ["#e8e2d0", "#8a5a2a", "#2a5aa8", "#e8e2d0", "#8a5a2a"], tarp: "#e88a2a", head: "SABAR", back: "JAUH DI MATA", backArt: "mountain", rim: "#c8c8cc", interior: false, seed: 3 };

/** a painted plank side: stripes of colour, a thin dark gap between planks, an edge trim; optional text panel */
const plankTex = (o: TruckOpts, w: number, h: number, text?: string, art?: TruckOpts["backArt"]) => canvasTex(Math.round(w * 180), Math.round(h * 180), (g) => {
  const W = g.canvas.width, H = g.canvas.height, n = o.planks.length, ph = H / n;
  for (let i = 0; i < n; i++) { g.fillStyle = o.planks[i]; g.fillRect(0, i * ph, W, ph); g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(0, i * ph + 2, W, ph * 0.18); g.fillStyle = "rgba(20,14,10,0.55)"; g.fillRect(0, i * ph + ph - 3, W, 4); }
  for (let x = 0; x < W; x += 6) for (let y = 0; y < H; y += 6) { const k = hash(x * 0.13 + y * 0.71); if (k > 0.86) { g.fillStyle = `rgba(0,0,0,${(k - 0.86) * 0.5})`; g.fillRect(x, y, 6, 2); } } // wood grain
  g.fillStyle = "#2a2220"; for (let x = 18; x < W; x += Math.max(160, W / 6)) g.fillRect(x, 0, 10, H); // vertical posts
  if (art) { g.save(); g.beginPath(); g.roundRect(W * 0.08, H * 0.1, W * 0.84, H * 0.8, H * 0.12); g.clip();
    if (art === "flames") { g.fillStyle = "#14141a"; g.fillRect(0, 0, W, H); for (let k = 0; k < 9; k++) { const x = W * (0.05 + k * 0.11); const gr = g.createLinearGradient(0, H, 0, H * 0.15); gr.addColorStop(0, "#ffe060"); gr.addColorStop(0.5, "#ff7a1a"); gr.addColorStop(1, "#c81a10"); g.fillStyle = gr; g.beginPath(); g.moveTo(x - W * 0.07, H); g.quadraticCurveTo(x - W * 0.05, H * 0.5, x + W * 0.02 * (k % 2 ? 1 : -1), H * (0.18 + 0.12 * hash(k))); g.quadraticCurveTo(x + W * 0.05, H * 0.55, x + W * 0.07, H); g.fill(); } }
    else if (art === "flowers") { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#f8e8c0"); gr.addColorStop(1, "#e8b880"); g.fillStyle = gr; g.fillRect(0, 0, W, H); for (let k = 0; k < 14; k++) { const x = W * (0.12 + 0.76 * hash(k * 3.1)), y = H * (0.6 + 0.3 * hash(k * 5.3)), r = H * (0.06 + 0.05 * hash(k)); g.fillStyle = ["#d82a5a", "#f2c230", "#e85a2a", "#c83aa8"][k % 4]; for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(x + Math.cos(p * 1.26) * r, y + Math.sin(p * 1.26) * r, r * 0.7, 0, 7); g.fill(); } g.fillStyle = "#3a2a10"; g.beginPath(); g.arc(x, y, r * 0.5, 0, 7); g.fill(); } }
    else { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#f8a860"); gr.addColorStop(0.6, "#f8d8a0"); gr.addColorStop(1, "#5a8a4a"); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = "#4a6a8a"; g.beginPath(); g.moveTo(W * 0.1, H); g.lineTo(W * 0.4, H * 0.35); g.lineTo(W * 0.6, H * 0.7); g.lineTo(W * 0.75, H * 0.45); g.lineTo(W * 0.95, H); g.fill(); }
    g.restore(); g.lineWidth = H * 0.04; g.strokeStyle = "#f4f0e0"; g.beginPath(); g.roundRect(W * 0.08, H * 0.1, W * 0.84, H * 0.8, H * 0.12); g.stroke(); }
  if (text) { g.font = `900 ${Math.round(Math.min(H * 0.42, (W * 1.5) / text.length))}px 'Arial Black', Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = H * 0.08; g.strokeStyle = "#14100e"; g.strokeText(text, W / 2, H * 0.52); g.fillStyle = art === "flames" ? "#fff2a0" : "#ffffff"; g.fillText(text, W / 2, H * 0.52); }
});
const fur = canvasTex(256, 64, (g) => { g.fillStyle = "#b8202a"; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 900; i++) { const x = hash(i * 1.3) * 256, y = hash(i * 2.7) * 64; g.strokeStyle = hash(i * 4.1) > 0.5 ? "rgba(255,140,140,0.5)" : "rgba(80,0,10,0.5)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2 * (hash(i) - 0.5), y + 5); g.stroke(); } g.fillStyle = "#f4f0e8"; g.fillRect(0, 54, 256, 10); });
const curtainT = canvasTex(256, 128, (g) => { g.fillStyle = "#7a1424"; g.fillRect(0, 0, 256, 128); for (let x = 0; x < 256; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, "rgba(0,0,0,0.35)"); gr.addColorStop(0.5, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(0,0,0,0.35)"); g.fillStyle = gr; g.fillRect(x, 0, 16, 118); } g.fillStyle = "#e8b830"; g.fillRect(0, 112, 256, 6); for (let x = 2; x < 256; x += 6) g.fillRect(x, 118, 2, 10); });
const grilleT = canvasTex(256, 128, (g) => { g.fillStyle = "#141418"; g.fillRect(0, 0, 256, 128); for (let y = 10; y < 128; y += 18) { const gr = g.createLinearGradient(0, y, 0, y + 9); gr.addColorStop(0, "#f0f2f4"); gr.addColorStop(1, "#7a7e86"); g.fillStyle = gr; g.fillRect(6, y, 244, 8); } });
const tyreT = canvasTex(128, 32, (g) => { g.fillStyle = "#18181a"; g.fillRect(0, 0, 128, 32); g.fillStyle = "#0a0a0c"; for (let x = 0; x < 128; x += 8) { g.fillRect(x, 0, 4, 13); g.fillRect(x + 4, 19, 4, 13); } });
tyreT.wrapS = THREE.RepeatWrapping; tyreT.repeat.set(10, 1);

export class Truck {
  g = new THREE.Group(); body = new THREE.Group(); cab = new THREE.Group(); inner = new THREE.Group(); xray?: THREE.Group;
  wheels: { o: THREE.Group; front: boolean; z: number; x: number }[] = []; drums: THREE.MeshStandardMaterial[] = []; holeM = new THREE.MeshBasicMaterial({ color: "#0a0a0a" }); heatK = 0; lever = new THREE.Group(); pedal = new THREE.Group(); swheel = new THREE.Group(); toggle = new THREE.Group(); charm = new THREE.Group(); fanB = new THREE.Group();
  gauges = new LiveTex(512, 256); head: THREE.MeshBasicMaterial[] = []; tail: THREE.MeshBasicMaterial[] = []; marks: THREE.MeshBasicMaterial[] = []; headGlow: THREE.Sprite[] = []; tailGlow: THREE.Sprite[] = []; markGlow: THREE.Sprite[] = []; beams: THREE.SpotLight[] = []; cabLight!: THREE.PointLight; exhLamp!: THREE.MeshBasicMaterial;
  winGlass: THREE.Mesh[] = []; private paint: THREE.MeshPhysicalMaterial;
  constructor(public o: TruckOpts) {
    this.g.add(this.body); this.body.add(this.cab); this.cab.add(this.inner);
    this.paint = new THREE.MeshPhysicalMaterial({ color: o.cab, roughness: 0.32, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 });
    this.buildCab(); this.buildChassis(); this.buildBox(); this.buildWheels();
    // hot drums light up the tyres and the road around the rear tandem (orange), off when cold
    for (const sx of [-1, 1]) { const l = new THREE.PointLight("#ff6a1a", 0, 3.6, 2); l.position.set(sx * 1.2, 0.5, (AX[1] + AX[2]) / 2); this.body.add(l); this.heatL.push(l); } if (o.interior !== false) this.buildInterior(); if (o.xray) this.buildXray(); this.lights(false, 0, false);
  }
  private buildCab() { const C = this.cab, P = this.paint, dark = std("#16161a", { roughness: 0.55 }), chrome = new THREE.MeshStandardMaterial({ color: "#e8eaee", roughness: 0.12, metalness: 1 }), stripe = new THREE.MeshPhysicalMaterial({ color: this.o.stripe, roughness: 0.35, clearcoat: 1 });
    const glass = new THREE.MeshPhysicalMaterial({ color: "#b8ccd8", roughness: 0.03, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
    const Lz = CAB_B - CAB_F, cz = (CAB_F + CAB_B) / 2;
    // floor, roof, rear wall, lower front, doors (below the belt line), the header above the windscreen
    box(C, CW - 0.06, 0.1, Lz, dark, [0, FLOOR - 0.05, cz]);
    rbox(C, CW + 0.02, 0.16, Lz + 0.06, 0.05, P, [0, ROOF - 0.08, cz]);
    box(C, CW, ROOF - 1.3, 0.07, P, [0, (ROOF + 1.3) / 2, CAB_B]);
    rbox(C, CW + 0.02, BELT - 1.02, 0.12, 0.04, P, [0, (BELT + 1.02) / 2, CAB_F + 0.04]);
    box(C, CW + 0.02, ROOF - WIN_T, 0.08, P, [0, (ROOF + WIN_T) / 2, CAB_F + 0.1]);
    for (const s of [-1, 1]) { const x = s * (CW / 2 - 0.01);
      box(C, 0.06, BELT - 1.3, Lz, P, [x, (BELT + 1.3) / 2, cz]); box(C, 0.065, 0.12, Lz * 0.98, stripe, [x + s * 0.004, 1.62, cz]); // door + stripe
      box(C, 0.07, WIN_T - BELT, 0.42, P, [x, (WIN_T + BELT) / 2, CAB_B + 0.21]); // the panel behind the door window
      box(C, 0.08, WIN_T - BELT + 0.04, 0.07, dark, [x, (WIN_T + BELT) / 2, CAB_F + 0.18], [-0.08, 0, 0]); // A-pillar
      box(C, 0.08, 0.05, Lz - 0.4, dark, [x, WIN_T, cz + 0.05]); box(C, 0.08, 0.05, Lz - 0.4, dark, [x, BELT + 0.01, cz + 0.05]); // window rubber
      const wg = new THREE.Mesh(new THREE.PlaneGeometry(Lz - 0.62, WIN_T - BELT - 0.04), glass); wg.position.set(x, (WIN_T + BELT) / 2, cz - 0.05); wg.rotation.y = Math.PI / 2; wg.renderOrder = 4; C.add(wg); this.winGlass.push(wg);
      if (this.o.winOpen?.[s > 0 ? 1 : 0]) wg.visible = false;
      // the door handle, the step, the front fender over the wheel
      box(C, 0.03, 0.04, 0.22, chrome, [x + s * 0.035, 2.02, CAB_B + 0.5]);
      box(C, 0.34, 0.05, 0.5, std("#2a2a2e", { metalness: 0.4, roughness: 0.5 }), [s * (CW / 2 - 0.12), 0.95, -3.85]);
      const fen = shad(new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.34, 24, 1, true, Math.PI * 1.5 - 1.25, 2.5), std("#1a1a1e", { side: THREE.DoubleSide }))); fen.rotation.z = Math.PI / 2; fen.position.set(s * 1.02, WR, AX[0]); C.add(fen);
      // mirrors on long stalks
      const st = cyl(C, 0.018, 0.018, 0.62, chrome, [s * (CW / 2 + 0.22), 2.45, CAB_F + 0.22], [0, 0, s * 1.2]); void st; cyl(C, 0.018, 0.018, 0.46, chrome, [s * (CW / 2 + 0.44), 2.5, CAB_F + 0.18], [0, 0, 0]);
      rbox(C, 0.06, 0.44, 0.26, 0.02, dark, [s * (CW / 2 + 0.46), 2.5, CAB_F + 0.16], [0, s * 0.35, 0]);
      const mg = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.4), new THREE.MeshStandardMaterial({ color: "#c8d4e0", roughness: 0.02, metalness: 1 })); mg.position.set(s * (CW / 2 + 0.46) + s * 0.0, 2.5, CAB_F + 0.16 + 0.035); mg.rotation.y = s * 0.35; C.add(mg);
      rbox(C, 0.05, 0.16, 0.16, 0.02, dark, [s * (CW / 2 + 0.3), 2.05, CAB_F + 0.05]); }
    // windscreen (slightly raked), wipers, grille, badge, bumper, headlights, the sun visor with its amber lights
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(CW - 0.16, WIN_T - BELT + 0.02), glass); ws.position.set(0, (WIN_T + BELT) / 2, CAB_F + 0.14); ws.rotation.x = -0.08; ws.renderOrder = 4; C.add(ws); this.winGlass.push(ws);
    box(C, CW - 0.1, 0.05, 0.06, dark, [0, BELT + 0.01, CAB_F + 0.11]); box(C, 0.06, WIN_T - BELT, 0.05, dark, [0, (WIN_T + BELT) / 2, CAB_F + 0.13], [-0.08, 0, 0]);
    for (const s of [-1, 1]) box(C, 0.72, 0.018, 0.02, dark, [s * 0.42, BELT + 0.1, CAB_F + 0.08], [0, 0, s * 0.35]);
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.52), new THREE.MeshStandardMaterial({ map: grilleT, roughness: 0.25, metalness: 0.6 })); gr.position.set(0, 1.62, CAB_F - 0.025); gr.rotation.y = Math.PI; C.add(gr);
    box(C, 1.56, 0.04, 0.05, chrome, [0, 1.9, CAB_F - 0.02]); box(C, 1.56, 0.04, 0.05, chrome, [0, 1.35, CAB_F - 0.02]);
    cyl(C, 0.11, 0.11, 0.03, chrome, [0, 2.04, CAB_F - 0.03], [Math.PI / 2, 0, 0], 24);
    rbox(C, CW + 0.08, 0.34, 0.24, 0.05, std("#24242a", { roughness: 0.5 }), [0, 0.86, CAB_F - 0.06]); box(C, CW + 0.04, 0.06, 0.02, stripe, [0, 0.9, CAB_F - 0.185]);
    for (const s of [-1, 1]) { const hm = emit("#fff8e8", 0.2); this.head.push(hm); box(C, 0.42, 0.17, 0.04, hm, [s * 0.86, 1.2, CAB_F - 0.03]); box(C, 0.46, 0.21, 0.05, chrome, [s * 0.86, 1.2, CAB_F - 0.01]);
      this.headGlow.push(glow(C, "#fff6dc", 1.6, [s * 0.86, 1.2, CAB_F - 0.2], 0.9)); box(C, 0.14, 0.1, 0.04, emit("#ffa020", 0.6), [s * 1.12, 1.2, CAB_F - 0.035]);
      const fl = emit("#fffbe8", 0.15); this.head.push(fl); cyl(C, 0.06, 0.06, 0.05, fl, [s * 0.62, 0.82, CAB_F - 0.19], [Math.PI / 2, 0, 0], 16);
      const bm = new THREE.SpotLight("#fff2d8", 0, 70, 0.42, 0.55, 1.2); bm.position.set(s * 0.86, 1.2, CAB_F - 0.3); bm.target.position.set(s * 0.6, 0, CAB_F - 30); C.add(bm, bm.target); this.beams.push(bm); }
    rbox(C, CW + 0.04, 0.07, 0.34, 0.03, dark, [0, ROOF + 0.02, CAB_F - 0.12], [0.12, 0, 0]);
    for (let i = 0; i < 5; i++) { const m = emit("#ffb020", 0.4); this.marks.push(m); cyl(C, 0.045, 0.045, 0.06, m, [(i - 2) * 0.42, ROOF + 0.07, CAB_F - 0.2], [0, 0, 0], 12); this.markGlow.push(glow(C, "#ffb030", 0.5, [(i - 2) * 0.42, ROOF + 0.09, CAB_F - 0.28], 0.85)); }
    // a sticker strip on top of the windscreen (inside), with the driver's slogan
    const sk = canvasTex(1024, 80, (g) => { const gr2 = g.createLinearGradient(0, 0, 1024, 0); gr2.addColorStop(0, "#1a2a6a"); gr2.addColorStop(0.5, "#5a1a6a"); gr2.addColorStop(1, "#1a2a6a"); g.fillStyle = gr2; g.fillRect(0, 0, 1024, 80); g.fillStyle = "#ffe070"; g.font = "900 54px 'Arial Black', Arial"; g.textAlign = "center"; g.fillText(this.o.seed === 2 ? "RAJA TURUNAN" : this.o.seed === 1 ? "PELAN ASAL SAMPAI" : "SABAR", 512, 60); });
    // two one-sided faces so the slogan reads the right way from outside AND from the driver's seat
    const skMat = new THREE.MeshStandardMaterial({ map: sk, roughness: 0.4, transparent: true, opacity: 0.92 }); const skm = new THREE.Mesh(new THREE.PlaneGeometry(CW - 0.2, 0.13), skMat); skm.position.set(0, WIN_T - 0.08, CAB_F + 0.155); skm.rotation.set(-0.08, Math.PI, 0); C.add(skm);
    const ski = new THREE.Mesh(new THREE.PlaneGeometry(CW - 0.2, 0.13), skMat); ski.position.set(0, WIN_T - 0.08, CAB_F + 0.16); ski.rotation.set(0.08, 0, 0); C.add(ski);
    // the exhaust stack behind the cab, right side, with a heat shield
    cyl(C, 0.075, 0.075, 2.5, std("#3a3a3e", { metalness: 0.7, roughness: 0.45 }), [CW / 2 - 0.15, 2.35, CAB_B + 0.17]); cyl(C, 0.1, 0.1, 0.9, chrome, [CW / 2 - 0.15, 2.7, CAB_B + 0.17]);
    cyl(C, 0.08, 0.075, 0.12, std("#1a1a1c"), [CW / 2 - 0.15, 3.66, CAB_B + 0.17], [0.3, 0, 0]);
  }
  /** top of the exhaust stack (truck-local) */
  static EXH: V3 = [CW / 2 - 0.15, 3.72, CAB_B + 0.2];
  private buildChassis() { const B = this.body, dark = std("#1a1a1e", { roughness: 0.6 }), chrome = new THREE.MeshStandardMaterial({ color: "#e4e6ea", roughness: 0.14, metalness: 1 }), steel = std("#3a3c40", { metalness: 0.5, roughness: 0.5 });
    for (const s of [-1, 1]) box(B, 0.12, 0.28, 10.9, dark, [s * 0.45, 0.98, 0.1]);
    box(B, 1.2, 0.6, 1.8, std("#2a2a2c", { roughness: 0.7 }), [0, 0.95, -4.5]); // engine under the cab
    cyl(B, 0.28, 0.28, 1.25, chrome, [-0.92, 0.9, -2.3], [0, 0, Math.PI / 2], 28); for (const k of [-0.5, 0.5]) cyl(B, 0.3, 0.3, 0.04, steel, [-0.92 + k * 1.1, 0.9, -2.3], [0, 0, Math.PI / 2], 28); // fuel tank
    box(B, 0.5, 0.42, 0.6, steel, [0.92, 0.9, -2.4]); cyl(B, 0.16, 0.16, 1.0, steel, [0.92, 0.88, -1.3], [0, 0, Math.PI / 2]); cyl(B, 0.16, 0.16, 1.0, steel, [-0.92, 0.88, -1.0], [0, 0, Math.PI / 2]); // battery box, air tanks
    cyl(B, 0.06, 0.06, 1.8, steel, [0, 0.72, -1.2], [Math.PI / 2, 0, 0], 12); // drive shaft
    for (const z of [AX[1], AX[2]]) { box(B, 1.7, 0.2, 0.24, steel, [0, WR, z]); box(B, 0.28, 0.12, 1.3, steel, [0.6, 0.84, z]); box(B, 0.28, 0.12, 1.3, steel, [-0.6, 0.84, z]); }
    box(B, 1.8, 0.16, 0.2, steel, [0, WR, AX[0]]);
    // rear: under-run bar with lamps, mud flaps with words
    box(B, 2.3, 0.14, 0.14, std("#c8c4b8", { roughness: 0.6 }), [0, 0.6, 5.5]);
    for (const s of [-1, 1]) { const tm = emit("#ff2a1a", 0.35); this.tail.push(tm); box(B, 0.3, 0.14, 0.04, tm, [s * 0.95, 0.75, 5.58]); box(B, 0.1, 0.14, 0.04, emit("#ffa020", 0.5), [s * 0.7, 0.75, 5.58]); this.tailGlow.push(glow(B, "#ff2a1a", 0.9, [s * 0.95, 0.75, 5.7], 0.9));
      const flap = canvasTex(128, 192, (g) => { g.fillStyle = "#121214"; g.fillRect(0, 0, 128, 192); g.fillStyle = "#e8e4dc"; g.font = "900 34px Arial Black, Arial"; g.textAlign = "center"; g.fillText(s < 0 ? "SABAR" : "IKHLAS", 64, 104); g.fillStyle = "#c8322a"; g.fillRect(10, 150, 108, 10); });
      const fm = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.72), new THREE.MeshStandardMaterial({ map: flap, roughness: 0.8, side: THREE.DoubleSide })); fm.position.set(s * 0.98, 0.42, 4.25); B.add(fm);
      for (let k = 0; k < 4; k++) { const m = emit("#ffa020", 0.4); this.marks.push(m); box(B, 0.05, 0.06, 0.1, m, [s * 1.23, 1.12, -2.6 + k * 2.3]); this.markGlow.push(glow(B, "#ffa030", 0.35, [s * 1.27, 1.12, -2.6 + k * 2.3], 0.8)); } }
  }
  private buildBox() { const B = this.body, o = this.o, z0 = -3.28, z1 = 5.5, L = z1 - z0, y0 = 1.34, h = 1.15, wood = std("#5a3a22", { roughness: 0.85 }), dark = std("#2a2220", { roughness: 0.8 });
    box(B, CW, 0.14, L, wood, [0, y0, (z0 + z1) / 2]); box(B, CW + 0.04, 0.1, L, std("#1a1a1e"), [0, y0 - 0.1, (z0 + z1) / 2]);
    const side = plankTex(o, L, h), sm = new THREE.MeshStandardMaterial({ map: side, roughness: 0.75 });
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.07, h, L), [dark, dark, dark, dark, dark, dark]); p.position.set(s * (CW / 2 - 0.035), y0 + 0.07 + h / 2, (z0 + z1) / 2); shad(p); B.add(p);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(L, h), sm); f.position.set(s * (CW / 2 + 0.002), y0 + 0.07 + h / 2, (z0 + z1) / 2); f.rotation.y = s * Math.PI / 2; f.receiveShadow = true; B.add(f);
      box(B, 0.08, 0.06, L, std("#e8e4dc", { roughness: 0.5 }), [s * (CW / 2 + 0.01), y0 + 0.07 + h, (z0 + z1) / 2]); }
    // the tall headboard behind the cab with the slogan, the tailgate with art
    const hb = plankTex(o, CW, 1.95, o.head), hbm = new THREE.MeshStandardMaterial({ map: hb, roughness: 0.75 });
    const hbox = new THREE.Mesh(new THREE.BoxGeometry(CW, 1.95, 0.08), [dark, dark, dark, dark, hbm, hbm]); hbox.position.set(0, y0 + 0.07 + 1.95 / 2, z0 + 0.04); shad(hbox); B.add(hbox);
    const tg = plankTex(o, CW, h, o.back, o.backArt), tgm = new THREE.MeshStandardMaterial({ map: tg, roughness: 0.75 });
    const tbox = new THREE.Mesh(new THREE.BoxGeometry(CW, h, 0.08), [dark, dark, dark, dark, tgm, dark]); tbox.position.set(0, y0 + 0.07 + h / 2, z1 - 0.04); shad(tbox); B.add(tbox);
    for (const s of [-1, 1]) { const m = emit("#ff3a20", 0.4); this.marks.push(m); box(B, 0.08, 0.08, 0.04, m, [s * 1.1, y0 + h + 0.15, z1 + 0.01]); this.markGlow.push(glow(B, "#ff3a20", 0.45, [s * 1.1, y0 + h + 0.15, z1 + 0.1], 0.85));
      box(B, 0.8, 0.06, 0.02, emit("#e8301a", 0.5), [s * 0.7, y0 + 0.25, z1 + 0.01]); box(B, 0.3, 0.06, 0.021, std("#f4f4f4", { roughness: 0.3 }), [s * 0.12, y0 + 0.25, z1 + 0.012]); } // reflective tape
    // the tarp: a low gable over the load, tied down with ropes
    const ty = y0 + 0.07 + h, tp = new THREE.Shape(); tp.moveTo(-CW / 2 - 0.02, 0); tp.quadraticCurveTo(-CW / 2 + 0.1, 0.55, -0.2, 0.78); tp.quadraticCurveTo(0, 0.82, 0.2, 0.78); tp.quadraticCurveTo(CW / 2 - 0.1, 0.55, CW / 2 + 0.02, 0); tp.lineTo(-CW / 2 - 0.02, 0);
    const tg2 = new THREE.ExtrudeGeometry(tp, { depth: L - 0.12, bevelEnabled: false, curveSegments: 10 }); tg2.translate(0, 0, -(L - 0.12) / 2);
    const tarpT = canvasTex(512, 256, (g) => { g.fillStyle = o.tarp; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.04 + 0.05 * hash(i)})`; g.fillRect(hash(i * 3) * 512, 0, 4 + 12 * hash(i * 5), 256); } g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 3; for (let x = 0; x < 512; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } });
    tarpT.wrapS = tarpT.wrapT = THREE.RepeatWrapping; tarpT.repeat.set(0.25, 0.25);
    const tarp = shad(new THREE.Mesh(tg2, new THREE.MeshStandardMaterial({ map: tarpT, roughness: 0.7, side: THREE.DoubleSide }))); tarp.position.set(0, ty, (z0 + z1) / 2 + 0.02); B.add(tarp);
    const rope = std("#d8c8a0", { roughness: 0.9 }), rp3 = tp.getPoints(24).filter((p, i, a) => i < a.length - 1 && !(i > 0 && p.y < 0.001 && Math.abs(p.x) < CW / 2 - 0.05)).map((p) => V(p.x * 1.012, p.y * 1.015 + 0.004, 0));
    const ropeG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp3), 40, 0.013, 6, false); for (let k = 0; k < 7; k++) { const z = z0 + 0.6 + (k * (L - 1.2)) / 6; const rp = shad(new THREE.Mesh(ropeG, rope)); rp.position.set(0, ty, z); B.add(rp); }
  }
  private buildWheels() { const tyre = new THREE.MeshStandardMaterial({ color: "#1a1a1c", roughness: 0.9, map: tyreT }), side = std("#141416", { roughness: 0.85 }), rim = new THREE.MeshStandardMaterial({ color: this.o.rim, roughness: 0.35, metalness: 0.5 }), nut = new THREE.MeshStandardMaterial({ color: "#d8dadc", roughness: 0.2, metalness: 1 });
    const prof = [[0.33, -0.15], [0.47, -0.15], [0.52, -0.12], [WR, -0.06], [WR, 0.06], [0.52, 0.12], [0.47, 0.15], [0.33, 0.15]].map(([r, y]) => new THREE.Vector2(r, y)), tG = new THREE.LatheGeometry(prof, 36); tG.rotateZ(Math.PI / 2);
    const mkWheel = (x: number, z: number, front: boolean, outer: boolean) => { const o = new THREE.Group(); o.position.set(x, WR, z); this.body.add(o); const s = Math.sign(x);
      const t = shad(new THREE.Mesh(tG, tyre)); o.add(t); const sw = new THREE.Mesh(new THREE.RingGeometry(0.33, 0.49, 36), side); sw.rotation.y = s * Math.PI / 2; sw.position.x = s * 0.151; o.add(sw);
      if (outer) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.02, 32).rotateZ(Math.PI / 2), rim); d.position.x = s * 0.12; o.add(shad(d));
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.1, 20).rotateZ(Math.PI / 2), nut); hub.position.x = s * 0.17; o.add(hub);
        for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, n = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 6).rotateZ(Math.PI / 2), nut); n.position.set(s * 0.14, Math.cos(a) * 0.17, Math.sin(a) * 0.17); o.add(n); }
        for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + 0.2, hole = new THREE.Mesh(new THREE.CircleGeometry(0.045, 14), std("#0a0a0a")); hole.position.set(s * 0.131, Math.cos(a) * 0.255, Math.sin(a) * 0.255); hole.rotation.y = s * Math.PI / 2; o.add(hole); } }
      // the brake drum behind the rim: glows when hot (setHeat)
      const dm = new THREE.MeshStandardMaterial({ color: "#3a3634", roughness: 0.6, metalness: 0.4, emissive: "#000000" }); this.drums.push(dm); const dr = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.18, 28).rotateZ(Math.PI / 2), dm); dr.position.x = -s * 0.12; o.add(dr);
      this.wheels.push({ o, front, z, x }); };
    mkWheel(-1.0, AX[0], true, true); mkWheel(1.0, AX[0], true, true);
    for (const z of [AX[1], AX[2]]) for (const s of [-1, 1]) { mkWheel(s * 0.8, z, false, false); mkWheel(s * 1.11, z, false, true); }
  }
  private buildInterior() { const I = this.inner, cloth = new THREE.MeshStandardMaterial({ ...pbr("fabric_pattern_07", 2, 2), color: "#6a5a4a", roughness: 0.85 }), plastic = std("#2a2a2e", { roughness: 0.55 }), beige = std("#b8ad98", { roughness: 0.9 }), chrome = new THREE.MeshStandardMaterial({ color: "#d8dadc", roughness: 0.2, metalness: 1 });
    const Lz = CAB_B - CAB_F, cz = (CAB_F + CAB_B) / 2;
    box(I, CW - 0.16, 0.02, Lz - 0.1, beige, [0, ROOF - 0.17, cz]); // headliner
    box(I, CW - 0.2, 0.01, 1.4, std("#3a3028", { roughness: 1 }), [0, FLOOR + 0.006, -4.6]); // floor mat
    for (const s of [-1, 1]) box(I, 0.03, BELT - FLOOR - 0.1, Lz - 0.3, std("#4a4a50", { roughness: 0.8 }), [s * (CW / 2 - 0.05), (BELT + FLOOR) / 2, cz]); // door cards
    // dashboard + rug on top + instrument hood + the gauges + switches
    const dz = CAB_F + 0.36; rbox(I, CW - 0.12, 0.42, 0.5, 0.06, plastic, [0, 1.98, dz]); box(I, CW - 0.4, 0.03, 0.3, new THREE.MeshStandardMaterial({ map: fur, roughness: 1 }), [-0.1, 2.21, dz - 0.08]);
    rbox(I, 0.62, 0.16, 0.24, 0.04, plastic, [DRIVER[0], 2.24, dz + 0.1]);
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.28), new THREE.MeshBasicMaterial({ map: this.gauges.tex, toneMapped: false })); gp.position.set(DRIVER[0], 2.2, dz + 0.27); gp.rotation.x = -0.32; I.add(gp); // gauges sit in front of the dash and hood faces
    this.exhLamp = emit("#ffa020", 0.15); box(I, 0.05, 0.03, 0.01, this.exhLamp, [DRIVER[0] + 0.2, 2.31, dz + 0.215]);
    this.toggle.position.set(...EXH_SW); I.add(this.toggle); box(this.toggle, 0.08, 0.06, 0.03, plastic, [0, 0, 0]); const tl = cyl(this.toggle, 0.008, 0.01, 0.07, chrome, [0, 0.035, 0.0]); tl.name = "tl"; box(I, 0.1, 0.03, 0.005, emit("#fff0c0", 0.4), [EXH_SW[0], EXH_SW[1] - 0.05, EXH_SW[2] + 0.02]);
    // steering wheel (big, almost flat) on its column
    this.swheel.position.set(...WHEEL_C); this.swheel.rotation.x = WHEEL_TILT; I.add(this.swheel);
    const rim = shad(new THREE.Mesh(new THREE.TorusGeometry(WHEEL_R, 0.022, 12, 40), std("#1c1c20", { roughness: 0.5 }))); this.swheel.add(rim);
    for (const a of [0, 2.1, 4.2]) { const sp = box(this.swheel, 0.03, WHEEL_R, 0.012, plastic, [Math.cos(a + Math.PI / 2) * WHEEL_R / 2, Math.sin(a + Math.PI / 2) * WHEEL_R / 2, 0]); sp.rotation.z = a; }
    cyl(this.swheel, 0.07, 0.07, 0.04, plastic, [0, 0, 0.0], [Math.PI / 2, 0, 0]);
    const col = cyl(I, 0.04, 0.05, 0.55, plastic, [WHEEL_C[0], WHEEL_C[1] - 0.18, WHEEL_C[2] - 0.2], [-0.62, 0, 0]); col.name = "column"; // hidden with the wheel for the dial inserts
    // gear lever with a round knob and a pattern plate, the hand brake
    this.lever.position.set(...LEVER_P); I.add(this.lever); cyl(this.lever, 0.012, 0.016, LEVER_L, chrome, [0, LEVER_L / 2, 0], [0, 0, 0], 12);
    const knob = shad(new THREE.Mesh(new THREE.SphereGeometry(0.042, 20, 14), std("#141416", { roughness: 0.3 }))); knob.position.y = LEVER_L + 0.02; this.lever.add(knob);
    const pat = canvasTex(64, 64, (g) => { g.fillStyle = "#141416"; g.fillRect(0, 0, 64, 64); g.strokeStyle = "#f4f2ec"; g.lineWidth = 3; g.beginPath(); for (const x of [14, 32, 50]) { g.moveTo(x, 12); g.lineTo(x, 52); } g.moveTo(14, 32); g.lineTo(50, 32); g.stroke(); g.fillStyle = "#f4f2ec"; g.font = "bold 10px Arial"; g.fillText("1  3  5", 10, 10); g.fillText("2  4  6", 10, 62); });
    const pp = new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), new THREE.MeshBasicMaterial({ map: pat })); pp.position.y = LEVER_L + 0.062; pp.rotation.x = -Math.PI / 2; this.lever.add(pp);
    const boot = shad(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 16), std("#1a1a1c", { roughness: 0.9 }))); boot.position.set(LEVER_P[0], FLOOR + 0.08, LEVER_P[2]); I.add(boot);
    cyl(I, 0.012, 0.012, 0.35, chrome, [-0.08, FLOOR + 0.2, -4.35], [0.5, 0, 0], 10);
    // pedals: clutch, brake (animated), accelerator
    this.pedal.position.set(...PEDAL_P); I.add(this.pedal); box(this.pedal, 0.03, 0.34, 0.03, chrome, [0, -0.17, 0]); box(this.pedal, 0.13, 0.03, 0.09, std("#2a2a2e", { roughness: 0.9 }), [0, -0.33, 0.05], [0.9, 0, 0]);
    box(I, 0.11, 0.03, 0.08, std("#2a2a2e"), [PEDAL_P[0] - 0.26, 1.66, PEDAL_P[2] + 0.12], [0.9, 0, 0]); box(I, 0.09, 0.03, 0.2, std("#2a2a2e"), [PEDAL_P[0] + 0.26, 1.58, PEDAL_P[2] + 0.12], [0.75, 0, 0]);
    // seats: the driver's bucket and the passenger bench (cushion top at DRIVER[2] / PASSENGER[2])
    rbox(I, 0.56, 0.12, 0.52, 0.05, cloth, [DRIVER[0], DRIVER[2] - 0.06, DRIVER[1] + 0.02]); rbox(I, 0.56, 0.72, 0.13, 0.05, cloth, [DRIVER[0], DRIVER[2] + 0.36, DRIVER[1] + 0.3], [-0.12, 0, 0]); box(I, 0.3, DRIVER[2] - FLOOR - 0.1, 0.4, plastic, [DRIVER[0], (DRIVER[2] + FLOOR) / 2 - 0.05, DRIVER[1] + 0.02]);
    rbox(I, 1.0, 0.12, 0.52, 0.05, cloth, [-0.6, PASSENGER[2] - 0.06, PASSENGER[1] + 0.02]); rbox(I, 1.0, 0.7, 0.13, 0.05, cloth, [-0.6, PASSENGER[2] + 0.35, PASSENGER[1] + 0.3], [-0.12, 0, 0]); box(I, 1.0, PASSENGER[2] - FLOOR - 0.1, 0.4, plastic, [-0.6, (PASSENGER[2] + FLOOR) / 2 - 0.05, PASSENGER[1] + 0.02]);
    // the curtain on the back wall, a charm hanging at the windscreen, a little clip fan, a tissue box
    const cu = new THREE.Mesh(new THREE.PlaneGeometry(CW - 0.2, 0.62), new THREE.MeshStandardMaterial({ map: curtainT, roughness: 0.9, side: THREE.DoubleSide })); cu.position.set(0, 2.52, CAB_B - 0.05); I.add(cu);
    this.charm.position.set(0.0, WIN_T - 0.1, CAB_F + 0.24); I.add(this.charm); cyl(this.charm, 0.003, 0.003, 0.24, std("#e8d8a0"), [0, -0.12, 0], [0, 0, 0], 4);
    for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), std(k % 2 ? "#6a3a1a" : "#c8a040", { roughness: 0.4 })); b.position.set(0.02 * Math.sin(k), -0.12 - k * 0.012, 0.02 * Math.cos(k)); this.charm.add(b); }
    const tas = shad(new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.06, 8), std("#c8202a"))); tas.position.y = -0.27; this.charm.add(tas);
    this.fanB.position.set(-0.75, 2.32, dz - 0.05); I.add(this.fanB); cyl(I, 0.012, 0.012, 0.1, plastic, [-0.75, 2.26, dz - 0.05]); const cage = shad(new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.005, 6, 24), chrome)); cage.position.set(-0.75, 2.32, dz - 0.05); I.add(cage);
    for (let k = 0; k < 3; k++) { const bl = box(this.fanB, 0.02, 0.06, 0.004, std("#3a8ad8"), [0, 0, 0]); bl.geometry.translate(0, 0.035, 0); bl.rotation.z = (k * Math.PI * 2) / 3; }
    rbox(I, 0.2, 0.08, 0.11, 0.02, std("#f4f0e8"), [-0.35, 2.27, dz - 0.1]);
    this.cabLight = new THREE.PointLight("#ffd8b0", 0, 2.6, 2); this.cabLight.position.set(-0.2, 2.45, -4.6); I.add(this.cabLight);
    const dl = new THREE.PointLight("#9ad0ff", 0.08, 0.9, 2); dl.position.set(DRIVER[0], 2.3, dz + 0.35); I.add(dl);
  }
  /** x-ray powertrain for the mechanism shot: engine block with six pumping pistons, gearbox, shaft, exhaust with the brake flap */
  pistons: THREE.Mesh[] = []; crank?: THREE.Mesh; flap?: THREE.Mesh; shaft?: THREE.Mesh; gas: THREE.Vector3[] = [];
  private buildXray() { const X = new THREE.Group(); this.xray = X; this.g.add(X); X.visible = false; const glowM = (c: string, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false, transparent: true, opacity: 0.95 });
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.62, 1.5), new THREE.MeshBasicMaterial({ color: "#5ab0ff", transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false })); block.position.set(0, 1.05, -4.5); X.add(block);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(block.geometry), new THREE.LineBasicMaterial({ color: new THREE.Color("#8ad0ff").multiplyScalar(1.6), toneMapped: false })); edges.position.copy(block.position); X.add(edges);
    for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 16), glowM("#9ad8ff", 1.0)); p.position.set(0, 1.15, -5.1 + i * 0.24); X.add(p); this.pistons.push(p); }
    this.crank = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 12).rotateX(Math.PI / 2), glowM("#9ad8ff", 0.9)); this.crank.position.set(0, 0.86, -4.5); X.add(this.crank);
    const gb = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.7, 16).rotateX(Math.PI / 2), glowM("#5ab0ff", 0.9)); gb.position.set(0, 0.86, -3.4); (gb.material as THREE.MeshBasicMaterial).opacity = 0.55; X.add(gb);
    this.shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.6, 12).rotateX(Math.PI / 2), glowM("#9ad8ff", 0.9)); this.shaft.position.set(0, 0.78, -0.2); X.add(this.shaft);
    const ex: [number, number, number][] = [[0.35, 1.05, -4.7], [0.7, 0.95, -4.2], [0.95, 1.1, -3.6], [CW / 2 - 0.15, 1.4, CAB_B + 0.17], [CW / 2 - 0.15, 3.6, CAB_B + 0.17]]; this.gas = ex.map((p) => V(...p));
    for (let i = 0; i < ex.length - 1; i++) { const a = V(...ex[i]), b = V(...ex[i + 1]), m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, a.distanceTo(b), 12), new THREE.MeshBasicMaterial({ color: "#ffb070", transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false })); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); X.add(m); }
    this.flap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.012, 20), glowM("#ffb020", 1.8)); this.flap.position.set(CW / 2 - 0.15, 1.9, CAB_B + 0.17); X.add(this.flap);
  }
  // ---------------- per-frame controls ----------------
  /** wheel spin from distance travelled (m) and front-wheel steering (rad) */
  roll(dist: number, steer = 0) { for (const w of this.wheels) { w.o.rotation.set(-dist / WR, w.front ? steer : 0, 0, "YXZ"); } }
  /** brake drum heat 0..1: dark -> dull red -> orange */
  heatL: THREE.PointLight[] = [];
  heat(k: number) { this.heatL.forEach((l) => (l.intensity = 7 * k * k)); const c = new THREE.Color(); if (k < 0.5) c.setRGB(0.6 * (k / 0.5), 0.05 * (k / 0.5), 0); else c.setRGB(0.6 + 1.6 * (k - 0.5), 0.05 + 0.5 * (k - 0.5), 0.02); for (const d of this.drums) { d.emissive.copy(c); d.emissiveIntensity = k > 0.02 ? 1 + 2 * k : 0; } this.heatK = k; this.holeM.color.setRGB(0.04, 0.04, 0.04).lerp(c.clone().multiplyScalar(1.6), Math.min(1, k * 1.3)); }
  /** head lights on/off, brake 0..1, markers on/off */
  lights(head: boolean, brake: number, marks: boolean) {
    this.head.forEach((m) => m.color.set("#fff8e8").multiplyScalar(head ? 3 : 0.25)); this.headGlow.forEach((s) => (s.visible = head)); this.beams.forEach((b) => (b.intensity = head ? 60 : 0));
    this.tail.forEach((m) => m.color.set("#ff2a1a").multiplyScalar(0.35 + (head ? 0.8 : 0) + 2.4 * brake)); this.tailGlow.forEach((s) => { s.visible = head || brake > 0.05; s.scale.setScalar(0.6 + 1.2 * brake); (s.material as THREE.SpriteMaterial).opacity = Math.min(1, 0.45 + brake); });
    this.marks.forEach((m) => m.color.copy(m.userData.c ??= m.color.clone()).multiplyScalar(marks ? 6 : 1)); this.markGlow.forEach((s) => (s.visible = marks)); }
  /** gauges: speed km/h, engine rpm, exhaust brake lamp */
  dash(kmh: number, rpm: number, exh: boolean, t: number) { this.exhLamp.color.set("#ffa020").multiplyScalar(exh ? 3.5 : 0.12);
    this.gauges.draw(`${Math.round(kmh * 2)}|${Math.round(rpm / 10)}|${exh}`, (g, W, H) => { g.fillStyle = "#08090c"; g.fillRect(0, 0, W, H);
      const dial = (cx: number, max: number, val: number, step: number, label: string, red?: number, green?: [number, number]) => { const cy = H * 0.55, r = H * 0.42, a0 = Math.PI * 0.8, a1 = Math.PI * 2.2, A = (v: number) => a0 + (a1 - a0) * Math.min(1, Math.max(0, v / max));
        g.strokeStyle = "#2a2c34"; g.lineWidth = 8; g.beginPath(); g.arc(cx, cy, r, a0, a1); g.stroke();
        if (green) { g.strokeStyle = "#2ac85a"; g.lineWidth = 8; g.beginPath(); g.arc(cx, cy, r, A(green[0]), A(green[1])); g.stroke(); }
        if (red) { g.strokeStyle = "#e82a2a"; g.lineWidth = 8; g.beginPath(); g.arc(cx, cy, r, A(red), a1); g.stroke(); }
        g.fillStyle = "#e8eaf0"; g.font = "bold 17px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; for (let v = 0; v <= max; v += step) { const a = A(v); g.fillRect(cx + Math.cos(a) * (r - 18) - 2, cy + Math.sin(a) * (r - 18) - 2, 4, 4); g.fillText(String(label === "RPM" ? v / 1000 : v), cx + Math.cos(a) * (r - 34), cy + Math.sin(a) * (r - 34)); }
        g.font = "bold 14px Arial"; g.fillStyle = "#9aa0b0"; g.fillText(label === "RPM" ? "x1000 r/min" : "km/h", cx, cy + r * 0.55);
        const a = A(val); g.strokeStyle = "#ff5a1a"; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(cx - Math.cos(a) * 12, cy - Math.sin(a) * 12); g.lineTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8)); g.stroke(); g.fillStyle = "#c8c8cc"; g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.fill(); };
      dial(W * 0.27, 120, kmh, 20, "KM"); dial(W * 0.73, 3500, rpm, 500, "RPM", 2700, [1000, 2200]);
      g.fillStyle = exh ? "#ffb020" : "#3a2a10"; g.font = "bold 18px Arial"; g.textAlign = "center"; g.fillText("EXH", W * 0.5, H * 0.18); g.beginPath(); g.arc(W * 0.5, H * 0.3, 8, 0, 7); g.fill(); void t; }); }
  /** gear lever: blend between two slots (u 0..1) with an optional rattle */
  gear(a: keyof typeof GEARS, b: keyof typeof GEARS, u: number, rattle = 0) { const A = GEARS[a], B = GEARS[b]; this.lever.rotation.set(A[0] + (B[0] - A[0]) * u + rattle * 0.05, 0, A[1] + (B[1] - A[1]) * u + rattle * 0.03, "XZY"); }
  /** world position of the gear knob (needs the truck's matrices up to date) */
  knob() { this.lever.updateMatrixWorld(true); return this.lever.localToWorld(V(0, LEVER_L + 0.02, 0)); }
  /** brake pedal travel 0..1 and its pad's world position */
  press(k: number) { this.pedal.rotation.x = 0.55 * k; }
  pad() { this.pedal.updateMatrixWorld(true); return this.pedal.localToWorld(V(0, -0.33, 0.05)); }
  /** steering wheel turn (rad) and a hand grip point on its rim at clock angle a (0 = top, + = clockwise) */
  turn(r: number) { this.swheel.rotation.set(WHEEL_TILT, 0, -r, "XYZ"); }
  grip(a: number) { this.swheel.updateMatrixWorld(true); return this.swheel.localToWorld(V(Math.sin(a) * WHEEL_R, Math.cos(a) * WHEEL_R, 0.02)); }
  /** exhaust brake toggle 0 (off) .. 1 (on) */
  flip(k: number) { const tl = this.toggle.getObjectByName("tl"); if (tl) tl.rotation.x = -0.6 + 1.2 * k; }
  /** life in the cab: the charm swings with braking/vibration, the fan spins */
  life(t: number, swing = 0, vib = 0) { this.charm.rotation.set(0.12 * swing + 0.05 * Math.sin(t * 3.1) * (0.3 + vib), 0, 0.06 * Math.sin(t * 2.3 + 1) * (0.3 + vib)); this.fanB.rotation.z = t * 40; this.inner.position.y = 0; this.cab.position.y = vib * 0.004 * Math.sin(t * 61) + vib * 0.002 * Math.sin(t * 97); }
  /** local -> world for a truck-local point */
  w(p: V3) { this.g.updateMatrixWorld(true); return this.g.localToWorld(V(...p)); }
  /** world positions of the rear brake drums (for smoke) */
  drumPts() { this.g.updateMatrixWorld(true); return this.wheels.filter((w) => !w.front && Math.abs(w.x) > 1).map((w) => w.o.localToWorld(V(Math.sign(w.x) * 0.05, 0, 0))); }
  /** see through the body (mechanism shot): every material gets transparent at opacity k */
  ghost(k: number) { this.body.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; const ms = Array.isArray(m.material) ? m.material : [m.material]; ms.forEach((q) => { if (q.userData.o0 === undefined) q.userData.o0 = q.opacity; q.transparent = k < 0.999 || q.userData.o0 < 1; q.opacity = q.userData.o0 * k; q.depthWrite = k > 0.5; }); m.castShadow = k > 0.5; }); if (this.xray) this.xray.visible = k < 0.999; }
  /** the x-ray engine at time t: pistons pump at rpm, the shaft spins, the exhaust flap closes (flapK 0 open .. 1 shut) */
  run(t: number, rpm: number, flapK: number) { if (!this.xray) return; const w = (rpm / 60) * Math.PI * 2 * 0.25; this.pistons.forEach((p, i) => (p.position.y = 1.15 + 0.08 * Math.sin(t * w + [0, 4, 2, 2, 4, 0][i] * 1.047)));
    if (this.crank) this.crank.rotation.z = t * w; if (this.shaft) this.shaft.rotation.z = t * w * 0.4; if (this.flap) this.flap.rotation.z = (1 - flapK) * Math.PI / 2; }
}

// Film kit for "Gigi Rendah di KM 100": effect pools (smoke, dust, gravel, sparks, flashes, sound rings, horn
// bursts), a screen overlay (speed lines, impact flashes, a red horror vignette), 3D close-up limbs (sleeve + dark
// mitten hand, jeans + shoe on the brake pedal) and the cow cart for the boss's joke. Pure functions of time.
import * as THREE from "three";
import { TEX, SpritePool } from "../kopi/fx";
import { canvasTex, LiveTex } from "../ketindihan2/sets";
import { hash } from "../../lib/acting";
import { NOINK } from "../bridge/ink";
import { V, std, shad } from "./road";
import { mdl, CLIPS } from "./models";

// ---------------- textures for the 2D effects (the reference draws its effects flat over the 3D) ----------------
/** a hand-brushed ring (sound of the engine, the laugh ring): three uneven arcs */
export const RING_T = canvasTex(256, 256, (g) => { g.translate(128, 128); g.lineCap = "round"; g.strokeStyle = "#ffffff";
  for (let k = 0; k < 3; k++) { g.lineWidth = 16 - k * 3; g.beginPath(); g.arc(0, 0, 104 - k * 2, -0.3 + k * 2.15, -0.3 + k * 2.15 + 1.75); g.stroke(); } });
/** comic burst lines (horn blasts): short wedges around an empty middle */
export const HORN_T = canvasTex(256, 256, (g) => { g.translate(128, 128); g.fillStyle = "#ffffff";
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2 + 0.2 * hash(i), r0 = 62 + 10 * hash(i * 3), r1 = 108 + 16 * hash(i * 5), w = 0.07 + 0.04 * hash(i * 7);
    g.beginPath(); g.moveTo(Math.cos(a - w) * r0, Math.sin(a - w) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.lineTo(Math.cos(a + w) * r0, Math.sin(a + w) * r0); g.closePath(); g.fill(); } });
/** a grain of gravel / a chip of brake dust */
export const GRIT_T = canvasTex(32, 32, (g) => { g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(6, 10); g.lineTo(20, 4); g.lineTo(28, 16); g.lineTo(18, 28); g.lineTo(5, 22); g.closePath(); g.fill(); });
/** soft smoke with a darker core (burning brakes) */
export const SMOKE_T = canvasTex(128, 128, (g) => { for (let i = 0; i < 7; i++) { const x = 64 + (hash(i) - 0.5) * 50, y = 64 + (hash(i * 3) - 0.5) * 50, r = 26 + 20 * hash(i * 5); const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } });
/** a streak (speed of a passing truck, dust whipped along) */
export const STREAK_T = canvasTex(128, 32, (g) => { const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.7, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 13, 128, 6); });

// ---------------- the screen overlay ----------------
export class Overlay {
  m: THREE.Mesh; tex = new LiveTex(540, 960);
  constructor(R: THREE.Object3D) { this.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.tex.tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
    this.m.renderOrder = 999; this.m.frustumCulled = false; this.m.layers.set(NOINK); this.m.visible = false; R.add(this.m); }
  /** draw into the overlay (key = when to redraw) and stick it in front of the camera */
  show(cam: THREE.PerspectiveCamera, key: string, fn: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
    const d = Math.max(cam.near * 2, 0.08), h = 2 * d * Math.tan((cam.fov * Math.PI) / 360), w = h * (1080 / 1920);
    this.m.position.copy(cam.position).add(V(0, 0, -d).applyQuaternion(cam.quaternion)); this.m.quaternion.copy(cam.quaternion); this.m.scale.set(w, h, 1); this.m.visible = true; this.tex.draw(key, fn); }
}
/** radial speed lines around the frame edge (k 0..1), seeded by the frame so they flicker like drawn ones */
export const speedLines = (g: CanvasRenderingContext2D, w: number, h: number, k: number, f: number, col = "255,255,255") => { if (k <= 0.01) return; const cx = w / 2, cy = h * 0.46;
  for (let i = 0; i < 46; i++) { const a = hash(i * 1.7 + f * 0.37) * Math.PI * 2, r0 = (0.34 + 0.18 * hash(i * 3.1 + f)) * h, L = (0.12 + 0.22 * hash(i * 5.3 + f * 0.7)) * h * k;
    g.strokeStyle = `rgba(${col},${(0.35 + 0.45 * hash(i * 7 + f)) * k})`; g.lineWidth = 2 + 4 * hash(i * 9.1 + f); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 1.2); g.lineTo(cx + Math.cos(a) * (r0 + L), cy + Math.sin(a) * (r0 + L) * 1.2); g.stroke(); } };
/** a full-frame wash (impact flash, dip): rgb + alpha */
export const wash = (g: CanvasRenderingContext2D, w: number, h: number, col: string, a: number) => { if (a <= 0.003) return; g.fillStyle = `rgba(${col},${Math.min(1, a)})`; g.fillRect(0, 0, w, h); };
/** a vignette that closes in (horror red, k 0..1) */
export const vignette = (g: CanvasRenderingContext2D, w: number, h: number, col: string, k: number) => { if (k <= 0.01) return; const gr = g.createRadialGradient(w / 2, h * 0.48, h * (0.42 - 0.18 * k), w / 2, h * 0.48, h * 0.75);
  gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(1, `rgba(${col},${0.85 * k})`); g.fillStyle = gr; g.fillRect(0, 0, w, h); };

// ---------------- limbs for close-ups ----------------
const UNIT_CYL = new THREE.CylinderGeometry(1, 1, 1, 18);
/** a dark mitten hand (the cast's hands) with a thumb bump */
const mitten = () => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: "#1c1716", roughness: 0.55 }); const p = new THREE.Mesh(new THREE.SphereGeometry(0.048, 22, 16), m); p.scale.set(1, 0.86, 1.15); g.add(p);
  const th = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10), m); th.position.set(0.04, 0.012, -0.02); g.add(th); shad(g); g.visible = false; return g; };
export type Arm = { hand: THREE.Group; sleeve: THREE.Mesh; cuff: THREE.Mesh };
const arm = (R: THREE.Object3D): Arm => { const hand = mitten(), sleeve = shad(new THREE.Mesh(UNIT_CYL, std("#7a7a4a", { roughness: 0.95 }))), cuff = shad(new THREE.Mesh(UNIT_CYL, std("#7a7a4a", { roughness: 0.95 }))); sleeve.visible = cuff.visible = false; R.add(hand, sleeve, cuff); return { hand, sleeve, cuff }; };
/** place a cylinder between a and b, radius r */
export const span = (m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number) => { const d = b.clone().sub(a), L = d.length(); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.scale.set(r, L, r); m.visible = true; };
/** an arm reaching from `from` (out of frame) to `hand`; the hand turns to face `facing` (a point), shirt colour col */
export const reachArm = (A: Arm, from: THREE.Vector3, hand: THREE.Vector3, col: string, facing?: THREE.Vector3, plaid = false) => {
  (A.sleeve.material as THREE.MeshStandardMaterial).color.set(col); (A.cuff.material as THREE.MeshStandardMaterial).color.set(plaid ? "#1a1416" : col);
  const wrist = hand.clone().add(from.clone().sub(hand).normalize().multiplyScalar(0.07)); span(A.sleeve, from, wrist.clone().add(from.clone().sub(hand).normalize().multiplyScalar(0.05)), 0.052);
  span(A.cuff, wrist.clone().add(from.clone().sub(hand).normalize().multiplyScalar(0.04)), wrist.clone().add(from.clone().sub(hand).normalize().multiplyScalar(0.075)), 0.058);
  A.hand.position.copy(hand); if (facing) A.hand.lookAt(facing); else A.hand.lookAt(from); A.hand.visible = true; };
/** a leg in jeans with a shoe; the sole lies along heel -> toe */
export type Leg = { shin: THREE.Mesh; thigh: THREE.Mesh; shoe: THREE.Group };
/** a leg in jeans with a sneaker (bright upper, so it reads in a dark footwell); stripe = the accent colour */
const leg = (R: THREE.Object3D, jeans: string, shoeCol: string, stripe = "#c8322a"): Leg => { const jm = std(jeans, { roughness: 0.95 }); const shin = shad(new THREE.Mesh(UNIT_CYL, jm)), thigh = shad(new THREE.Mesh(UNIT_CYL, jm)), shoe = new THREE.Group();
  const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.18, 8, 18).rotateX(Math.PI / 2), std(shoeCol, { roughness: 0.55 })); up.scale.set(1.05, 0.85, 1); up.position.y = 0.055; shoe.add(up);
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 0.31), std("#d8d0c0", { roughness: 0.8 })); sole.position.y = 0.014; shoe.add(sole);
  for (const sx of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.035, 0.14), std(stripe, { roughness: 0.5 })); st.position.set(sx * 0.06, 0.055, 0.02); st.rotation.x = 0.15; shoe.add(st); }
  for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.008, 0.012), std(stripe)); l.position.set(0, 0.104, -0.02 - i * 0.03); l.rotation.x = -0.25; shoe.add(l); }
  shad(shoe); shin.visible = thigh.visible = shoe.visible = false; R.add(shin, thigh, shoe); return { shin, thigh, shoe }; };
/** heel and toe points (the sole), the knee: the shin runs from above the heel to the knee */
export const placeLeg = (L: Leg, heel: THREE.Vector3, toe: THREE.Vector3, knee: THREE.Vector3, hip?: THREE.Vector3) => { const mid = heel.clone().lerp(toe, 0.5); L.shoe.position.copy(mid); L.shoe.lookAt(heel.clone().multiplyScalar(2).sub(toe));
  const ank = heel.clone().lerp(toe, 0.22).add(V(0, 0.09, 0)); span(L.shin, ank, knee, 0.068); L.shoe.visible = true; if (hip) span(L.thigh, knee, hip, 0.085); else L.thigh.visible = false; };

// ---------------- the effect bundle every set carries ----------------
export type FX = { smoke: SpritePool; dark: SpritePool; dust: SpritePool; grit: SpritePool; spark: SpritePool; flash: SpritePool; ring: SpritePool; horn: SpritePool; star: SpritePool; streak: SpritePool;
  arms: Arm[]; legs: Leg[]; ov: Overlay; cup: THREE.Object3D; cup2: THREE.Object3D; phone: THREE.Object3D; board: THREE.Group; boardTex: LiveTex };
export const addFx = (R: THREE.Object3D): FX => {
  const boardTex = new LiveTex(512, 720), board = new THREE.Group(); { const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.012), std("#8a5a2a", { roughness: 0.7 })); board.add(b);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.28), new THREE.MeshStandardMaterial({ map: boardTex.tex, roughness: 0.8 })); p.position.z = 0.007; board.add(p); const c = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.02), std("#c8c8cc", { metalness: 0.8, roughness: 0.3 })); c.position.set(0, 0.15, 0.01); board.add(c); shad(board); }
  const phone = new THREE.Group(); { const pm = mdl("phone"); pm.rotation.x = Math.PI / 2; const pi = new THREE.Group(); pi.add(pm); pi.rotation.z = Math.PI / 2; phone.add(pi); shad(phone); }
  const F: FX = { smoke: new SpritePool(R, SMOKE_T, 260, false, "#cfcac4"), dark: new SpritePool(R, SMOKE_T, 200, false, "#4a4440"), dust: new SpritePool(R, TEX.dust, 260, false, "#c8b090"),
    grit: new SpritePool(R, GRIT_T, 260, false, "#6a625a"), spark: new SpritePool(R, TEX.star, 160, true, "#ffb050"), flash: new SpritePool(R, TEX.flash, 16, true, "#ffffff"), ring: new SpritePool(R, RING_T, 40, false, "#ffffff"),
    horn: new SpritePool(R, HORN_T, 16, false, "#fff4c8"), star: new SpritePool(R, TEX.star, 30, true, "#ffffff"), streak: new SpritePool(R, STREAK_T, 60, true, "#ffffff"),
    arms: [arm(R), arm(R)], legs: [leg(R, "#3a5a8c", "#f2eee6", "#c8322a"), leg(R, "#3a4a6a", "#f2eee6", "#2a62b8")], ov: new Overlay(R), cup: mdl("cup"), cup2: mdl("cup"), phone, board, boardTex };
  for (const o of [F.cup, F.cup2, phone, board]) { R.add(o); o.visible = false; }
  return F; };
const POOLS = (F: FX) => [F.smoke, F.dark, F.dust, F.grit, F.spark, F.flash, F.ring, F.horn, F.star, F.streak];
export const fxBegin = (F: FX) => { POOLS(F).forEach((p) => p.begin()); for (const A of F.arms) A.hand.visible = A.sleeve.visible = A.cuff.visible = false; for (const L of F.legs) L.shin.visible = L.thigh.visible = L.shoe.visible = false; F.ov.m.visible = false; for (const o of [F.cup, F.cup2, F.phone, F.board]) o.visible = false; };
export const fxEnd = (F: FX) => POOLS(F).forEach((p) => p.end());

// ---------------- effect recipes ----------------
/** sound rings rolling out of a point toward the camera's side: n rings a second, each lives `life` s */
export const roar = (F: FX, p: THREE.Vector3, t: number, k: number, size = 1.2, rate = 5, life = 0.7, col?: THREE.Color) => { if (k <= 0.01) return;
  for (let i = 0; i < Math.ceil(rate * life) + 1; i++) { const born = Math.floor(t * rate) / rate - i / rate, a = t - born; if (a < 0 || a > life) continue; const u = a / life;
    F.ring.add(p.clone().add(V(0, 0.15 * u, 0)), size * (0.35 + 1.4 * u), k * (1 - u) * (1 - u) * 0.95, hash(born * 13) * 6); } void col; };
/** smoke puffs streaming from p (world), drifting with wind w (m/s) and rising; dens puffs per second */
export const stream = (P: SpritePool, p: (te: number) => THREE.Vector3, t: number, k: number, o: { rate?: number; life?: number; size?: number; rise?: number; wind?: THREE.Vector3; grow?: number; t0?: number; seed?: number } = {}) => { if (k <= 0.01) return;
  const rate = o.rate ?? 14, life = o.life ?? 1.6, size = o.size ?? 0.6, rise = o.rise ?? 0.8, wind = o.wind ?? V(0, 0, 0), grow = o.grow ?? 2.2, t0 = o.t0 ?? -99, sd = o.seed ?? 1;
  for (let i = 0; i < Math.ceil(rate * life) + 1; i++) { const born = Math.floor(t * rate) / rate - i / rate; if (born < t0) continue; const a = t - born; if (a < 0 || a > life) continue; const u = a / life, r = hash(born * 31.7 + sd);
    P.add(p(born).add(wind.clone().multiplyScalar(a)).add(V((r - 0.5) * 0.4 * a, rise * a, (hash(born * 17.3 + sd) - 0.5) * 0.4 * a)), size * (1 + grow * u) * (0.8 + 0.4 * r), k * Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.8, r * 6); } };

// ---------------- the cow cart (gerobak sapi) ----------------
const bambooT = canvasTex(256, 256, (g) => { g.fillStyle = "#8a6a3a"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 8) for (let x = 0; x < 256; x += 16) { g.fillStyle = ((x / 16 + y / 8) % 2) ? "rgba(60,40,20,0.35)" : "rgba(255,230,180,0.2)"; g.fillRect(x, y, 16, 8); } });
export type Cart = { g: THREE.Group; cow: THREE.Object3D; mixer: THREE.AnimationMixer; wheels: THREE.Object3D[] };
/** a cart (front = -z) pulled by a cow; play(t, gallop) poses the cow's legs */
export const cart = (): Cart => { const g = new THREE.Group(), wood = std("#7a5230", { roughness: 0.9 });
  const bed = shad(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 2.2), wood)); bed.position.set(0, 0.85, 0.6); g.add(bed);
  for (const s of [-1, 1]) { const side = shad(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 2.2), wood)); side.position.set(s * 0.64, 1.0, 0.6); g.add(side); }
  const roof = shad(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 2.0, 24, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ map: bambooT, roughness: 0.95, side: THREE.DoubleSide }))); roof.rotation.x = Math.PI / 2; roof.position.set(0, 1.05, 0.7); g.add(roof);
  const wheels: THREE.Object3D[] = []; for (const s of [-1, 1]) { const w = new THREE.Group(); const rim = shad(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 28), wood)); rim.rotation.y = Math.PI / 2; w.add(rim);
    for (let k = 0; k < 10; k++) { const sp = shad(new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.2, 0.05), wood)); sp.rotation.x = (k / 10) * Math.PI; w.add(sp); } w.position.set(s * 0.74, 0.64, 0.7); g.add(w); wheels.push(w); }
  for (const s of [-1, 1]) { const sh = shad(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 2.2), wood)); sh.position.set(s * 0.35, 0.95, -1.4); sh.rotation.x = -0.12; g.add(sh); }
  const cow = mdl("cow", 1.0); cow.rotation.y = -Math.PI / 2; cow.position.set(0, 0, -2.4); g.add(cow); const mixer = new THREE.AnimationMixer(cow); shad(cow);
  return { g, cow, mixer, wheels }; };
export const playCow = (C: Cart, t: number, clip = "Gallop") => { const c = (CLIPS.cow ?? []).find((x) => x.name === clip) ?? CLIPS.cow?.[0]; if (!c) return; C.mixer.stopAllAction(); const a = C.mixer.clipAction(c); a.play(); C.mixer.setTime(t % c.duration); };

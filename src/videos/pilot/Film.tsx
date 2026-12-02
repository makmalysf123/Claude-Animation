// "Pilot Tukang Banting" (~83 s), RicksClips-style script: docs/scripts/pilot-banting-naskah-v1.md.
// Rules:
// - No on-screen captions; narration and subtitles are added in CapCut. Text only where it lives in the world
//   (phone screens, the letter, the departures board).
// - Everything is 3D except the people, who are 2D cards. Objects use downloaded models.
// - Props are really held. The camera is calm and holds at stops.
// - Hartono never smiles knowingly; his face stays flat.
import React from "react";
import * as THREE from "three";
import { continueRender, delayRender } from "remotion";
import { actAt, FPS, kick, hash, MoodName } from "../../lib/acting";
import { Pose, CharSpec, Limb } from "../../lib/toon2";
import { SU, ToonCard } from "../../lib/toonCard";
import { Reel, SceneDef, SetLike, Ctx, Key, V3, handWorld } from "../../lib/scene";
import { TEX, SpritePool, burst, drawShockLines, drawFlyingSweat } from "../kopi/fx";
import { canvasTex, LiveTex } from "../ketindihan2/sets";
import { pbr } from "./models";
import { loadModels, hasModels, mdl } from "./models";
import { Bandara, BandaraOpts, RWY, Jet } from "./bandara";
import { tyreGroup } from "./jet3d";
import { Cutaway, Sheets, Beads, CUT, WATER, Track } from "./cutaway";
import { rowZ, SEAT_X, SEAT_Y, PILOT_X, PILOT_SEAT_Y, BOSS_AT, VISITOR_AT, STAFF_Z, spherePt } from "./ruang";
import { HARTO, BAYU, NADIA, STAFF, BOS, blouseEx, P_KOPI, P_IBU, P_BAPAK, P_CEWEK, P_KAKEK, P_MAS, P_TANTE, EXTRA, capEx, uniformEx, scarfEx, flushEx, confusedEx, stainEx, babyEx, blanketEx, wetEx, both, Ex, headAt } from "./cast";
import { V, at, lerp, say, actor, cardPt, camDir, put, reach, path, goTo, move, dip, P3 } from "../ladakh/rig";

// ---------------- looks ----------------
type Look = Pick<SceneDef, "fog" | "dens" | "bg" | "cInf" | "env" | "exposure" | "bloom" | "sat" | "contrast" | "grade" | "near" | "far">;
type G = [V3, V3, number];
const EXT = { near: 0.3, far: 3500 }, INT = { near: 0.04, far: 3000 };
const SUN: Look = { ...EXT, fog: "#c4d6ea", dens: 0.0006, bg: "#9cc4ec", cInf: 6, env: 0.45, exposure: 0.02, bloom: 0.5, sat: 0.16, contrast: 0.2, grade: [[0.42, 0.47, 0.6], [0.64, 0.56, 0.44], 0.28] as G };
const CLOUD: Look = { ...EXT, fog: "#a8b2bc", dens: 0.0013, bg: "#9aa4ae", cInf: 6, env: 0.4, exposure: 0.0, bloom: 0.6, sat: 0.08, contrast: 0.18, grade: [[0.42, 0.47, 0.58], [0.6, 0.56, 0.5], 0.26] as G };
const STORM: Look = { ...EXT, fog: "#7e8892", dens: 0.0028, bg: "#6a7480", cInf: 5, env: 0.3, exposure: 0.0, bloom: 0.85, sat: 0.05, contrast: 0.2, grade: [[0.4, 0.46, 0.58], [0.6, 0.56, 0.52], 0.3] as G };
const RAIN: Look = { ...EXT, fog: "#6e7884", dens: 0.0042, bg: "#56606c", cInf: 5, env: 0.28, exposure: 0.0, bloom: 0.95, sat: 0.05, contrast: 0.2, grade: [[0.38, 0.45, 0.6], [0.6, 0.56, 0.52], 0.3] as G };
const DAMP: Look = { ...EXT, fog: "#bccad6", dens: 0.0008, bg: "#a8c2dc", cInf: 6, env: 0.45, exposure: 0.02, bloom: 0.55, sat: 0.13, contrast: 0.2, grade: [[0.42, 0.47, 0.6], [0.62, 0.56, 0.47], 0.27] as G }; // just after rain
const inside = (L: Look, o: Partial<Look> = {}): Look => ({ ...L, ...INT, cInf: 1.6, dens: L.dens * 0.6, ...o });

// ---------------- props + hands + effects ----------------
type FX = { hands: THREE.Mesh[]; smoke: SpritePool; spray: SpritePool; mud: SpritePool; coffee: SpritePool; flash: SpritePool; spark: SpritePool; splash: SpritePool;
  phone: THREE.Group; scr: LiveTex; letter: THREE.Mesh; chaos: Chaos; cup: THREE.Object3D; bags: THREE.Object3D[]; tablet: THREE.Group; tab: LiveTex; tire: THREE.Group; tireSpin: THREE.Group };
const letterTex = canvasTex(512, 720, (g) => { g.fillStyle = "#f6f3ea"; g.fillRect(0, 0, 512, 720); g.fillStyle = "#1c3a7a"; g.fillRect(0, 0, 512, 70); g.fillStyle = "#fff"; g.font = "bold 30px Arial"; g.fillText("DIVISI OPERASI PENERBANGAN", 30, 46);
  g.fillStyle = "#b81e28"; g.font = "bold 46px Arial"; g.fillText("SURAT TEGURAN", 70, 150); g.fillStyle = "#1a1a22"; g.font = "24px Arial"; g.fillText("Kepada: Kapt. Hartono", 40, 210);
  g.fillStyle = "rgba(30,30,40,0.55)"; for (let y = 260; y < 560; y += 34) g.fillRect(40, y, 300 + ((y * 7) % 130), 9);
  g.strokeStyle = "#b81e28"; g.lineWidth = 6; g.beginPath(); g.arc(380, 610, 62, 0, 7); g.stroke(); g.fillStyle = "#b81e28"; g.font = "bold 22px Arial"; g.fillText("TEGURAN", 330, 618);
  g.strokeStyle = "#1a1a22"; g.lineWidth = 3; g.beginPath(); g.moveTo(60, 640); g.bezierCurveTo(90, 600, 120, 680, 160, 620); g.bezierCurveTo(180, 600, 200, 650, 230, 630); g.stroke(); });
const addFx = (R: THREE.Object3D): FX => {
  const hand = () => { const h = new THREE.Mesh(new THREE.SphereGeometry(17 * SU, 20, 14), new THREE.MeshBasicMaterial({ color: "#191514" })); h.visible = false; h.renderOrder = 10; R.add(h); return h; };
  const scr = new LiveTex(360, 760), tab = new LiveTex(640, 480);
  const phone = new THREE.Group(); const pm = mdl("phone"); pm.rotation.x = Math.PI / 2; const pi = new THREE.Group(); pi.add(pm); pi.rotation.z = Math.PI / 2; phone.add(pi);
  const ps = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.118), new THREE.MeshBasicMaterial({ map: scr.tex, toneMapped: false })); ps.position.set(0, 0.004, 0.0084); phone.add(ps);
  const tablet = new THREE.Group(); tablet.add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.19, 0.012), new THREE.MeshStandardMaterial({ color: "#1a1c22", roughness: 0.3 }))); const ts = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.17), new THREE.MeshBasicMaterial({ map: tab.tex, toneMapped: false })); ts.position.z = 0.0065; tablet.add(ts);
  const tire = new THREE.Group(), tireSpin = new THREE.Group(); const tm = tyreGroup(true, true); tm.rotation.y = Math.PI / 2; tireSpin.add(tm); tire.add(tireSpin);
  const letter = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.297), new THREE.MeshStandardMaterial({ map: letterTex, roughness: 0.85, side: THREE.DoubleSide }));
  const F: FX = { hands: [0, 1, 2, 3, 4, 5].map(hand), spark: new SpritePool(R, TEX.star, 120, true, "#ffb050"), splash: new SpritePool(R, TEX.puff, 140, false, "#dfe8f2"), smoke: new SpritePool(R, TEX.puff, 260, false, "#d2d0cb"), spray: new SpritePool(R, TEX.puff, 320, false, "#eef3f8"), mud: new SpritePool(R, TEX.dust, 120, false, "#5a5038"), coffee: new SpritePool(R, TEX.drop, 40, false, "#ffffff"), flash: new SpritePool(R, TEX.flash, 12, true, "#ffffff"),
    phone, scr, letter, chaos: buildChaos(R), cup: mdl("coffee"), bags: [0, 1, 2, 3].map((i) => mdl(i % 2 ? "carryon" : "suitcase")), tablet, tab, tire, tireSpin };
  for (const o of [phone, letter, F.cup, ...F.bags, tablet, tire]) { R.add(o); o.traverse((x) => { (x as THREE.Mesh).castShadow = true; }); }
  return F;
};
const fxBegin = (F: FX) => { for (const p of [F.smoke, F.spray, F.mud, F.coffee, F.flash, F.spark, F.splash]) p.begin(); F.hands.forEach((h) => (h.visible = false)); for (const g of [F.phone, F.letter, F.cup, ...F.bags, F.tablet, F.tire, F.chaos.pop, F.chaos.kernels, F.chaos.bottle, F.chaos.pillow, F.chaos.cap]) g.visible = false; };
const fxEnd = (F: FX) => { for (const p of [F.smoke, F.spray, F.mud, F.coffee, F.flash, F.spark, F.splash]) p.end(); };
const hold = (F: FX, i: number, p: THREE.Vector3, cam: THREE.Camera, sc = 1) => { const h = F.hands[i]; h.position.copy(p).addScaledVector(cam.position.clone().sub(p).normalize(), 0.03 * sc); h.scale.setScalar(sc); h.visible = true; };
type K = Bandara & { fx: FX };
const mk = (o: BandaraOpts, extra?: (k: K) => void) => () => { const k = new Bandara(o) as K; k.fx = addFx(k.root); extra?.(k); return k as unknown as SetLike; };
const K_ = (cx: Ctx) => cx.set as unknown as K;
const lit = (c: ToonCard, wx: "sun" | "in" | "rain" = "sun") => { if (wx === "sun") { c.shade = 0.42; c.liftCol = "255,236,206"; c.shadeCol = "60,80,150"; } else if (wx === "in") { c.shade = 0.38; c.liftCol = "255,240,220"; c.shadeCol = "70,80,130"; } else { c.shade = 0.6; c.liftCol = "200,214,240"; c.shadeCol = "30,40,80"; } };
/** shake the camera view: amp radians, decaying after t0 */
const jolt = (cam: THREE.Camera, t: number, t0: number, amp: number, f = 9) => { const a = t - t0; if (a < 0 || a > 1.4) return; const k = amp * Math.exp(-a * 4.2); cam.rotateX(k * Math.sin(a * f * 6.3)); cam.rotateZ(k * 0.6 * Math.sin(a * f * 4.7 + 1)); cam.updateMatrixWorld(); };
/** a held shot that still pushes in (RicksClips): the drift is stronger, the lens narrows 16%, eased so it settles */
const push1 = (tA: number, tB: number, p: P3, d: [number, number, number]) => move(tA, tB, [p, { ...p, pos: [p.pos[0] + d[0] * 1.4, p.pos[1] + d[1] * 1.4, p.pos[2] + d[2] * 1.4], fov: (p.fov ?? 40) * 0.84 }], (x) => 1 - (1 - x) * (1 - x));
/** keys sampled every frame from a function (for cameras that follow a moving plane) */
const track = (tA: number, tB: number, f: (t: number) => P3): Key[] => { const out: Key[] = []; for (let i = 0, n = Math.round((tB - tA) * FPS); i <= n; i++) { const t = tA + i / FPS - (i === n ? 0.002 : 0); const p = f(t); out.push({ t, pos: p.pos, look: p.look, fov: p.fov ?? 40 }); } return out; };
const shockEx = (S: CharSpec, k: number): Ex => (g, P) => { if (k <= 0.01) return; const [x, y] = headAt(S, P); drawShockLines(g, x, y - S.R * 0.1, S.R, k); };
const sweatEx = (S: CharSpec, t: number, k = 1): Ex => (g, P) => { const [x, y] = headAt(S, P); drawFlyingSweat(g, x, y, S.R, t, k); };

// ---------------- the hook's flying things (built here: popcorn, a water bottle, a neck pillow, a cap) ----------------
const stripeT = canvasTex(256, 128, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f4f0e6" : "#d8262a"; g.fillRect(i * 32, 0, 32, 128); } g.fillStyle = "#f4d040"; g.font = "bold 30px Arial"; g.fillText("POP", 98, 76); });
const labelT = canvasTex(256, 64, (g) => { g.fillStyle = "#2a7ad8"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#ffffff"; g.font = "bold 30px Arial"; g.fillText("AQUA·MURNI", 30, 44); g.fillStyle = "#8ad0ff"; g.fillRect(0, 54, 256, 4); });
type Chaos = { pop: THREE.Group; kernels: THREE.InstancedMesh; bottle: THREE.Group; pillow: THREE.Mesh; cap: THREE.Group };
const buildChaos = (R: THREE.Object3D): Chaos => {
  const pop = new THREE.Group(); const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.042, 0.13, 4, 1, true).rotateY(Math.PI / 4), new THREE.MeshStandardMaterial({ map: stripeT, roughness: 0.7, side: THREE.DoubleSide })); cup.position.y = 0.065; pop.add(cup);
  const kGeo = new THREE.IcosahedronGeometry(0.011, 1); { const pa = kGeo.attributes.position; for (let i = 0; i < pa.count; i++) { const v = V(pa.getX(i), pa.getY(i), pa.getZ(i)); const k = 1 + 0.35 * Math.sin(v.x * 400 + v.y * 300) * Math.cos(v.z * 350); pa.setXYZ(i, v.x * k, v.y * k, v.z * k); } kGeo.computeVertexNormals(); }
  const kM = new THREE.MeshStandardMaterial({ color: "#fff3d6", roughness: 0.85 }); for (let i = 0; i < 14; i++) { const k = new THREE.Mesh(kGeo, kM); k.position.set((hash(i) - 0.5) * 0.07, 0.125 + hash(i * 3) * 0.02, (hash(i * 5) - 0.5) * 0.07); pop.add(k); } // heaped on top
  const kernels = new THREE.InstancedMesh(kGeo, kM, 60); kernels.castShadow = true; kernels.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(180).fill(1), 3); for (let i = 0; i < 60; i++) kernels.setColorAt(i, new THREE.Color().setRGB(1, 0.93 + 0.07 * hash(i), 0.78 + 0.2 * hash(i * 2)));
  const bottle = new THREE.Group(); const prof: THREE.Vector2[] = [[0, 0], [0.031, 0.002], [0.033, 0.01], [0.033, 0.14], [0.03, 0.16], [0.014, 0.19], [0.012, 0.205]].map(([x, y]) => new THREE.Vector2(x, y));
  const plastic = new THREE.MeshPhysicalMaterial({ color: "#d8ecff", roughness: 0.06, transparent: true, opacity: 0.38, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }); const bo = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), plastic); bo.renderOrder = 3; bottle.add(bo);
  const water = new THREE.Mesh(new THREE.LatheGeometry(prof.filter((p) => p.y < 0.13).map((p) => new THREE.Vector2(p.x * 0.94, p.y)), 20), new THREE.MeshPhysicalMaterial({ color: "#7ab8f0", roughness: 0.1, transparent: true, opacity: 0.45, depthWrite: false })); bottle.add(water);
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.0335, 0.0335, 0.05, 24, 1, true), new THREE.MeshStandardMaterial({ map: labelT, roughness: 0.5 })); lab.position.y = 0.08; bottle.add(lab);
  const capB = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.018, 16), new THREE.MeshStandardMaterial({ color: "#1a5ac8", roughness: 0.4 })); capB.position.y = 0.212; bottle.add(capB);
  const Fb = pbr("fabric_pattern_07", 2, 1); const pillow = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.048, 14, 28, Math.PI * 1.55), new THREE.MeshStandardMaterial({ color: "#5aa0a8", roughness: 1, normalMap: Fb.normalMap, normalScale: new THREE.Vector2(1.2, 1.2) })); pillow.geometry.rotateZ(-Math.PI * 0.5 - Math.PI * 0.225); pillow.castShadow = true;
  const cap = new THREE.Group(); const cm = new THREE.MeshStandardMaterial({ color: "#2a2a30", roughness: 0.9, normalMap: Fb.normalMap }); const crown = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), cm); crown.scale.set(1, 0.72, 1.05); cap.add(crown);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.008, 24, 1, false, -Math.PI / 2, Math.PI), cm); brim.scale.set(1, 1, 0.9); brim.position.set(0, 0.004, 0.07); cap.add(brim); const btn = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), cm); btn.position.y = 0.072; cap.add(btn);
  for (const o of [pop, kernels, bottle, pillow, cap]) { R.add(o); o.traverse((x) => { (x as THREE.Mesh).castShadow = true; }); }
  return { pop, kernels, bottle, pillow, cap };
};
/** a thrown thing: from p0 with velocity v (m/s), gravity, until it lands at height `rest`; returns where it is and
 *  how far it has tumbled (0..1 of its flight) */
const toss = (p0: THREE.Vector3, v: THREE.Vector3, a: number, rest: number) => { const tl = (v.y + Math.sqrt(v.y * v.y + 2 * 9.8 * Math.max(0, p0.y - rest))) / 9.8, b = Math.min(Math.max(0, a), tl);
  return { p: p0.clone().addScaledVector(v, b).add(V(0, -4.9 * b * b, 0)), u: b / tl, landed: a >= tl }; };

// ---------------- the landing maths ----------------
/** one landing: touchdown at time td (scene seconds) at x = xTd with speed v (m/s), then braking at dec (m/s2).
 *  firm 0..1: how hard the main gear hits (sink rate, body dip). Before touchdown the plane descends on a 3 deg path
 *  and flares; `sinkTd` is the vertical speed at touchdown. */
type Land = { td: number; xTd: number; v: number; dec: number; firm: number; z?: number; dec2?: { x: number; d: number } };
const landAt = (L: Land, t: number) => {
  const sinkTd = 0.25 + 2.6 * L.firm; // m/s at touchdown
  if (t < L.td) { const dt = L.td - t, x = L.xTd - L.v * dt; const h = dt < 4 ? sinkTd * dt + ((3.6 - sinkTd) * dt * dt) / 8 : sinkTd * 4 + (3.6 - sinkTd) * 2 + 3.6 * (dt - 4);
    const pitch = 0.075 - 0.03 * Math.min(1, dt / 6); return { x, y: h, pitch, roll: 0.004 * Math.sin(t * 0.9), v: L.v, dist: 0, nose: 0, onGround: false }; }
  const a = t - L.td; let vNow = Math.max(0, L.v - L.dec * a); let x = L.xTd + (L.v * a - 0.5 * L.dec * Math.min(a, L.v / L.dec) ** 2) - (a > L.v / L.dec ? L.v * (a - L.v / L.dec) - 0.5 * L.dec * (L.v / L.dec) ** 2 * 0 : 0);
  if (a > L.v / L.dec) x = L.xTd + (L.v * L.v) / (2 * L.dec);
  if (L.dec2 && x > L.dec2.x) { // on the grass: a second, stronger deceleration from where it left the runway
    const vIn = Math.sqrt(Math.max(0, L.v * L.v - 2 * L.dec * (L.dec2.x - L.xTd))), aIn = (L.v - vIn) / L.dec, b = a - aIn; vNow = Math.max(0, vIn - L.dec2.d * b);
    x = L.dec2.x + (b < vIn / L.dec2.d ? vIn * b - 0.5 * L.dec2.d * b * b : (vIn * vIn) / (2 * L.dec2.d)); }
  const dip = -L.firm * 0.32 * Math.exp(-a * 5) * Math.sin(Math.min(Math.PI, a * 9)), nose = Math.min(1, a / (2.2 - 1.2 * L.firm));
  return { x, y: dip, pitch: 0.075 * (1 - nose) - L.firm * 0.025 * Math.exp(-a * 4) * Math.sin(a * 10), roll: 0, v: vNow, dist: x - L.xTd, nose, onGround: true };
};
const poseJet = (j: Jet, L: Land, t: number) => { const s = landAt(L, t); j.pose(s.x, s.y, L.z ?? 0, 0, s.pitch, s.roll); j.spin(s.onGround ? s.dist : 0, s.nose > 0.99 ? s.dist : 0); return s; };
/** tyre smoke at touchdown (dry) or water sheets (wet), plus the rooster tails behind the wheels while rolling on water */
const touchFx = (F: FX, j: Jet, L: Land, t: number, wet: number, slam: number, wk = 1) => {
  const sprayA = (p: THREE.Vector3, sz: number, op = 1, r = 0) => F.spray.add(p, sz * (0.55 + 0.45 * wk), op * wk, r);
  const gp = (te: number) => { const s = landAt(L, te); j.pose(s.x, s.y, L.z ?? 0, 0, s.pitch, s.roll); return j.gearPts(); };
  const a = t - L.td; if (a < 0) return;
  // dry: tyre smoke streams out while the wheels spin up (the first 0.2-0.5 s of the roll); each puff stays where it
  // was born, rises a little and spreads, so a grey trail is left behind the wheels
  if (wet < 0.5) { const dur = 0.18 + 0.32 * Math.min(1, slam), life = 1.2 + 0.8 * slam;
    for (let k = 0; k * (1 / 60) <= dur; k++) { const te = L.td + k / 60, age = t - te; if (age < 0 || age > life) continue; const u = age / life, w = 1 - (k / 60) / dur * 0.6; const [p0, p1] = gp(te);
      for (const [gi, p] of [p0, p1].entries()) for (let m = 0; m < 2; m++) { const r = hash(k * 2.7 + gi * 9.1 + m * 4.3), r2 = hash(k * 1.3 + m * 7.7 + gi);
        F.smoke.add(p.clone().add(V(L.v * 0.32 * (1 - Math.exp(-age * 2.5)) / 2.5 * 2.5 - 0.8 * r2 * Math.sqrt(age), 0.35 + (1.3 + 1.1 * r) * Math.sqrt(age), (gi ? 1 : -1) * (0.3 + 1.4 * age * r))), (1.3 + 3.8 * Math.sqrt(u)) * (0.4 + 0.7 * slam) * w, Math.min(1, 1.2 * (1 - u) * (0.35 + 0.65 * Math.min(1, slam))), r * 6); } } }
  else { // wet: a sheet of water bursts out sideways at the touch (bigger when firm), then rooster tails while rolling on water
    for (let k = 0; k * (1 / 60) <= 0.25; k++) { const te = L.td + k / 60; if (te > t) break; const [p0, p1] = gp(te);
      for (const [gi, p] of [p0, p1].entries()) for (let m = 0; m < 3; m++) { const age = t - te, r = hash(k * 5.3 + gi * 7 + m * 1.7), life = 0.9 + 0.5 * slam; if (age > life) continue; const sp = (2 + 7 * slam) * (0.6 + 0.6 * r), u = age / life;
        sprayA(p.clone().add(V(-1.5 * age, sp * 0.55 * age - 4.9 * age * age + 0.2, (gi ? 1 : -1) * sp * age * (0.8 + 0.4 * r))), (0.3 + 1.8 * u) * (0.6 + 0.6 * slam), 0.95 * (1 - u), r * 6); } }
    for (let k = 0; k < 62; k++) { const te = k < 30 ? t - k / 120 : t - 0.25 - (k - 30) / 40; if (te < L.td) break; const age = t - te, s = landAt(L, te); if (s.v < 4) continue; const [p0, p1] = gp(te);
      for (const [gi, p] of [p0, p1].entries()) { const r = hash(k * 3.1 + gi), sp = s.v * 0.45; const q = p.clone().add(V(sp * age * (0.6 + 0.5 * r), 0.15 + 2.6 * age - 3.5 * age * age + 0.6 * age * r, (gi ? 1 : -1) * (0.4 + r) * age * 1.8)); sprayA(q, (0.55 + 2.4 * age) * Math.min(1, s.v / 30), 0.95 * (1 - age / 0.9), r * 6); } } }
  // the hit itself (firm landings): a white flash at each main gear, sparks thrown back, bits of rubber and grit, a dust ring
  if (slam > 0.6 && a < 1.2) { const [p0, p1] = gp(L.td); poseJet(j, L, t);
    for (const [gi, p] of [p0, p1].entries()) { const sd = gi ? 1 : -1;
      if (a < 0.1) F.flash.add(p.clone().add(V(0, 0.4, 0)), (2.5 + 2 * slam) * (1 - a / 0.1) + 1, 1 - a / 0.1);
      for (const [q, u, i] of burst(t, L.td, 0.5, 22, p.clone().add(V(0, 0.15, 0)), V(-1, 0.55, sd * 0.35), 0.6, 9 + 6 * slam, 9.8, 91 + gi * 13)) F.spark.add(q.add(V(L.v * 0.5 * Math.min(a, 0.2), 0, 0)), (0.35 - 0.25 * u) * (0.7 + 0.6 * hash(i)), 1 - u);
      for (const [q, u] of burst(t, L.td, 0.9, 10, p.clone().add(V(0, 0.1, 0)), V(-0.6, 0.8, sd * 0.6), 0.7, 5 + 3 * slam, 9.8, 61 + gi * 5)) F.mud.add(q, 0.18 + 0.1 * u, (1 - u) * (wet > 0.5 ? 0 : 0.9));
      if (wet < 0.5) for (let k = 0; k < 10; k++) { const ang = (k / 10) * Math.PI * 2, u = Math.min(1, a / 1.1), r = 0.6 + 5.5 * Math.sqrt(u); F.smoke.add(p.clone().add(V(Math.cos(ang) * r - 2 * a, 0.3 + 0.4 * u, Math.sin(ang) * r * 0.7)), 1.2 + 2.6 * u, 0.55 * (1 - u)); } } }
  // wet: reverse thrust lifts clouds of spray around both engines from 0.7 s after touchdown
  if (wet > 0.5 && a > 0.7) { for (let k = 0; k < 18; k++) { const te = t - k / 20; if (te < L.td + 0.7) break; const age = t - te; const s0 = landAt(L, te); if (s0.v < 8) continue; j.pose(s0.x, s0.y, L.z ?? 0, 0, s0.pitch, s0.roll);
      for (const sd of [-1, 1]) { const e = j.pt([3.4, 0.6, sd * 5.3]), r = hash(k * 4.1 + sd); sprayA(e.add(V(-3 * age + 2.5 * age * r, 0.4 + 2.2 * age, sd * (1.5 + 3 * age * r))), 1.4 + 5 * age, 0.5 * (1 - age / 0.9), r * 6); } }
    poseJet(j, L, t); }
  poseJet(j, L, t);
};
/** rain hitting the ground near the camera: short-lived splash puffs, positions a pure function of time */
const splashes = (F: FX, cam: THREE.Camera, t: number, n = 70, R = 22, r0 = 4) => { const q = Math.floor(t * 12);
  for (let i = 0; i < n; i++) { const s = q * 131 + i * 7.3, a = hash(s) * Math.PI * 2, r = r0 + Math.sqrt(hash(s + 1.1)) * R, ph = (t * 12) % 1; const x = cam.position.x + Math.cos(a) * r, z = cam.position.z + Math.sin(a) * r;
    F.splash.add(V(x, 0.05 + ph * 0.06, z), 0.1 + 0.18 * ph + 0.1 * hash(s + 2), 0.75 * (1 - ph)); } };

// ---------------- seats + passengers ----------------
const SIT: [Limb, Limb] = [{ a: [-16, 22], b: [-10, -150] }, { a: [16, 22], b: [10, -150] }];
const seated = (P: Pose): Pose => ({ ...P, legs: SIT });
const sitY = (S: CharSpec, seat = SEAT_Y + 0.05) => seat - S.legLen * SU;
/** where a passenger card stands: in front of the armrests' ends and of the backrest (ruang.ts seatsBuild) */
const seatAt = (row: number, col: number): [number, number] => [SEAT_X[col], rowZ(row) + 0.03];
/** clapping arms (hands meet in front of the chest), phase from time */
const clap = (P: Pose, t: number, seed: number): Pose => { const o = Math.abs(Math.sin(t * 7.5 + seed)); return { ...P, arms: [{ a: [-40, 90], b: [70 - 46 * o, 50] }, { a: [40, 90], b: [-70 + 46 * o, 50] }] }; };
/** both hands clamped on the armrest ends (0.23 m either side, 0.685 m high), shoulders up, a small tremble */
const grip = (S: CharSpec, P: Pose, t: number, seed: number): Pose => {
  const H = S.bodyH * P.body.sy, tw = ((S.bodyW * P.body.sx) / Math.sqrt(P.body.sy)) * 0.84, hx = 0.23 / SU, hy = 0.82 * H - (0.685 - SEAT_Y - 0.05) / SU;
  const arms = [0, 1].map((k) => { const s = k ? 1 : -1, tr = 2.2 * Math.sin(t * 34 + seed * 3 + k * 2); const bx = s * (hx - tw * 0.47) + tr, by = hy + tr * 0.6; return { a: [s * Math.max(26, Math.abs(bx) + 22), by * 0.5], b: [bx, by] } as Limb; }) as [Limb, Limb];
  return { ...P, arms, body: { ...P.body, sy: P.body.sy * 0.97 }, head: { ...P.head, dy: P.head.dy + 6 } };
};
/** keep heads at their normal size whatever the mood (the "angry" mood swells the head; in the cabin it read as huge) */
const tame = (P: Pose): Pose => ({ ...P, head: { ...P.head, sx: Math.min(P.head.sx, 1.03), sy: Math.min(P.head.sy, 1.05), dy: Math.max(P.head.dy, -6) } });
type Pax = { S: CharSpec; row: number; col: number; seed: number };
/** A: the hook and the claps; the named passengers in rows 1-2 (row 0 stays empty in front of the camera) */
const LAY_A: Pax[] = [
  { S: P_KOPI, row: 1, col: 2, seed: 3 }, { S: P_CEWEK, row: 1, col: 3, seed: 4 }, { S: P_KAKEK, row: 1, col: 5, seed: 1 }, { S: P_BAPAK, row: 2, col: 2, seed: 5 },
  { S: { ...P_MAS, hat: "none" }, row: 2, col: 1, seed: 7 }, { S: P_TANTE, row: 2, col: 4, seed: 2 }, { S: P_IBU, row: 3, col: 1, seed: 6 },
];
/** B: the bulkhead row (row 0, nothing in front of it) holds the named passengers, so the mother and her baby, the
 *  angry man and the gripping hands are all in full view */
const LAY_B: Pax[] = [
  { S: EXTRA[5], row: 0, col: 0, seed: 31 }, { S: P_BAPAK, row: 0, col: 1, seed: 5 }, { S: P_IBU, row: 0, col: 2, seed: 6 }, { S: P_KOPI, row: 0, col: 3, seed: 3 }, { S: P_CEWEK, row: 0, col: 4, seed: 4 }, { S: P_KAKEK, row: 0, col: 5, seed: 1 },
  { S: P_MAS, row: 1, col: 2, seed: 7 }, { S: P_TANTE, row: 1, col: 3, seed: 2 },
];
const fill = (main: Pax[]): Pax[] => { const out: Pax[] = []; let k = 0; for (let r = 1; r < 9; r++) for (let c = 0; c < 6; c++) { if (main.some((p) => p.row === r && p.col === c)) continue; if (hash(r * 7 + c * 3 + 1) < 0.42) continue; out.push({ S: EXTRA[k % EXTRA.length], row: r, col: c, seed: 20 + k }); k++; } return out; };
const CAB_A = [...LAY_A, ...fill(LAY_A)], CAB_B = [...LAY_B, ...fill(LAY_B)];
type CabMode = { pose?: (p: Pax, P: Pose) => Pose; on?: (p: Pax, c: ToonCard, P: Pose, x: number, z: number, y: number) => void; lay?: Pax[]; jolt?: number; clap?: [number, number]; calm?: boolean; baby?: number; fist?: number; hug?: number; worried?: number; grip?: number; relief?: number; noQ?: boolean; noStaff?: boolean };
/** what a passenger feels after the jolt: the big man and ~30 % go red with anger, ~30 % are lost (question marks),
 *  the rest stay shocked, then worried */
const react = (p: Pax) => (p.S === P_BAPAK ? "angry" : p.S === P_IBU ? "worried" : hash(p.seed * 3.7) < 0.32 ? "angry" : hash(p.seed * 3.7) < 0.62 ? "confused" : "shock");
/** everybody in the cabin, seated; mode says what they do (a jolt at time `jolt`, clapping between clap[0..1] ...).
 *  `skip` leaves a passenger out (a scene draws them itself). Returns the next free card index. */
const cabin = (cx: Ctx, F: FX, t: number, M: CabMode, only?: (p: Pax) => boolean) => {
  let ci = 0; const all = M.lay ?? CAB_A;
  for (const p of all) { if (only && !only(p)) continue; const c = cx.card(ci++); lit(c, "in"); const [x, z] = seatAt(p.row, p.col);
    if (Math.hypot(x - cx.cam.position.x, z - cx.cam.position.z) < 0.6 || z < cx.cam.position.z + 0.3) { c.setVisible(false); continue; }
    const look: [number, number] = [-x * 0.25, 0.1], hit = M.jolt !== undefined && t > M.jolt, since = hit ? t - M.jolt! : 0, feel = react(p);
    let mood: MoodName = M.grip !== undefined && t > M.grip ? "nervous" : "neutral";
    if (hit) mood = since < 0.7 ? "shock" : feel === "angry" ? "angry" : feel === "confused" ? "suspicious" : "worried";
    if (M.clap && t > M.clap[0]) mood = hash(p.seed) > 0.5 ? "laugh" : "excited";
    if (M.worried !== undefined && t > M.worried) mood = "worried";
    if (M.relief !== undefined) mood = hash(p.seed * 1.3) > 0.5 ? "worried" : "neutral";
    let P = seated(actAt(actor(p.seed, [{ t: -5, mood: "neutral", arms: ["clasp", "clasp"], look }, { t: hit ? M.jolt! : M.clap?.[0] ?? 99, mood: hit ? "shock" : mood, arms: ["clasp", "clasp"], look, event: hit ? "shock" : undefined }, ...(hit ? [{ t: M.jolt! + 0.7, mood, look: [look[0] * 0.5, feel === "angry" ? -0.05 : 0.15] as [number, number] }] : [])]), t));
    if (!hit && mood === "nervous") P = actAt(actor(p.seed, [{ t: -5, mood: "nervous", arms: ["clasp", "clasp"], look: [look[0] * 0.3, 0.05] }]), t), P = seated(P);
    if (M.clap && t > M.clap[0] && t < M.clap[1]) P = clap(P, t, p.seed * 1.7);
    if (M.grip !== undefined && t > M.grip && !(p.S === P_IBU && (M.baby !== undefined || M.hug !== undefined))) P = grip(p.S, P, t, p.seed);
    let y = sitY(p.S); if (M.jolt !== undefined) y += 0.07 * Math.max(0, kick(t, M.jolt, 3.2, 0.32)) + 0.03 * Math.max(0, kick(t, M.jolt + 0.55, 3.4, 0.4));
    let ex: Ex | undefined = hit ? shockEx(p.S, Math.max(0, 1 - since / 0.9)) : undefined;
    if (hit && feel === "angry") ex = both(ex, flushEx(p.S, at(t, M.jolt! + 0.6, M.jolt! + 1.4)));
    if (hit && feel === "confused" && !M.noQ) ex = both(ex, confusedEx(p.S, t, at(t, M.jolt! + 0.75, M.jolt! + 1.0), p.seed));
    if (p.S === P_IBU && M.baby !== undefined) { P = { ...P, arms: [{ a: [-22, 84], b: [98, 28] }, { a: [22, 84], b: [-98, 28] }] }; ex = both(ex, babyEx(p.S, t > M.baby ? 1 : 0, t)); }
    if (p.S === P_IBU && M.hug !== undefined) { P = { ...P, arms: [{ a: [-22, 84], b: [98, 28] }, { a: [22, 84], b: [-98, 28] }], eyes: [{ kind: "closed" }, { kind: "closed" }] }; ex = both(ex, babyEx(p.S, 0, t)); }
    if (p.S === P_BAPAK && M.fist !== undefined && t > M.fist) { const sh = Math.sin((t - M.fist) * 16) * 14; P = { ...P, arms: [P.arms[0], { a: [70, -40], b: [60 + sh, -170 + sh * 0.5] }] }; }
    if (M.pose) P = M.pose(p, P); P = tame(P); put(c, p.S, P, x, z, cx, y, ex); M.on?.(p, c, P, x, z, y);
  }
  if (!M.noStaff) { const c = cx.card(ci++), z = rowZ(9) + 0.2; lit(c, "in"); const mood = M.jolt !== undefined && t > M.jolt ? "shock" : M.clap && t > M.clap[0] ? "laugh" : M.hug !== undefined ? "worried" : "neutral";
    let P = actAt(actor(99, [{ t: -5, mood: "neutral", arms: ["clasp", "clasp"], look: [0, 0.1] }, { t: M.jolt ?? M.clap?.[0] ?? 99, mood, arms: ["clasp", "clasp"], event: M.jolt !== undefined ? "shock" : undefined }]), t);
    if (M.clap && t > M.clap[0]) P = clap(P, t, 3.3); if (Math.abs(cx.cam.position.x) > 0.6 || z < cx.cam.position.z + 0.3) c.setVisible(false); else put(c, STAFF, tame(P), 0, z, cx, 0, scarfEx(STAFF)); }
  for (let i = ci; i < 60; i++) { const c = cx.card(i); c.setVisible(false); }
  return ci;
};

// ---------------- phone screens ----------------
const heart = (g: CanvasRenderingContext2D, x: number, y: number, r: number, col: string) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); g.fill(); };
/** the viral clip: the plane kissing the runway, hearts, the like counter climbing */
const drawViral = (S: LiveTex, t: number) => S.draw("v" + Math.round(t * 30), (g, W, H) => {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#5a9ae0"); gr.addColorStop(0.55, "#bcdcf4"); gr.addColorStop(0.56, "#5a8a3a"); gr.addColorStop(1, "#3a6a2a"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = "#4a4c50"; g.beginPath(); g.moveTo(0, H * 0.62); g.lineTo(W, H * 0.6); g.lineTo(W, H * 0.7); g.lineTo(0, H * 0.74); g.fill(); g.fillStyle = "#f4f4f4"; for (let x = -40; x < W; x += 60) g.fillRect(x + ((t * 120) % 60), H * 0.665, 30, 5);
  const u = Math.min(1, t / 1.0), px = W * 0.25 + u * W * 0.4, py = H * 0.6 - (1 - u) * 26; g.save(); g.translate(px, py); g.rotate(-0.04 * (1 - u)); g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(0, 0, 110, 16, 0, 0, 7); g.fill(); g.fillStyle = "#2a5ac8"; g.beginPath(); g.moveTo(-100, -4); g.lineTo(-118, -48); g.lineTo(-92, -48); g.lineTo(-70, -6); g.fill(); g.fillStyle = "#c8ccd4"; g.beginPath(); g.moveTo(-10, 4); g.lineTo(-40, 30); g.lineTo(10, 30); g.lineTo(30, 4); g.fill(); g.fillStyle = "#1a1a22"; for (let i = 0; i < 9; i++) g.fillRect(-60 + i * 14, -6, 7, 6); g.restore();
  g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, 0, W, 64); g.fillStyle = "#fff"; g.font = "bold 24px Arial"; g.fillText("landing mentega", 20, 42);
  const likes = (1.2 + Math.min(1, t / 1.4) * 1.2).toFixed(1).replace(".", ","); heart(g, W - 46, H * 0.52, 18, "#ff2a5a"); g.font = "bold 22px Arial"; g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(likes + " jt", W - 46, H * 0.52 + 44); g.textAlign = "left";
  for (let i = 0; i < 7; i++) { const a = ((t * 0.9 + i * 0.37) % 1.4) / 1.4; heart(g, W - 60 + Math.sin(i * 2 + t * 3) * 22, H * 0.48 - a * H * 0.36, 10 + 6 * hash(i), `rgba(255,${(60 + 80 * hash(i * 3)) | 0},${(110 + 60 * hash(i * 5)) | 0},${1 - a})`); }
  const cm = ["mulus banget!", "pilot idaman", "kayak kapas", "tepuk tangan semua"]; g.font = "20px Arial"; cm.forEach((s, i) => { const y = H - 150 + i * 32 - Math.min(1, t * 0.6) * 20; g.fillStyle = "rgba(0,0,0,0.4)"; g.fillRect(16, y - 22, g.measureText(s).width + 20, 30); g.fillStyle = "#fff"; g.fillText(s, 26, y); });
});
/** the review page: one-star reviews scrolling, the last one highlighted */
const REV: [string, string][] = [["Rudi", "Kopi saya tumpah semua."], ["Lina", "Anak saya sampai nangis."], ["Ahmad", "Mendaratnya kayak jatuh."], ["Dewi", "Kapok terbang sama dia."], ["Bambang", "Ini pilot apa sopir truk pasir?"]];
const drawReviews = (S: LiveTex, t: number) => S.draw("r" + Math.round(t * 30), (g, W, H) => {
  g.fillStyle = "#f4f5f7"; g.fillRect(0, 0, W, H); const sc = Math.min(1, Math.max(0, (t - 0.6) / 2.2)), off = sc * sc * (3 - 2 * sc) * 330;
  g.save(); g.translate(0, -off);
  g.fillStyle = "#1c3a7a"; g.fillRect(0, 0, W, 120); g.fillStyle = "#fff"; g.font = "bold 26px Arial"; g.fillText("Ulasan Penerbangan", 20, 52); g.font = "22px Arial"; g.fillText("Kapten Hartono", 20, 92);
  g.fillStyle = "#1a1a22"; g.font = "bold 64px Arial"; g.fillText("1,1", 24, 200); for (let k = 0; k < 5; k++) { g.fillStyle = k < 1 ? "#ffb400" : "#d0d2d6"; star(g, 150 + k * 38, 180, 15); }
  REV.forEach(([n, s], i) => { const y = 250 + i * 128, last = i === REV.length - 1; g.fillStyle = last ? "#fff3c4" : "#ffffff"; g.fillRect(12, y, W - 24, 116); if (last) { g.strokeStyle = "#ffb400"; g.lineWidth = 4; g.strokeRect(12, y, W - 24, 116); }
    g.fillStyle = ["#e07a5a", "#5a8ae0", "#5ab48a", "#c85ac8", "#8a6a4a"][i]; g.beginPath(); g.arc(46, y + 36, 20, 0, 7); g.fill(); g.fillStyle = "#1a1a22"; g.font = "bold 20px Arial"; g.fillText(n, 76, y + 32);
    for (let k = 0; k < 5; k++) { g.fillStyle = k < 1 ? "#ffb400" : "#d0d2d6"; star(g, 84 + k * 22, y + 52, 8); } g.font = last ? "bold 21px Arial" : "20px Arial"; g.fillStyle = "#2a2a30"; wrap(g, s, 26, y + 92, W - 50, 24); });
  g.restore();
});
const star = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };
const wrap = (g: CanvasRenderingContext2D, s: string, x: number, y: number, w: number, lh: number) => { const ws = s.split(" "); let line = "", yy = y; for (const wd of ws) { const tt = line ? line + " " + wd : wd; if (g.measureText(tt).width > w && line) { g.fillText(line, x, yy); line = wd; yy += lh; } else line = tt; } g.fillText(line, x, yy); };
/** the agent's tablet: the crew list with Hartono's photo */
const drawTablet = (S: LiveTex) => S.draw("tab", (g, W, H) => { g.fillStyle = "#eef1f6"; g.fillRect(0, 0, W, H); g.fillStyle = "#1c3a7a"; g.fillRect(0, 0, W, 70); g.fillStyle = "#fff"; g.font = "bold 30px Arial"; g.fillText("KRU  AW 344  SURABAYA", 24, 46);
  g.fillStyle = "#cfe0f4"; g.fillRect(30, 100, 200, 240); const cx = 130, cy = 210; g.fillStyle = "#1e2a4a"; g.fillRect(70, 280, 120, 60); g.fillStyle = "#fbf9f6"; g.beginPath(); g.ellipse(cx, cy, 62, 66, 0, 0, 7); g.fill(); g.strokeStyle = "#2b1a26"; g.lineWidth = 5; g.stroke();
  g.fillStyle = "#fbfbf8"; g.beginPath(); g.ellipse(cx, cy - 66, 80, 24, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#1a1a22"; g.fillRect(cx - 66, cy - 58, 132, 16); g.fillStyle = "#e0b040"; g.beginPath(); g.arc(cx, cy - 66, 9, 0, 7); g.fill();
  g.fillStyle = "#3a2f36"; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * 22, cy + 2, 6, 0, 7); g.fill(); } g.fillRect(cx - 14, cy + 32, 28, 4);
  g.fillStyle = "#1a1a22"; g.font = "bold 34px Arial"; g.fillText("Kapten:", 260, 150); g.fillStyle = "#b81e28"; g.font = "bold 44px Arial"; g.fillText("HARTONO", 260, 206); g.fillStyle = "#4a4e58"; g.font = "24px Arial"; g.fillText("Kopilot: Nadia", 260, 262); g.fillText("Berangkat 07:40", 260, 302);
});

// ======================================================================================================
// S1 HOOK (0 - 4)
//   a 0-2.3 cabin, bright day, frame 0 is mid-jolt: everybody bounces, the coffee leaps, then they glare forward
//   b 2.3-4.0 outside, low by the runway: the plane slams down, a puff of tyre smoke
const CAB_AT = (x: number) => ({ x, y: 1.75, z: 0, rot: -Math.PI / 2 }); // the cabin floor, 1.75 m above the runway
const rollX = (x0: number, v: number, dec: number, t: number) => x0 + v * t - 0.5 * dec * t * t;
/** a coffee cup in hand i of a seated passenger; at `jump` the coffee leaps out in an arc to the chest */
/** the arm that holds the cup: forearm forward, hand in front of the belly; at `jump` the hand bounces up */
const cupArm = (P: Pose, t: number, jump: number): Pose => { const k = Math.max(0, kick(t, jump, 3.0, 0.35)); return { ...P, arms: [P.arms[0], { a: [46, 88], b: [80, 34 - 46 * k] }] }; };
/** after put(): the cup sits in hand 1 (its real drawn position), coffee leaps from the cup onto the shirt at `jump` */
const coffeeInHand = (cx: Ctx, F: FX, c: ToonCard, S: CharSpec, P: Pose, x: number, z: number, t: number, jump: number, hi: number) => {
  const n = camDir(cx.cam, x, z), hp = handWorld(c, S, P, 1).addScaledVector(n, 0.04);
  F.cup.visible = true; F.cup.position.copy(hp).add(V(0, -0.05, 0)); F.cup.rotation.set(0, 0, -0.5 * Math.max(0, kick(t, jump, 2.4, 0.3))); hold(F, hi, hp, cx.cam, 0.7);
  const top = hp.clone().add(V(0, 0.08, 0)), chest = cardPt(c, P.x - S.bodyW * 0.05, 975 - S.legLen + P.bob - S.bodyH * 0.6).addScaledVector(n, 0.03);
  for (let i = 0; i < 14; i++) { const a = t - jump - i * 0.012; if (a < 0 || a > 0.45) continue; const u = a / 0.45; const p = top.clone().lerp(chest, u).add(V((hash(i) - 0.5) * 0.06, Math.sin(u * Math.PI) * (0.12 + 0.06 * hash(i * 3)), 0)); F.coffee.add(p, 0.028 + 0.02 * hash(i * 7), 1); }
};
/** the hook's chaos, all thrown at the jolt `j`: popcorn out of Mbak Tiara's cup, Bu Wati's bottle into the aisle,
 *  Pak Harun's neck pillow up and onto his own head, Mas Dika's cap off */
const POP_V = Array.from({ length: 60 }, (_, i) => V((hash(i * 1.7) - 0.5) * 1.5, 1.4 + 2.0 * hash(i * 2.3), (hash(i * 3.1) - 0.5) * 1.2 - 0.25));
const chaosOn = (cx: Ctx, F: FX, t: number, j: number) => (p: Pax, c: ToonCard, P: Pose, x: number, z: number, y: number) => {
  const C = F.chaos, n = camDir(cx.cam, x, z), a = t - j; void y;
  if (p.S === P_CEWEK) { const hp = handWorld(c, p.S, P, 1).addScaledVector(n, 0.05); C.pop.visible = true; C.pop.position.copy(hp).add(V(0, -0.04 + 0.06 * Math.max(0, kick(t, j, 3, 0.3)), 0)); C.pop.rotation.set(-0.5 * Math.max(0, kick(t, j, 2.4, 0.3)), 0, 0.3 * Math.max(0, kick(t, j, 2.4, 0.3))); hold(F, 2, hp, cx.cam, 0.7);
    const top = hp.clone().add(V(0, 0.08, 0)), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); C.kernels.visible = true;
    for (let i = 0; i < 60; i++) { const ai = a - hash(i * 9.1) * 0.08, r = toss(top, POP_V[i], ai, 0.52); const sc = ai < 0 ? 0.001 : 1; q.setFromEuler(new THREE.Euler(ai * 9 * hash(i), ai * 7, ai * 11 * hash(i * 2))); C.kernels.setMatrixAt(i, m4.compose(r.p, q, V(sc, sc, sc))); }
    C.kernels.instanceMatrix.needsUpdate = true; }
  if (p.S === P_TANTE) { const hp = handWorld(c, p.S, P, 1).addScaledVector(n, 0.05), r = toss(hp, V(-0.95, 2.7, -0.15), a, 0.08); C.bottle.visible = true; C.bottle.position.copy(r.p);
    if (r.landed) C.bottle.rotation.set(0, 0.3, Math.PI / 2); else C.bottle.rotation.set(a * 9, 0.3, a * 13); if (a < 0) hold(F, 3, hp, cx.cam, 0.7); }
  if (p.S === P_KAKEK) { const [hx, hy] = headAt(p.S, P), neck = cardPt(c, hx, hy + p.S.R * 0.78).addScaledVector(n, 0.06), top = cardPt(c, hx, hy - p.S.R * 0.95).addScaledVector(n, 0.02);
    const r = toss(neck, V(0, 3.0, 0), a, top.y + 0.02); C.pillow.visible = true; C.pillow.position.copy(r.p); const yaw = Math.atan2(n.x, n.z); C.pillow.rotation.set(r.landed ? -Math.PI / 2 + 0.25 : r.u * 5.2, yaw, r.landed ? 0.2 : r.u * 1.5, "YXZ"); }
  if (p.S.hat === "none" && p.seed === 7) { const [hx, hy] = headAt(p.S, P), top = cardPt(c, hx, hy - p.S.R * 0.78).addScaledVector(n, 0.02), r = toss(top, V(0.55, 3.2, -0.25), a + 0.02, 0.55); C.cap.visible = true; C.cap.position.copy(r.p); C.cap.rotation.set(r.u * 7, Math.atan2(n.x, n.z), r.u * 4); }
};
const S1a: SceneDef = {
  from: 0, to: 2.3, ...inside(DAMP), mk: mk({ wx: "damp", room: "cabin", at: CAB_AT(-380), shadowAt: [0, 1, 3], shadowSize: 6, jets: 0 }),
  keys: [...move(0, 2.3, [{ pos: [0.12, 1.7, 0.7], look: [-0.22, 1.05, 4.2], fov: 50 }, { pos: [0.0, 1.86, 0.3], look: [-0.3, 0.98, 4.3], fov: 56 }], (x) => 1 - (1 - x) * (1 - x))],
  focus: () => [-0.46, 1.1, rowZ(1) + 0.03],
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.setAt({ ...CAB_AT(rollX(-380, 68, 2.5, t)), pitch: 0.012 * Math.exp(-t * 2) }); k.weather(t, cx.cam);
    const n = cabin(cx, F, t, { jolt: -0.06, noQ: true, noStaff: true, on: chaosOn(cx, F, t, -0.06), pose: (p, P) => (p.S === P_CEWEK ? { ...P, arms: [P.arms[0], { a: [46, 88], b: [74, 30 - 40 * Math.max(0, kick(t, -0.06, 3, 0.3))] }] } : p.S === P_TANTE && t < -0.06 ? { ...P, arms: [P.arms[0], { a: [46, 88], b: [74, 30] }] } : P) }, (p) => p.S !== P_KOPI);
    const [x, z] = seatAt(1, 2), c = cx.card(n), y = sitY(P_KOPI) + 0.07 * Math.max(0, kick(t, -0.06, 3.2, 0.32)); lit(c, "in");
    const P = seated(actAt(actor(3, [{ t: -5, mood: "neutral", arms: ["clasp", "rest"] }, { t: -0.06, mood: "shock", arms: ["clasp", "rest"], event: "shock" }, { t: 1.2, mood: "angry", look: [0.1, 0.2] }]), t));
    const ex = both(shockEx(P_KOPI, Math.max(0, 1 - t / 0.9)), stainEx(P_KOPI, at(t, 0.25, 0.6)), flushEx(P_KOPI, at(t, 1.1, 1.8)));
    const Pc = tame(cupArm(P, t, -0.04)); put(c, P_KOPI, Pc, x, z, cx, y, ex); coffeeInHand(cx, F, c, P_KOPI, Pc, x, z, t, -0.04, 0);
    jolt(cx.cam, t, -0.06, 0.03); fxEnd(F); },
};
const L1: Land = { td: 0.45, xTd: -400, v: 68, dec: 2.5, firm: 1, z: -1 };
const S1b: SceneDef = {
  from: 2.3, to: 4.0, ...DAMP, mk: mk({ wx: "damp", shadowAt: [-370, 0, 0], shadowSize: 40, jets: 1 }),
  keys: track(0, 1.7, (t) => { const s = landAt(L1, t); return { pos: [-402, 1.1, 34], look: [s.x - 2, 2.2 + s.y * 0.5, 0], fov: 38 }; }),
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); const j = k.jets[0]; poseJet(j, L1, t); j.lit(0.6, t); touchFx(F, j, L1, t, 1, 1, 0.6); jolt(cx.cam, t, L1.td, 0.012, 7); fxEnd(F); },
};

// S2 TWO PILOTS (4 - 7.5): on the apron, the two captains walk across with their trolley bags; a plane at the gate behind
const hartoX = both(capEx(HARTO), uniformEx(HARTO, 4)), bayuX = both(capEx(BAYU), uniformEx(BAYU, 4)), nadiaX = both(capEx(NADIA), uniformEx(NADIA, 3));
/** a pilot rolling a cabin trolley (a four-wheel spinner) beside and a little behind him: the bag stands UPRIGHT on its
 *  wheels, its extended handle (top 0.98 m above the wheels) in the trailing hand at waist height, and it glides along
 *  at the pilot's pace with a tiny rattle from the apron joints. */
const pull = (cx: Ctx, F: FX, ci: number, S: CharSpec, P: Pose, x: number, z: number, ex: Ex, bi: number, hi: number, dirX: number, t = 0) => {
  const n = camDir(cx.cam, x, z), hp = cardPt(cx.card(ci), P.x - dirX * S.bodyW * 0.66, 975 - 0.98 / SU).addScaledVector(n, -0.14);
  const Q = reach(cx.card(ci), S, P, dirX > 0 ? 0 : 1, hp, x, z, cx, 0, ex); const b = F.bags[bi]; b.visible = true;
  const rattle = 0.006 * Math.sin(t * 41 + bi) + 0.004 * Math.sin(t * 67); b.position.set(hp.x, 0, hp.z); b.rotation.set(rattle, dirX > 0 ? 0 : Math.PI, rattle * 0.6, "YXZ");
  hold(F, hi, hp, cx.cam); return Q;
};
const SA2 = actor(41, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [0.3, 0] }]);
const BA2 = actor(42, [{ t: 0, mood: "smug", arms: ["rest", "rest"], look: [0.5, -0.1] }, { t: 1.6, mood: "laugh", look: [0.85, 0.05] }, { t: 2.4, mood: "smug", look: [0.6, 0] }]);
const S2: SceneDef = {
  from: 4.0, to: 7.5, ...SUN, mk: mk({ wx: "sun", shadowAt: [-20, 0, -172], shadowSize: 16, jets: 0 }), fadeAt: dip(3.5, 0.0, 0.0),
  keys: [...move(0, 3.5, [{ pos: [-24.4, 1.2, -165.0], look: [-24.2, 1.0, -171], fov: 50 }, { pos: [-18.8, 1.2, -165.1], look: [-18.6, 1.0, -171], fov: 50 }], (x) => x)],
  act: (cx) => { const { t } = cx, F = K_(cx).fx; fxBegin(F); lit(cx.card(0)); lit(cx.card(1));
    const wS = path(t, 0, 3.5, [-23.6, -170.2], [-17.6, -170.2], 0.68), wB = path(t, 0, 3.5, [-25.0, -171.4], [-19.0, -171.4], 0.72);
    let PS = goTo(actAt(SA2, t), wS, 0.85); put(cx.card(0), HARTO, PS, wS.x, wS.z, cx, 0, hartoX); PS = pull(cx, F, 0, HARTO, PS, wS.x, wS.z, hartoX, 1, 0, 1, t);
    let PB = goTo(actAt(BA2, t), wB, 0.85); put(cx.card(1), BAYU, PB, wB.x, wB.z, cx, 0, bayuX); PB = pull(cx, F, 1, BAYU, PB, wB.x, wB.z, bayuX, 3, 1, 1, t);
    void PS; void PB; fxEnd(F); },
};

// S3 THE BUTTER LANDING (7.5 - 16)
//   a 7.5-10.6 the main gear kisses the runway, barely a wisp
//   b 10.6-13.0 cabin: everybody claps
//   c 13.0-14.6 a passenger's selfie with Bayu at the gate (the camera is the phone)
//   d 14.6-16.0 her phone: the clip, hearts, the counter climbing
const L3: Land = { td: 1.4, xTd: -380, v: 66, dec: 2.2, firm: 0, z: 1 };
const S3a: SceneDef = {
  from: 7.5, to: 10.6, ...DAMP, mk: mk({ wx: "damp", shadowAt: [-370, 0, 0], shadowSize: 30, jets: 1 }),
  keys: track(0, 3.1, (t) => { const s = landAt(L3, t); return { pos: [s.x - 9 - t * 0.6, 0.55, 14.5], look: [s.x + 1.2, 0.85 + s.y * 0.7, 0], fov: 34 }; }),
  focus: (t) => { const s = landAt(L3, t); return [s.x + 1.2, 0.8, -1.6]; },
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); const j = k.jets[0]; poseJet(j, L3, t); j.lit(0.5, t); touchFx(F, j, L3, t, 1, 0, 0.45); fxEnd(F); },
};
const S3b: SceneDef = {
  from: 10.6, to: 13.0, ...inside(SUN), mk: mk({ wx: "sun", room: "cabin", at: CAB_AT(-200), shadowAt: [0, 1, 3], shadowSize: 6, jets: 0 }),
  keys: [...push1(0, 2.4, { pos: [-0.2, 1.72, 0.45], look: [0.1, 0.98, 4.3], fov: 52 }, [0.22, -0.04, 0.8])],
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.setAt(CAB_AT(rollX(-200, 30, 2.5, t))); k.weather(t, cx.cam); cabin(cx, F, t, { clap: [0.2, 9] }); fxEnd(F); },
};
const CE3 = actor(51, [{ t: 0, mood: "laugh", arms: ["rest", "rest"], look: [0, 0.1] }, { t: 0.9, mood: "excited" }]);
const BA3 = actor(52, [{ t: 0, mood: "smug", arms: ["rest", "rest"], look: [0, 0.1] }, { t: 0.5, mood: "laugh", arms: ["rest", "rest"] }]);
const SA3 = actor(53, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [0.7, 0] }]);
const S3c: SceneDef = {
  from: 13.0, to: 14.6, ...SUN, mk: mk({ wx: "sun", shadowAt: [-30, 0, -168], shadowSize: 12, jets: 0 }),
  keys: [...push1(0, 1.6, { pos: [-30.0, 1.62, -167.2], look: [-30.2, 1.52, -168.8], fov: 46 }, [0.02, -0.01, 0.0])],
  focus: () => [-30.2, 1.5, -168.9],
  act: (cx) => { const { t, cam } = cx, F = K_(cx).fx; fxBegin(F); for (let i = 0; i < 3; i++) lit(cx.card(i));
    let PC = actAt(CE3, t); PC = { ...PC, arms: [PC.arms[0], { a: [50, -30], b: [40, -120] }], head: { ...PC.head, rot: -0.12 } }; put(cx.card(0), P_CEWEK, PC, -30.55, -168.85, cx, 0);
    let PB = actAt(BA3, t); PB = { ...PB, arms: [{ a: [-70, -10], b: [-30, -150] }, PB.arms[1]], body: { ...PB.body, lean: -0.08 } }; put(cx.card(1), BAYU, PB, -29.85, -168.95, cx, 0, bayuX);
    const w = path(t, 0, 1.6, [-31.8, -171.4], [-29.0, -171.4], 0.68); put(cx.card(2), HARTO, goTo(actAt(SA3, t), w, 0.85), w.x, w.z, cx, 0, hartoX); pull(cx, F, 2, HARTO, goTo(actAt(SA3, t), w, 0.85), w.x, w.z, hartoX, 1, 3, 1, t);
    void cam; fxEnd(F); },
};
const S3d: SceneDef = {
  from: 14.6, to: 16.0, ...inside(SUN), cInf: 0.8, mk: mk({ wx: "sun", room: "cabin", at: CAB_AT(400), shadowAt: [0, 1, 3], shadowSize: 6, jets: 0 }),
  keys: [...push1(0, 1.4, { pos: [0.46, 1.2, rowZ(1) + 0.3], look: [0.46, 0.95, rowZ(1) - 0.06], fov: 40 }, [0, -0.05, -0.1])],
  focus: () => [0.46, 0.96, rowZ(1) - 0.03],
  act: (cx) => { const { t, cam } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.weather(t, cam); cabin(cx, F, t, { calm: true }, (p) => p.row > 1); drawViral(F.scr, t + 0.4);
    const p = V(0.46, 0.97, rowZ(1) - 0.03); F.phone.visible = true; F.phone.position.copy(p); F.phone.lookAt(cam.position); F.phone.rotateX(-0.08); F.phone.updateMatrixWorld(true);
    hold(F, 0, F.phone.localToWorld(V(-0.041, -0.04, 0.004)), cam, 0.3); hold(F, 1, F.phone.localToWorld(V(0.041, -0.046, 0.004)), cam, 0.3); fxEnd(F); },
};

// S4 THE SLAM AND THE ANGER (16 - 21)
//   a 16-17.3 outside: Hartono's plane slams down, a big puff of tyre smoke, the body dips
//   b 17.3-19.2 cabin close: the coffee jumps out onto his shirt
//   c 19.2-21 cabin: the baby cries, Pak Darto shakes his fist toward the cockpit
const L4: Land = { td: 0.3, xTd: -420, v: 70, dec: 2.8, firm: 1, z: 0 };
const S4a: SceneDef = {
  from: 16.0, to: 17.3, ...DAMP, mk: mk({ wx: "damp", shadowAt: [-405, 0, 0], shadowSize: 30, jets: 1 }),
  keys: track(0, 1.3, (t) => { const s = landAt(L4, t); return { pos: [-410, 0.8, 22], look: [s.x + 2, 1.6 + s.y, 0], fov: 32 }; }),
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); const j = k.jets[0]; poseJet(j, L4, t); j.lit(0.6, t); touchFx(F, j, L4, t, 1, 1.3, 0.65); jolt(cx.cam, t, L4.td, 0.02, 8); fxEnd(F); },
};
// S4b: the bulkhead row's right side and the rows behind, everybody already braced (gripping the armrests, teeth
//   clenched) because it is HIS landing; the slam at 0.35 s; then shock, red anger, question marks
const S4b: SceneDef = {
  from: 17.3, to: 19.2, ...inside(SUN), mk: mk({ wx: "sun", room: "cabin", at: CAB_AT(-300), shadowAt: [0, 1, 3], shadowSize: 6, jets: 0 }),
  keys: [...move(0, 0.36, [{ pos: [-0.12, 1.5, 0.12], look: [0.62, 0.98, 2.6], fov: 54 }, { pos: [-0.09, 1.49, 0.3], look: [0.6, 0.98, 2.6], fov: 52 }], (x) => x), ...move(0.36, 1.9, [{ pos: [-0.09, 1.49, 0.3], look: [0.6, 0.98, 2.6], fov: 52 }, { pos: [-0.2, 1.6, 0.02], look: [0.55, 0.96, 2.5], fov: 57 }])],
  focus: () => [0.46, 1.05, rowZ(0) + 0.03],
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.setAt({ ...CAB_AT(rollX(-300, 66, 2.8, t)), pitch: 0.01 * Math.exp(-Math.max(0, t - 0.35) * 2) }); k.weather(t, cx.cam);
    cabin(cx, F, t, { lay: CAB_B, grip: -5, jolt: 0.35 }); jolt(cx.cam, t, 0.35, 0.034); fxEnd(F); },
};
// S4c: the left side of the bulkhead row: Bu Rina's baby screams, Pak Darto (red in the face) shakes his fist at the
//   cockpit, the rest still clutch their armrests
const S4c: SceneDef = {
  from: 19.2, to: 21.0, ...inside(SUN), mk: mk({ wx: "sun", room: "cabin", at: CAB_AT(-180), shadowAt: [0, 1, 3], shadowSize: 6, jets: 0 }),
  keys: [...move(0, 1.8, [{ pos: [0.24, 1.46, 0.2], look: [-0.66, 0.98, 1.7], fov: 52 }, { pos: [0.12, 1.4, 0.5], look: [-0.7, 0.96, 1.65], fov: 50 }])],
  focus: () => [-0.46, 1.0, rowZ(0) + 0.03],
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.setAt(CAB_AT(rollX(-180, 40, 2.8, t))); k.weather(t, cx.cam); cabin(cx, F, t, { lay: CAB_B, jolt: -1.5, grip: -5, baby: 0.0, fist: 0.25 }); fxEnd(F); },
};

// S5 THE REVIEWS (21 - 25.5): a phone in two hands, the one-star reviews scroll; the last one is "sopir truk pasir"
const S5: SceneDef = {
  from: 21.0, to: 25.5, ...inside(SUN), cInf: 0.7, mk: mk({ wx: "sun", room: "counter", at: { x: 60, y: 0.3, z: -290.3, rot: Math.PI / 2 }, shadowAt: [0, 0, 0], shadowSize: 8, jets: 0 }),
  keys: [...push1(0, 4.5, { pos: [0.2, 1.3, 3.05], look: [0.2, 1.18, 2.72], fov: 38 }, [0, -0.004, -0.02])],
  focus: () => [0.2, 1.18, 2.72],
  act: (cx) => { const { t, cam } = cx, F = K_(cx).fx; fxBegin(F); drawReviews(F.scr, t);
    const p = V(0.2, 1.18, 2.72); F.phone.visible = true; F.phone.position.copy(p); F.phone.lookAt(cam.position); F.phone.rotateX(-0.1); F.phone.updateMatrixWorld(true);
    hold(F, 0, F.phone.localToWorld(V(-0.041, -0.04, 0.004)), cam, 0.3); hold(F, 1, F.phone.localToWorld(V(0.041, -0.044, 0.004)), cam, 0.3); fxEnd(F); },
};

// S6 THE WARNING LETTER (25.5 - 28): Bu Ratna, Director of Flight Operations of Pak Hartono's airline, slides the
//   letter across her desk ("Kapten, ini yang ketiga!"); Pak Hartono takes it, face flat
const BO6 = actor(71, [{ t: 0, mood: "suspicious", arms: ["chest", "chest"], look: [0.7, 0] }, { t: 0.3, mood: "suspicious", arms: ["chest", "point"] }, { t: 1.8, mood: "suspicious", arms: ["chest", "chest"], look: [0.75, -0.05] }], say("Kapten, ini yang ketiga!", 0.35, 1.6, [2]));
const bosX = blouseEx(BOS);
const plateT = canvasTex(512, 128, (g) => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#3a2a1c"); gr.addColorStop(1, "#24180e"); g.fillStyle = gr; g.fillRect(0, 0, 512, 128); g.strokeStyle = "#c8a050"; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112);
  g.fillStyle = "#e8c878"; g.textAlign = "center"; g.font = "bold 40px Arial"; g.fillText("RATNA W.", 256, 58); g.font = "bold 26px Arial"; g.fillText("DIREKTUR OPERASI", 256, 98); });
/** the desk name plate (a brass-edged wooden wedge), facing the visitor's chair */
const namePlate = (k: K) => { const g = new THREE.Group(); const w = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.075, 0.05), new THREE.MeshStandardMaterial({ color: "#2a1c12", roughness: 0.5 })); g.add(w);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.072), new THREE.MeshStandardMaterial({ map: plateT, roughness: 0.4, metalness: 0.2 })); f.position.z = 0.026; g.add(f);
  g.scale.setScalar(1.45); g.position.set(-0.98, 0.835, -1.06); g.rotation.set(-0.2, 0.42, 0); g.traverse((x) => { (x as THREE.Mesh).castShadow = true; }); k.root.add(g); };
const SA6 = actor(72, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.8, 0] }, { t: 1.4, mood: "neutral", arms: ["rest", "rest"], look: [-0.3, 0.45] }]);
const S6: SceneDef = {
  from: 25.5, to: 28.0, ...inside(SUN), mk: mk({ wx: "sun", room: "office", at: { x: -40, y: 12, z: -276.8, rot: Math.PI }, shadowAt: [0, 0, -1], shadowSize: 6, jets: 0 }, namePlate), fadeAt: dip(2.5, 0.25, 0),
  keys: [...move(0, 2.5, [{ pos: [0.92, 1.5, 2.6], look: [0.27, 1.2, -1.35], fov: 44 }, { pos: [0.86, 1.44, 2.15], look: [0.25, 1.17, -1.4], fov: 40 }])],
  focus: () => [0.15, 1.1, -1.2],
  act: (cx) => { const { t, cam } = cx, F = K_(cx).fx; fxBegin(F); lit(cx.card(0), "in"); lit(cx.card(1), "in");
    let PB = tame(seated(actAt(BO6, t))); const yB = sitY(BOS, 0.52); put(cx.card(0), BOS, PB, BOSS_AT[0], BOSS_AT[1], cx, yB, bosX);
    let PS = actAt(SA6, t); put(cx.card(1), HARTO, PS, VISITOR_AT[0], VISITOR_AT[1], cx, 0, hartoX);
    // the letter: under the boss's hand, slid to the desk edge, then picked up by Hartono and held at her chest
    const A = V(-0.3, 0.795, -1.78), B = V(0.12, 0.795, -1.0), u0 = at(t, 0.3, 1.0), u = u0 < 0.4 ? u0 : 0.4 + 0.6 * (1 - (1 - (u0 - 0.4) / 0.6) ** 2), pick = at(t, 1.25, 1.65);
    const flat = A.clone().lerp(B, u); const nS = camDir(cam, VISITOR_AT[0], VISITOR_AT[1]), held = cardPt(cx.card(1), PS.x, 975 - HARTO.legLen + PS.bob - HARTO.bodyH * 0.55).addScaledVector(nS, 0.16);
    F.letter.visible = true; F.letter.scale.setScalar(1);
    if (pick <= 0) { F.letter.position.copy(flat); F.letter.rotation.set(-Math.PI / 2, 0, 0.3 - 0.25 * u); if (u0 < 0.4) { const g = flat.clone().add(V(-0.02, 0.02, -0.06)); PB = reach(cx.card(0), BOS, PB, 1, g, BOSS_AT[0], BOSS_AT[1], cx, yB, bosX); hold(F, 0, g, cam, 0.9); } }
    else { const p = B.clone().lerp(held, pick); F.letter.position.copy(p); F.letter.quaternion.slerpQuaternions(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.05)), new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(p, cam.position, V(0, 1, 0))).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0))), pick);
      F.letter.updateMatrixWorld(true); const gl = F.letter.localToWorld(V(-0.1, -0.1, 0.01)), gr = F.letter.localToWorld(V(0.1, -0.1, 0.01)); PS = reach(cx.card(1), HARTO, PS, 0, gl, VISITOR_AT[0], VISITOR_AT[1], cx, 0, hartoX, pick); PS = reach(cx.card(1), HARTO, PS, 1, gr, VISITOR_AT[0], VISITOR_AT[1], cx, 0, hartoX, pick); if (pick > 0.6) { hold(F, 1, gl, cam); hold(F, 2, gr, cam); } }
    fxEnd(F); },
};

// S7 THE WINDOW (28 - 32): in the check-in hall, by the glass wall that faces the runway, it is raining outside.
//   a 28-30 through the glass (long lens): one of Pak Hartono's airline's planes slams down far away, a burst of spray
//   b 30-32 Bu Wati by the window with her suitcase flinches a little, then looks worried, a hand at her chest
//   The hall's glass wall is at local x = -12. Room local (lx, ly, lz) <-> world (60 + lz, ly + 0.3, -290.3 - lx).
const L7: Land = { td: 1.15, xTd: -60, v: 70, dec: 2.8, firm: 1, z: 2 };
const toHall = (wx: number, wy: number, wz: number): V3 => [-(wz + 290.3), wy - 0.3, wx - 60];
const hallMk = () => mk({ wx: "storm", room: "counter", at: { x: 60, y: 0.3, z: -290.3, rot: Math.PI / 2 }, shadowAt: [-8, 0, 2], shadowSize: 9, jets: 1, rainN: 4000 });
const S7a: SceneDef = {
  from: 28.0, to: 30.0, ...inside(STORM, { exposure: 0.1 }), mk: hallMk(),
  keys: track(0, 2.0, (t) => { const s = landAt(L7, t), px = Math.min(s.x, landAt(L7, 1.7).x) + 12; return { pos: [-10.6 - 0.25 * t, 1.62, 7.0], look: toHall(px, 9 + s.y * 0.4, 1), fov: lerp(23, 20, at(t, 0, 2)) }; }),
  focus: () => toHall(-40, 3, 2),
  act: (cx) => { const { t, cam } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.weather(t, cam); for (let i = 0; i < 6; i++) cx.card(i).setVisible(false);
    const j = k.jets[0]; poseJet(j, L7, t); j.lit(1, t); touchFx(F, j, L7, t, 1, 1.5, 1.4); fxEnd(F); },
};
const WA7 = actor(82, [{ t: 0, mood: "worried", arms: ["rest", "rest"], look: [-0.85, -0.05] }, { t: 0.15, mood: "shock", arms: ["rest", "rest"], event: "shockSmall", look: [-0.85, -0.05] }, { t: 0.75, mood: "worried", arms: ["rest", "chest"], look: [-0.8, 0] }]);
const Q7 = actor(83, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.8, -0.1] }, { t: 0.5, mood: "worried", look: [-0.8, -0.1] }]);
const WATI7: [number, number] = [-9.4, 2.2];
const S7b: SceneDef = {
  from: 30.0, to: 32.0, ...inside(STORM, { exposure: 0.1 }), mk: hallMk(),
  keys: [...push1(0, 2.0, { pos: [-6.7, 1.5, 4.4], look: [-9.5, 1.32, 1.95], fov: 36 }, [-0.35, -0.02, -0.3])],
  focus: () => [WATI7[0], 1.45, WATI7[1]],
  act: (cx) => { const { t, cam } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.weather(t, cam); for (let i = 0; i < 3; i++) lit(cx.card(i), "in");
    const j = k.jets[0]; poseJet(j, L7, t + 2.0); j.lit(1, t + 2.0); touchFx(F, j, L7, t + 2.0, 1, 1.5, 1.4);
    put(cx.card(0), P_TANTE, tame(actAt(WA7, t)), WATI7[0], WATI7[1], cx, 0, shockEx(P_TANTE, at(t, 0.15, 0.25) * (1 - at(t, 0.5, 0.9))));
    const sb = F.bags[0]; sb.visible = true; sb.position.set(WATI7[0] + 0.5, 0, WATI7[1] + 0.25); sb.rotation.y = 0.5;
    const Q: [CharSpec, number, number][] = [[P_MAS, -10.2, -0.6], [EXTRA[1], -9.0, -1.9]]; Q.forEach(([S, x, z], i) => { put(cx.card(1 + i), S, actAt(Q7, t - i * 0.25), x, z, cx, 0); const b = F.bags[1 + i]; b.visible = true; b.position.set(x + 0.4, 0, z + 0.15); b.rotation.y = 0.3 + i; });
    for (let i = 3; i < 6; i++) cx.card(i).setVisible(false);
    fxEnd(F); },
};

// S8 SHE NEVER CHANGES (32 - 38.5)
//   a 32-34 cockpit, grey day: Hartono's flat face, hands on stick and thrust levers; Nadia beside him, nervous
//   b 34-36.2 outside, cloudy, wet: bang, spray
//   c 36.2-38.5 outside, stormy: a harder bang, sheets of water
const COCK = (x: number, y: number, z = 0) => ({ x, y, z, rot: -Math.PI / 2 });
/** a pilot seated at x, hands on the sidestick (outer) and the thrust levers (inner) */
const pilotSeat = (cx: Ctx, F: FX, ci: number, S: CharSpec, P0: Pose, x: number, ex: Ex, hi: number, push = 0, lift = 0) => {
  const z = 0.16, y = sitY(S, PILOT_SEAT_Y + 0.08 + lift); let P = seated(P0); put(cx.card(ci), S, P, x, z, cx, y, ex);
  const sd = x < 0 ? -1 : 1, stick = V(sd * 1.1, 0.8, -0.13), thr = V(sd * 0.12, 0.82 + 0.0 * push, -0.62 - 0.04 * push);
  P = reach(cx.card(ci), S, P, sd < 0 ? 0 : 1, stick, x, z, cx, y, ex); P = reach(cx.card(ci), S, P, sd < 0 ? 1 : 0, thr, x, z, cx, y, ex); hold(F, hi, stick, cx.cam, 0.85); hold(F, hi + 1, thr, cx.cam, 0.85); return P;
};
const SA8 = actor(91, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [0, 0.05] }]);
const DI8 = actor(92, [{ t: 0, mood: "nervous", arms: ["rest", "rest"], look: [-0.7, 0] }, { t: 1.1, mood: "worried", look: [-0.2, 0.1] }]);
const S8a: SceneDef = {
  from: 32.0, to: 34.0, ...inside(CLOUD), mk: mk({ wx: "cloud", room: "cockpit", at: COCK(-1100, 60), shadowAt: [0, 1, 0], shadowSize: 4, jets: 0 }), fadeAt: dip(2, 0.25, 0),
  keys: [...push1(0, 2.0, { pos: [-0.06, 1.34, -0.8], look: [-0.52, 1.1, 0.16], fov: 50 }, [0.0, 0, 0.03])],
  focus: () => [-0.55, 1.2, 0.16],
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.room?.wipe?.(0); k.weather(t, cx.cam, 0); lit(cx.card(0), "in"); lit(cx.card(1), "in");
    pilotSeat(cx, F, 0, HARTO, actAt(SA8, t), PILOT_X[0], hartoX, 0); pilotSeat(cx, F, 1, NADIA, actAt(DI8, t), PILOT_X[1], both(nadiaX, sweatEx(NADIA, t, 0.6)), 2); fxEnd(F); },
};
const L8b: Land = { td: 0.5, xTd: -420, v: 68, dec: 3.0, firm: 1, z: 0 }, L8c: Land = { td: 0.45, xTd: -420, v: 70, dec: 3.2, firm: 1, z: 0 };
const S8b: SceneDef = {
  from: 34.0, to: 36.2, ...CLOUD, mk: mk({ wx: "storm", shadowAt: [-405, 0, 0], shadowSize: 30, jets: 1, rainN: 1500 }),
  keys: track(0, 2.2, (t) => { const s = landAt(L8b, t); return { pos: [-426, 0.9, 26], look: [s.x - 1, 1.8 + s.y, 0], fov: 34 }; }),
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.weather(t, cx.cam, 0.4); const j = k.jets[0]; poseJet(j, L8b, t); j.lit(0.9, t); touchFx(F, j, L8b, t, 1, 0.9); jolt(cx.cam, t, L8b.td, 0.02, 8); splashes(F, cx.cam, t); fxEnd(F); },
};
const S8c: SceneDef = {
  from: 36.2, to: 38.5, ...STORM, mk: mk({ wx: "storm", shadowAt: [-405, 0, 0], shadowSize: 30, jets: 1 }), fadeAt: dip(2.3, 0, 0.3),
  keys: track(0, 2.3, (t) => { const s = landAt(L8c, t); return { pos: [-424, 0.7, -20], look: [s.x - 1, 1.6 + s.y, 0], fov: 32 }; }),
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.weather(t, cx.cam, 0.8); const j = k.jets[0]; poseJet(j, L8c, t); j.lit(1, t); touchFx(F, j, L8c, t, 1, 1.6); jolt(cx.cam, t, L8c.td, 0.035, 8); splashes(F, cx.cam, t); fxEnd(F); },
};

// S9 THE RAINY AFTERNOON (38.5 - 45.5)
//   a 38.5-42 high and wide over the short runway in heavy rain: the red end lights, the grass beyond, glowing lights
//   b 42-45.5 low at the threshold looking up the approach: two sets of landing lights in the murk, one behind the other
const S9a: SceneDef = {
  from: 38.5, to: 42.0, ...RAIN, dens: 0.0014, cInf: 1.5, mk: mk({ wx: "rain", shadowAt: [560, 0, 0], shadowSize: 60, jets: 0 }),
  keys: [...move(0, 3.5, [{ pos: [430, 7, 11], look: [705, 0, -3], fov: 44 }, { pos: [545, 1.3, 7], look: [722, 0.4, -1], fov: 40 }], (x) => x * (2 - x) * 0.6 + x * 0.4)],
  focus: (t) => [600 + t * 20, 0, 0],
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.weather(t, cx.cam, 1); splashes(F, cx.cam, t); fxEnd(F); },
};
const S9b: SceneDef = {
  from: 42.0, to: 45.5, ...RAIN, dens: 0.0019, cInf: 0.8, mk: mk({ wx: "rain", shadowAt: [-700, 0, 0], shadowSize: 40, jets: 2 }),
  keys: [...move(0, 3.5, [{ pos: [-650, 1.6, 31], look: [-1200, 34, 0], fov: 40 }, { pos: [-656, 2.6, 28], look: [-1200, 42, 0], fov: 36 }])],
  focus: () => [-760, 2, 0],
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.weather(t, cx.cam, 1);
    const a = k.jets[0], b = k.jets[1]; const xa = -1150 + t * 66, xb = -2050 + t * 66; a.pose(xa, (RWY.x0 + 300 - xa) * Math.tan(0.052), 0, 0, 0.04); b.pose(xb, (RWY.x0 + 300 - xb) * Math.tan(0.052), 0, 0, 0.04); a.lit(1, t); b.lit(1, t + 0.5); for (const j of [a, b]) for (const sp of j.lights.slice(0, 2)) sp.scale.setScalar(24); splashes(F, cx.cam, t); fxEnd(F); },
};

// S10 BAYU LANDS FIRST (45.5 - 50)
//   a 45.5-48 outside in the rain: a soft touchdown, a long fan of spray
//   b 48-50 his cabin claps (rain on the windows)
/** Bayu's landing, all scenes from one moment: touchdown at 46.6 s (film time), long (x = 250), little braking on the
 *  water, then the grass stops it hard. `from` = the scene's start, so td is in scene time. */
const TD_B = 46.6, Lb = (from: number): Land => ({ td: TD_B - from, xTd: 250, v: 66, dec: 1.6, firm: 0, z: 0, dec2: { x: RWY.x1 + 32, d: 14 } });
const L10 = Lb(45.5);
const S10a: SceneDef = {
  from: 45.5, to: 48.0, ...RAIN, mk: mk({ wx: "rain", shadowAt: [40, 0, 0], shadowSize: 30, jets: 1 }),
  keys: track(0, 2.5, (t) => { const s = landAt(L10, t); return { pos: [236, 1.0, 30], look: [s.x - 2, 2.2 + s.y * 0.6, 0], fov: 36 }; }),
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.weather(t, cx.cam, 1); const j = k.jets[0]; poseJet(j, L10, t); j.lit(1, t); touchFx(F, j, L10, t, 1, 0.1); splashes(F, cx.cam, t); fxEnd(F); },
};
const S10b: SceneDef = {
  from: 48.0, to: 50.0, ...inside(RAIN), mk: mk({ wx: "rain", room: "cabin", at: CAB_AT(200), shadowAt: [0, 1, 3], shadowSize: 6, jets: 0 }),
  keys: [...push1(0, 2.0, { pos: [0.18, 1.72, 0.45], look: [-0.05, 0.98, 4.3], fov: 52 }, [-0.2, -0.04, 0.75])],
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.setAt(CAB_AT(landAt(Lb(48), t).x - 12)); k.weather(t, cx.cam); cabin(cx, F, t, { clap: [0.1, 9] }); fxEnd(F); },
};

// S11 IT WON'T STOP (50 - 59)
//   a 50-52.3 Bayu's cockpit: standing on the brakes, sweating, the runway end lights rushing at the window
//   b 52.3-54.5 close on the main gear: tyres spinning on a mirror film of water, spray like a speedboat
//   c 54.5-59 from beside the runway end: the plane slides past the red lights onto the wet grass and stops; no fire
const BA11 = actor(101, [{ t: 0, mood: "nervous", arms: ["rest", "rest"], look: [0, 0.05] }, { t: 0.6, mood: "scared", look: [0.1, 0.1] }, { t: 1.6, mood: "shock", look: [0, 0.05], event: "shockSmall" }]);
const S11a: SceneDef = {
  from: 50.0, to: 52.3, ...inside(RAIN), mk: mk({ wx: "rain", room: "cockpit", at: COCK(560, 2.6), shadowAt: [0, 1, 0], shadowSize: 4, jets: 0 }),
  keys: [...push1(0, 2.3, { pos: [-0.06, 1.34, -0.8], look: [-0.52, 1.1, 0.16], fov: 50 }, [-0.1, -0.03, 0.2])],
  focus: () => [-0.55, 1.2, 0.16],
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.setAt(COCK(landAt(Lb(50), t).x + 17, 2.6)); k.room?.wipe?.(1); k.weather(t, cx.cam, 1); lit(cx.card(0), "in");
    let P = actAt(BA11, t); P = { ...P, body: { ...P.body, lean: -0.12 } }; pilotSeat(cx, F, 0, BAYU, P, PILOT_X[0], both(bayuX, sweatEx(BAYU, t, 1)), 0, 1); jolt(cx.cam, t, 0, 0.004, 13); cx.card(1).setVisible(false); fxEnd(F); },
};
const L11 = Lb(52.3);
const S11b: SceneDef = {
  from: 52.3, to: 54.5, ...RAIN, mk: mk({ wx: "rain", shadowAt: [500, 0, 0], shadowSize: 20, jets: 1 }),
  cInf: 2, keys: track(0, 2.2, (t) => { const s = landAt(L11, t); return { pos: [s.x + 15 - t * 2.6, 1.05 + t * 0.15, -15.5 + t * 1.4], look: [s.x + 0.2, 1.5, -3.2], fov: 38 }; }),
  focus: (t) => { const s = landAt(L11, t); return [s.x + 1.1, 0.55, -2.65]; },
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.weather(t, cx.cam, 1); const j = k.jets[0]; poseJet(j, L11, t); j.lit(1, t); touchFx(F, j, L11, t, 1, 0); splashes(F, cx.cam, t, 50, 22, 7); fxEnd(F); },
};
const L11c = Lb(54.5);
const S11c: SceneDef = {
  from: 54.5, to: 59.0, ...RAIN, mk: mk({ wx: "rain", shadowAt: [740, 0, 10], shadowSize: 40, jets: 1, fireTruck: [760, 0, -90] }),
  keys: track(0, 4.5, (t) => { const s = landAt(L11c, t); return { pos: [748, 3.0, 66], look: [s.x - 6, 2.6, 0], fov: 42 }; }),
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.weather(t, cx.cam, 1); const j = k.jets[0]; const s = poseJet(j, L11c, t); j.lit(1, t);
    const onGrass = s.x > RWY.x1 + 30; if (onGrass) { const sink = Math.min(0.35, (s.x - RWY.x1 - 30) * 0.008); j.pose(s.x, -sink, 0, 0.02, -0.025 * Math.min(1, (s.x - RWY.x1 - 30) / 40), 0.008); }
    if (!onGrass) touchFx(F, j, L11c, t, 1, 0);
    else for (let q = 0; q < 30; q++) { const te = t - q / 30; if (te < 0) break; const se = landAt(L11c, te); if (se.x < RWY.x1 + 30 || se.v < 1) continue; const age = t - te; for (const sd of [-1, 1]) { const r = hash(q * 1.3 + sd); F.mud.add(V(se.x + 1.1 - age * 6, 0.4 + 2.4 * age - 5 * age * age, sd * (2.65 + age * (2 + r * 2))), 0.6 + 1.6 * age, 0.7 * (1 - age)); } }
    if (k.fire) { const u = at(t, 2.4, 4.5); k.fire.position.set(760, 0, -90 + 64 * u); }
    splashes(F, cx.cam, t); fxEnd(F); },
};

// S12 HALF AN HOUR LATER (59 - 66.5)
//   a 59-60.8 on the wet grass: Bayu's passengers in blankets by the fire truck, safe; landing lights in the sky beyond
//   b 60.8-62.6 Hartono's plane slams down; water sheets burst sideways; the tyres press through
//   c 62.6-65 from high behind: her plane stopped with a long runway ahead, Bayu's plane in the grass at the far end
//   d 65-66.5 her cabin: Bu Rina, who scolded before, hugs her child, quiet
const BAYU_STOP = landAt(Lb(0), 200).x;
const S12a: SceneDef = {
  from: 59.0, to: 60.8, ...RAIN, mk: mk({ wx: "rain", shadowAt: [BAYU_STOP - 10, 0, 24], shadowSize: 16, jets: 2, fireTruck: [BAYU_STOP - 18, 0, 18] }),
  keys: [...push1(0, 1.8, { pos: [BAYU_STOP - 30, 1.65, 36], look: [BAYU_STOP - 8, 2.0, 12], fov: 44 }, [2.2, 0, -0.6])],
  focus: () => [BAYU_STOP - 18, 1.2, 26],
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.weather(t, cx.cam, 1); const j = k.jets[0]; j.pose(BAYU_STOP, -0.35, 0, 0.02, -0.025, 0.008); j.lit(0, t, 1);
    const b = k.jets[1]; const xb = -900 + t * 66; b.pose(xb, (RWY.x0 + 300 - xb) * Math.tan(0.052) + 8, 0, 0, 0.04); b.lit(1, t);
    if (k.fire) k.fire.rotation.y = 0.4;
    const G: [CharSpec, number, number, string][] = [[P_CEWEK, -20, 25.5, "#c8a050"], [P_KAKEK, -18.8, 26.6, "#9a6a8a"], [EXTRA[0], -17.4, 25.2, "#6a8aa8"], [BAYU, -15.6, 26.2, ""], [EXTRA[3], -21.6, 27.2, "#c8a050"]];
    G.forEach(([S, dx, z, bl], i) => { const c = cx.card(i); lit(c, "rain"); const P = actAt(actor(110 + i, [{ t: 0, mood: S === BAYU ? "worried" : "worried", arms: S === BAYU ? ["rest", "rest"] : ["hug", "hug"], look: [S === BAYU ? -0.6 : 0.3, 0.2] }]), t);
      put(c, S, P, BAYU_STOP + dx, z, cx, 0, S === BAYU ? both(bayuX, wetEx(S, t)) : both(blanketEx(S, bl), wetEx(S, t))); });
    splashes(F, cx.cam, t); fxEnd(F); },
};
const L12: Land = { td: 0.55, xTd: -420, v: 64, dec: 3.2, firm: 1, z: 0 };
const S12b: SceneDef = {
  from: 60.8, to: 62.6, ...RAIN, mk: mk({ wx: "rain", shadowAt: [-410, 0, 0], shadowSize: 24, jets: 1 }),
  keys: track(0, 1.8, (t) => { const s = landAt(L12, t); return { pos: [-428, 1.1, 27], look: [s.x - 1, 1.7 + s.y, 0], fov: 34 }; }),
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.weather(t, cx.cam, 1); const j = k.jets[0]; poseJet(j, L12, t); j.lit(1, t); touchFx(F, j, L12, t, 1, 2.0); jolt(cx.cam, t, L12.td, 0.03, 8); splashes(F, cx.cam, t); fxEnd(F); },
};
const HARTO_STOP = landAt(L12, 40).x;
const S12c: SceneDef = {
  from: 62.6, to: 65.0, ...RAIN, mk: mk({ wx: "rain", shadowAt: [HARTO_STOP, 0, 0], shadowSize: 30, jets: 2, fireTruck: [BAYU_STOP - 18, 0, 18] }),
  keys: [...move(0, 2.4, [{ pos: [HARTO_STOP - 40, 6, 10], look: [HARTO_STOP + 220, 0, -2], fov: 40 }, { pos: [HARTO_STOP - 70, 22, 6], look: [HARTO_STOP + 240, 0, -2], fov: 38 }])],
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.weather(t, cx.cam, 1); const a = k.jets[0]; a.pose(HARTO_STOP, 0, 0, 0, 0); a.lit(1, t); a.spin(0); const b = k.jets[1]; b.pose(BAYU_STOP, -0.35, 0, 0.02, -0.025, 0.008); b.lit(0, t, 1); splashes(F, cx.cam, t); fxEnd(F); },
};
const S12d: SceneDef = {
  from: 65.0, to: 66.5, ...inside(RAIN), mk: mk({ wx: "rain", room: "cabin", at: CAB_AT(HARTO_STOP), shadowAt: [0, 1, 3], shadowSize: 6, jets: 0 }), fadeAt: dip(1.5, 0, 0.3),
  keys: [...move(0, 1.5, [{ pos: [0.22, 1.36, 0.3], look: [-0.6, 0.95, 1.4], fov: 46 }, { pos: [0.12, 1.3, 0.55], look: [-0.58, 0.95, 1.35], fov: 42 }])],
  focus: () => [-0.46, 1.0, rowZ(0) + 0.03],
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.weather(t, cx.cam); cabin(cx, F, t, { lay: CAB_B, hug: 0, relief: 0 }); fxEnd(F); },
};

// S13 THE MECHANISM (66.5 - 78): a long block of runway cut open on the near side (layers: water film, asphalt,
//   binder, crushed stone, soil); the real airliner rolls along it with the outer wheel of its near main gear running
//   right at the cut, so the water under the tyre is seen in profile (cutaway.ts)
//   a 66.5-69 rain on the water film; pull back from the layers to the whole block in the rain
//   b 69-75 slow motion: the plane rolls in, its tyres RIDE ON a layer of water (a gap under the tyre, a bow wave in
//     front, sheets thrown sideways); the brakes lock at 4.5 s: the wheels stop turning but it keeps sliding
//   d 75-78 a firm touchdown: the tyre punches through the water to the asphalt, a crown of water bursts out
type CutK = K & { cut: Cutaway; sheets: Sheets; beads: Beads };
const ZJ = CUT.zf + 0.12 + 3.0; // the plane's centreline: the outer near wheel (3.0 m out) runs 12 cm behind the cut
const cutMk = mk({ wx: "rain", shadowAt: [-50, 0, 30], shadowSize: 16, jets: 1, puddles: false }, (k) => { const c = k as CutK; c.cut = new Cutaway(k.world); c.sheets = new Sheets(k.root, 12); c.beads = new Beads(k.root, 1200); });
/** the tyre tracks of the whole gear at main-gear x = gx; lift = height of the tyres' lowest point above the asphalt */
const tracks = (gx: number, lift: number, mode: "ride" | "contact" | "none", v: number): Track[] => [
  ...[-3.0, -2.2, 2.2, 3.0].map((dz) => ({ x: gx, z0: ZJ + dz - 0.18, z1: ZJ + dz + 0.18, r: 0.575, lift, mode, v })), { x: gx + 10.96, z0: ZJ - 0.32, z1: ZJ + 0.32, r: 0.38, lift, mode, v }];
/** rain on the film: crowns where drops hit near the camera, a few drops bouncing up */
const rainOnFilm = (k: CutK, cam: THREE.Camera, t: number) => { const F = k.fx, q = Math.floor(t * 14);
  for (let i = 0; i < 90; i++) { const s = q * 97 + i * 5.3, ph = (t * 14) % 1, x = cam.position.x + (hash(s) - 0.5) * 9, z = CUT.zf + 0.05 + hash(s + 1.3) * 6; if (x < CUT.x0 + 4 || x > CUT.x1 - 4) continue;
    F.splash.add(V(x, CUT.top + WATER + 0.01 + ph * 0.03, z), 0.03 + 0.07 * ph, 0.8 * (1 - ph)); if (i % 6 === 0) k.beads.add(V(x, CUT.top + WATER + 0.02 + 0.09 * Math.sin(ph * Math.PI), z), 0.004); } };
/** water thrown by one tyre rolling on the film at speed v (m/s on screen): a curtain to the outside, a smaller one
 *  inside, a rooster tail behind; drops along their torn edges */
const tyreSpray = (k: CutK, x: number, z: number, side: number, v: number, t: number, ride: number, outK = 1) => { const S = k.sheets, B = k.beads, K = Math.min(1, v / 3) * outK;
  if (K <= 0.02) return; const front = V(x + 0.52, CUT.top + 0.01, z + side * 0.2);
  S.add(front, V(0.45, 0, side).normalize(), 0.5 + 1.1 * K, 0.18 + 0.32 * K * (0.7 + 0.3 * ride), 0.7, 0.85 * K, t * 2.2, V(-1, 0, 0), 0.5);
  S.add(V(x - 0.45, CUT.top + 0.01, z), V(-1, 0, side * 0.25).normalize(), 0.7 + 1.4 * K, 0.22 + 0.45 * K, 0.5, 0.6 * K, t * 2.6);
  for (let i = 0; i < Math.round(60 * outK); i++) { const a = ((t * 2.2 + hash(i * 3.7)) % 1), sp = hash(i * 1.3) - 0.5, d = V(0.45, 0, side).normalize().applyAxisAngle(V(0, 1, 0), sp * 0.7), r = (0.5 + 1.1 * K) * (0.7 + 0.5 * a);
    const p = front.clone().addScaledVector(d, r).add(V(-0.5 * a * a * r, (0.18 + 0.32 * K) * Math.sin(Math.min(1, a * 1.1) * Math.PI * 0.82) + 0.05 * hash(i), 0)); B.add(p, 0.004 + 0.008 * hash(i * 5.1), d.clone().multiplyScalar(2).add(V(0, 1 - 2 * a, 0))); } };
const S13a: SceneDef = {
  from: 66.5, to: 69.0, ...RAIN, cInf: 2.2, dens: 0.0036, mk: cutMk,
  keys: [...move(0, 2.5, [{ pos: [-52.3, 0.62, CUT.zf - 1.5], look: [-52.7, 0.42, CUT.zf + 0.3], fov: 40 }, { pos: [-55.5, 1.25, CUT.zf - 4.2], look: [-52.5, 0.55, CUT.zf + 1.2], fov: 42 }], (x) => x * x * (3 - 2 * x))],
  focus: (t) => [-52.6 - t * 0.5, CUT.top, CUT.zf + 0.1],
  act: (cx) => { const { t } = cx, k = K_(cx) as CutK, F = k.fx; fxBegin(F); k.sheets.begin(); k.beads.begin(); k.weather(t, cx.cam, 1); k.cut.at(t, []); rainOnFilm(k, cx.cam, t); k.sheets.end(); k.beads.end(); fxEnd(F); },
};
/** S13b gear x: rolls in at 3.4 m/s (slow motion), brakes lock at 4.5 s and it slides on, slowing a little */
const gx13 = (t: number) => -66 + 3.4 * Math.min(t, 4.5) + (t > 4.5 ? 3.4 * (t - 4.5) - 0.35 * (t - 4.5) ** 2 : 0);
const S13b: SceneDef = {
  from: 69.0, to: 75.0, ...RAIN, cInf: 2.2, dens: 0.0036, mk: cutMk,
  keys: track(0, 6.0, (t) => { const x = gx13(t), u = at(t, 0.3, 3.6); return { pos: [x + lerp(9.5, 2.6, u), lerp(1.05, 0.86, u), CUT.zf - lerp(11.5, 3.7, u)], look: [x + lerp(0.6, 0.2, u), lerp(1.35, 0.7, u), CUT.zf + lerp(2.6, 0.1, u)], fov: lerp(42, 34, u) }; }),
  focus: (t) => [gx13(t), CUT.top + 0.3, CUT.zf],
  act: (cx) => { const { t } = cx, k = K_(cx) as CutK, F = k.fx; fxBegin(F); k.sheets.begin(); k.beads.begin(); k.weather(t, cx.cam, 1);
    const x = gx13(t), v = t < 4.5 ? 3.4 : Math.max(0, 3.4 - 0.7 * (t - 4.5)), lift = 0.02 + 0.003 * Math.sin(t * 11), j = k.jets[0];
    j.pose(x, CUT.top + lift, ZJ, 0, 0.004 * Math.sin(t * 1.7), 0); j.lit(1, t); j.spin(t < 4.5 ? x + 66 : 3.4 * 4.5, t < 4.5 ? x + 66 : 3.4 * 4.5);
    k.cut.at(t, tracks(x, lift, "ride", v)); for (const dz of [-3.0, -2.2]) tyreSpray(k, x, ZJ + dz, dz < -2.5 ? -1 : 1, v, t, 1, dz < -2.5 ? 0.3 : 1); tyreSpray(k, x + 10.96, ZJ - 0.2, -1, v * 0.6, t, 1);
    for (let i = 0; i < 16; i++) { const a = (t * 1.2 + hash(i)) % 1; F.spray.add(V(x - 0.8 - a * 2.5, CUT.top + 0.2 + a * 0.9, ZJ - 3.0 - 0.3 - a * 1.2), 0.3 + a * 1.1, 0.35 * (1 - a) * Math.min(1, v / 3)); }
    rainOnFilm(k, cx.cam, t); k.sheets.end(); k.beads.end(); fxEnd(F); },
};
/** S13d: the firm one. Touchdown at 0.55 s at x -55.5; it rolls on, braking, in contact with the asphalt */
const TD13 = 0.55, gxD = (t: number) => -57.4 + 3.2 * Math.min(t, TD13) + (t > TD13 ? 3.2 * (t - TD13) - 0.45 * (t - TD13) ** 2 : 0);
const S13d: SceneDef = {
  from: 75.0, to: 78.0, ...RAIN, cInf: 2.2, dens: 0.0036, mk: cutMk, fadeAt: dip(3, 0, 0.3),
  keys: track(0, 3.0, (t) => { const x = gxD(t) - 0.15 * Math.min(1, t); return { pos: [x + 2.9, 1.02, CUT.zf - 4.1], look: [x + 0.1, 0.78, CUT.zf + 0.2], fov: 36 }; }),
  focus: () => [gxD(TD13), CUT.top + 0.25, CUT.zf],
  act: (cx) => { const { t } = cx, k = K_(cx) as CutK, F = k.fx; fxBegin(F); k.sheets.begin(); k.beads.begin(); k.weather(t, cx.cam, 1);
    const x = gxD(t), a = t - TD13, drop = t < TD13 ? (1 - t / TD13) : 0, sq = a > 0 ? 0.035 * Math.exp(-a * 5) * Math.cos(a * 20) + 0.01 : 0, y = CUT.top + (t < TD13 ? WATER + 0.42 * drop * drop : -sq), v = t < TD13 ? 3.2 : Math.max(0, 3.2 - 0.9 * a), j = k.jets[0];
    j.pose(x, y, ZJ, 0, 0.02 * drop - (a > 0 ? 0.006 * Math.exp(-a * 4) * Math.sin(a * 14) : 0), 0); j.lit(1, t); j.spin(t < TD13 ? 0 : x - gxD(TD13), 0);
    k.cut.at(t, tracks(x, t < TD13 ? 9 : -sq, t < TD13 ? "none" : "contact", v));
    if (a > 0) { const K = Math.min(1, 1.15 * Math.exp(-a * 1.1)), o = V(gxD(TD13), CUT.top + 0.01, ZJ - 3.0 - 0.17), oi = V(gxD(TD13), CUT.top + 0.01, ZJ - 2.2 + 0.17);
      // the crown: curtains burst out both sides of the tyre (the near one comes at the camera), a lower one ahead
      k.sheets.add(o, V(0.15, 0, -1).normalize(), 0.3 + 1.5 * Math.sqrt(a), 0.25 + 0.65 * Math.sqrt(Math.min(a, 0.6)) - 0.5 * Math.max(0, a - 0.6), 1.5, 0.85 * K, a * 1.8 + 0.2, V(1, 0, 0), -0.2);
      k.sheets.add(oi, V(0.15, 0, 1).normalize(), 0.3 + 1.8 * Math.sqrt(a), 0.2 + 0.6 * Math.sqrt(Math.min(a, 0.6)), 1.3, 0.8 * K, a * 1.8 + 0.5);
      k.sheets.add(V(x + 0.55, CUT.top + 0.01, ZJ - 2.6), V(1, 0, 0), 0.4 + 1.2 * Math.sqrt(a), 0.12 + 0.3 * Math.sqrt(Math.min(a, 0.5)), 1.1, 0.7 * K, a * 2 + 0.1);
      for (let i = 0; i < 520; i++) { const r1 = hash(i * 1.37), r2 = hash(i * 2.91), r3 = hash(i * 4.13), side = i % 3 === 0 ? 1 : -1, ang = (r1 - 0.5) * 2.6, sp = 1.6 + 3.4 * r2;
        const vel = V(Math.sin(ang) * sp * 0.6 + 0.4, 1.2 + 3.2 * r3, side * Math.cos(ang) * sp), p0 = (side < 0 ? o : oi).clone().add(V((r2 - 0.5) * 0.7, 0, 0)), aa = a - r3 * 0.12; if (aa < 0) continue;
        const p = p0.clone().addScaledVector(vel, aa).add(V(0, -4.9 * aa * aa, 0)); if (p.y < CUT.top) continue; k.beads.add(p, 0.004 + 0.01 * r1 * r1, vel.clone().add(V(0, -9.8 * aa, 0))); }
      for (let i = 0; i < 26; i++) { const r = hash(i * 7.7), u = Math.min(1, a / 1.6); F.spray.add(o.clone().add(V((r - 0.5) * 1.6, 0.2 + 0.8 * u * hash(i * 2), -0.3 - 2.2 * u * hash(i * 3))), 0.3 + 1.3 * u, 0.45 * (1 - u)); }
      if (a > 0.6) for (const dz of [-3.0, -2.2]) tyreSpray(k, x, ZJ + dz, dz < -2.5 ? -1 : 1, v * 0.8, t, 0, dz < -2.5 ? 0.3 : 1); }
    jolt(cx.cam, t, TD13, 0.016, 9); rainOnFilm(k, cx.cam, t); k.sheets.end(); k.beads.end(); fxEnd(F); },
};

// S14 CLOSE (78 - 83): outside the cockpit in the rain: drops on the windscreen, the wipers sweep, Hartono stares ahead
//   with a flat face beside Nadia; a slow push in, then fade
const SA14 = actor(121, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [0, 0.02] }]);
const DI14 = actor(122, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.6, 0] }, { t: 2.6, mood: "surprised", look: [-0.7, 0.05] }, { t: 3.4, mood: "neutral", look: [0, 0.05] }]);
const S14: SceneDef = {
  from: 78.0, to: 83.0, ...RAIN, cInf: 2.5, mk: mk({ wx: "rain", room: "cockpit", at: COCK(HARTO_STOP + 20, 2.4), shadowAt: [0, 1, 0], shadowSize: 5, jets: 0 }), fadeAt: dip(5, 0.3, 0.8),
  keys: [...move(0, 5, [{ pos: [0.05, 1.36, -3.7], look: [0.0, 1.46, 0.15], fov: 40 }, { pos: [0.03, 1.38, -3.15], look: [0.0, 1.46, 0.15], fov: 40 }], (x) => x)],
  focus: () => [0, 1.3, 0.1],
  act: (cx) => { const { t } = cx, k = K_(cx), F = k.fx; fxBegin(F); k.room?.wipe?.(1); k.weather(t, cx.cam, 1); lit(cx.card(0), "in"); lit(cx.card(1), "in");
    pilotSeat(cx, F, 0, HARTO, actAt(SA14, t), PILOT_X[0], hartoX, 0, 0, 0.2); pilotSeat(cx, F, 1, NADIA, actAt(DI14, t), PILOT_X[1], nadiaX, 2, 0, 0.2);
    // rain hitting the whole nose, not only the glass: little crowns and bounces all over the painted skin
    const rg = k.room?.g; if (rg) { rg.updateMatrixWorld(); k.root.updateMatrixWorld(); const inv = k.root.matrixWorld.clone().invert();
      for (let i = 0; i < 70; i++) { const per = 0.35 + hash(i * 3.1) * 0.3, ph = ((t + hash(i * 7.3) * per) % per) / per, sl = Math.floor((t + hash(i * 7.3) * per) / per), u = 0.6 + hash(i * 1.7 + sl * 5.1) * 0.3, v = 0.32 + hash(i * 2.3 + sl * 3.7) * 0.38;
        if (u > 0.655 && u < 0.845 && v > 0.53 && v < 0.65) continue; const p = spherePt(u, v, 0.012 + 0.03 * Math.sin(ph * Math.PI) * (i % 3 === 0 ? 1 : 0.2)).applyMatrix4(rg.matrixWorld).applyMatrix4(inv);
        F.splash.add(p, 0.012 + 0.05 * ph, 0.85 * (1 - ph)); } }
    fxEnd(F); },
};

export const PILOT_SCENES: SceneDef[] = [S1a, S1b, S2, S3a, S3b, S3c, S3d, S4a, S4b, S4c, S5, S6, S7a, S7b, S8a, S8b, S8c, S9a, S9b, S10a, S10b, S11a, S11b, S11c, S12a, S12b, S12c, S12d, S13a, S13b, S13d, S14];
export const PILOT_FRAMES = Math.round(83 * FPS);
void handWorld; void lerp; void P_IBU; void STAFF;
export const PilotFilm: React.FC = () => {
  const [ok, setOk] = React.useState(hasModels()), [h] = React.useState(() => (hasModels() ? null : delayRender("pilot models", { timeoutInMilliseconds: 240000 })));
  React.useEffect(() => { if (!ok) loadModels().then(() => { setOk(true); if (h !== null) continueRender(h); }); }, [ok, h]);
  return ok ? <Reel scenes={PILOT_SCENES} /> : null;
};

// "Gigi Rendah di KM 100" (~118.8 s): docs/scripts/cipularang-naskah-v2.md, voice public/cipularang/voice/voice_1.10x.wav.
// Reference study: docs/style-references/frame-by-frame-WSPEK0vsTig.md and section O of frame-by-frame-e9NoHjAXYIY.md.
// Rules:
// - No on-screen captions here (a separate Captions comp goes over the render). Text only where it lives in the world.
// - 3D world, 2D card people. Darto's face stays flat all film (no knowing smile).
// - Palette per act: blue day (setup), dawn depot, hot Jakarta dock, magenta dusk (the race), blue hour (the stop),
//   navy studio (mechanism), cold fog (KM 97), golden morning (ending), then a cut to black.
// - Every shot moves with purpose and settles; impacts get 1-2 frame flashes; 2D effects (rings, bursts, speed
//   lines, smell lines) sit over the 3D. Everything is a pure function of the frame number.
import React from "react";
import * as THREE from "three";
import { continueRender, delayRender } from "remotion";
import { actAt, FPS, kick, hash, MoodName, ArmName, Beat } from "../../lib/acting";
import { Pose, CharSpec, Limb } from "../../lib/toon2";
import { SU, ToonCard } from "../../lib/toonCard";
import { Reel, SceneDef, SetLike, Ctx, V3, withBlur } from "../../lib/scene";
import { burst } from "../kopi/fx";
import { canvasTex } from "../ketindihan2/sets";
import { NOINK } from "../bridge/ink";
import { loadModels, hasModels, mdl } from "./models";
import { Tol, TolOpts, kmS, LANE_L, LANE_R, ESC, EDGE, escFrame, escAbs, std, shad, glow } from "./road";
import { Truck, TruckOpts, DARTO_T, RUDI_T, OTHER_T, DRIVER, PASSENGER, LEVER_P, EXH_SW, CW, BELT, CAB_F } from "./truck";
import { Depot, DOCK_Z, DOCK_H, WARUNG, W_TABLE } from "./depot";
import { MechSet, arrow } from "./mech";
import { DARTO, RUDI, MOCK, BOS, SARI, KULI, towelEx, shadesEx, pickEx, vestEx, shockEx, sweatEx, smellEx, ringEx, earHandEx, both, Ex, headAt } from "./cast";
import { FX, addFx, fxBegin, fxEnd, roar, stream, reachArm, placeLeg, speedLines, wash, vignette, cart, playCow, Cart, span } from "./kit";
import { V, at, lerp, say, actor, put, reach, cardPt, walk } from "../ladakh/rig";

// ---------------- looks (one palette per act) ----------------
type G3 = [V3, V3, number];
type Look = Pick<SceneDef, "fog" | "dens" | "bg" | "cInf" | "env" | "exposure" | "bloom" | "sat" | "contrast" | "grade" | "near" | "far" | "night" | "ao" | "cardPull">;
const RD = { near: 0.06, far: 9000, cInf: 3 };
const DAY: Look = { ...RD, fog: "#b4c8de", dens: 0.00034, bg: "#9cc4ec", env: 0.42, exposure: 0.0, bloom: 0.5, sat: 0.18, contrast: 0.18, grade: [[0.42, 0.48, 0.62], [0.64, 0.56, 0.44], 0.24] as G3 };
const DAWN: Look = { ...RD, fog: "#9a849c", dens: 0.0005, bg: "#6a5a80", env: 0.3, exposure: 0.03, bloom: 0.75, sat: 0.18, contrast: 0.18, grade: [[0.4, 0.42, 0.64], [0.72, 0.54, 0.46], 0.3] as G3 };
const HOT: Look = { ...RD, fog: "#c8d6e4", dens: 0.0004, bg: "#a8cdf0", env: 0.45, exposure: 0.02, bloom: 0.55, sat: 0.2, contrast: 0.2, grade: [[0.44, 0.48, 0.6], [0.68, 0.56, 0.42], 0.26] as G3 };
const DUSK: Look = { ...RD, fog: "#a66a82", dens: 0.00042, bg: "#5a3f8a", env: 0.26, exposure: 0.0, bloom: 0.85, sat: 0.22, contrast: 0.2, grade: [[0.42, 0.36, 0.64], [0.76, 0.5, 0.42], 0.34] as G3 };
const LATE: Look = { ...DUSK, fog: "#6a4a72", dens: 0.0005, exposure: -0.05, bloom: 0.95, sat: 0.2, grade: [[0.36, 0.34, 0.66], [0.74, 0.46, 0.44], 0.38] as G3 };
const BLUE: Look = { ...DUSK, fog: "#3a3a66", dens: 0.0006, bg: "#2a2a5a", exposure: -0.08, bloom: 1.0, sat: 0.16, contrast: 0.22, grade: [[0.34, 0.38, 0.7], [0.7, 0.52, 0.46], 0.4] as G3 };
const STUDIO: Look = { near: 0.04, far: 300, cInf: 2.5, fog: "#0c1428", dens: 0.004, bg: "#0c1428", env: 0.22, exposure: 0.0, bloom: 0.95, sat: 0.16, contrast: 0.2, grade: [[0.36, 0.42, 0.66], [0.72, 0.54, 0.4], 0.3] as G3 };
const FOGL: Look = { ...RD, fog: "#4c6472", dens: 0.016, bg: "#4a6270", env: 0.2, exposure: 0.0, bloom: 0.9, sat: 0.05, contrast: 0.2, night: true, grade: [[0.36, 0.44, 0.58], [0.56, 0.6, 0.62], 0.34] as G3 };
const MORN: Look = { ...RD, fog: "#e6d6be", dens: 0.00045, bg: "#c4e0f4", env: 0.45, exposure: 0.03, bloom: 0.7, sat: 0.2, contrast: 0.18, grade: [[0.46, 0.48, 0.6], [0.74, 0.58, 0.4], 0.32] as G3 };
const CAB = (L: Look, pull = 0.32): Look => ({ ...L, near: 0.02, cInf: 1.6, cardPull: pull });

// ---------------- small helpers ----------------
const FOC = V(0, 0, 0);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeIO = (u: number) => { const x = clamp01(u); return x * x * (3 - 2 * x); };
const easeO = (u: number) => 1 - (1 - clamp01(u)) ** 3;
const lv = (a: THREE.Vector3, b: THREE.Vector3, u: number) => a.clone().lerp(b, u);
/** the camera of this frame (scenes steer it themselves; keys are only a placeholder) */
const setCam = (cx: Ctx, pos: THREE.Vector3, look: THREE.Vector3, fov: number, focus?: THREE.Vector3) => { const c = cx.cam; c.position.copy(pos); c.up.set(0, 1, 0); c.lookAt(look); c.fov = fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); FOC.copy(focus ?? look); };
/** shake the view after t0 (radians), decaying */
const jolt = (cam: THREE.Camera, t: number, t0: number, amp: number, f = 9) => { const a = t - t0; if (a < 0 || a > 1.4) return; const k = amp * Math.exp(-a * 4.5); cam.rotateX(k * Math.sin(a * f * 6.3)); cam.rotateZ(k * 0.6 * Math.sin(a * f * 4.7 + 1)); cam.updateMatrixWorld(); };
/** constant road rumble (tiny, deterministic) */
const rumble = (cam: THREE.Camera, t: number, k: number) => { if (k <= 0) return; cam.rotateX(k * 0.0016 * (Math.sin(t * 23) + 0.6 * Math.sin(t * 37 + 1))); cam.rotateZ(k * 0.0012 * Math.sin(t * 29 + 2)); cam.updateMatrixWorld(); };
const PH: SceneDef["keys"] = [{ t: 0, pos: [0, 5, 10], look: [0, 0, 0], fov: 40 }, { t: 999, pos: [0, 5, 10], look: [0, 0, 0], fov: 40 }];
type Act = (cx: Ctx, k: any, t: number) => void; // eslint-disable-line @typescript-eslint/no-explicit-any
const sc = (from: number, to: number, L: Look, mk: () => SetLike, act: Act, o: Partial<SceneDef> = {}): SceneDef => ({ from, to, ...L, mk, keys: PH, focus: () => FOC.toArray() as V3,
  act: (cx) => { const k = cx.set as unknown as { fx?: FX }; if (k.fx) fxBegin(k.fx); act(cx, k, cx.t); if (k.fx) fxEnd(k.fx); }, ...o });

// ---------------- cards ----------------
type LitMode = "day" | "dusk" | "night" | "cab" | "morn" | "studio" | "fog";
const lit = (c: ToonCard, m: LitMode) => { const s: Record<LitMode, [number, string, string]> = { day: [0.42, "255,236,206", "60,80,150"], dusk: [0.6, "255,186,150", "70,40,110"], night: [0.85, "170,190,255", "18,22,60"],
  cab: [0.5, "255,222,190", "60,60,120"], morn: [0.42, "255,226,180", "70,90,150"], studio: [0.6, "190,210,255", "20,24,60"], fog: [0.8, "200,220,235", "20,30,50"] }; const [sh, l, d] = s[m]; c.shade = sh; c.liftCol = l; c.shadeCol = d; };
const SIT: [Limb, Limb] = [{ a: [-16, 22], b: [-10, -150] }, { a: [16, 22], b: [10, -150] }];
const seated = (P: Pose): Pose => ({ ...P, legs: SIT });
const tame = (P: Pose): Pose => ({ ...P, head: { ...P.head, sx: Math.min(P.head.sx, 1.04), sy: Math.min(P.head.sy, 1.06), dy: Math.max(P.head.dy, -6) } });
/** cut the drawing off below canvas row `row` (a body inside a window: only what is above the sill shows) */
const crop = (row: number): Ex => (g) => { g.save(); g.globalCompositeOperation = "destination-out"; g.fillRect(0, row, 600, 1000); g.restore(); };
const rowAt = (sillY: number, cardY: number) => 975 - (sillY - cardY) / SU;
const beats = (seed: number, b: Beat[], words: ReturnType<typeof say> = []) => actor(seed, b, words);
const DX = towelEx(DARTO), RX = both(shadesEx(RUDI), pickEx(RUDI));
const CRATE_H = 0.62; // the wooden crate Rudi sits on (checked in stills)
/** a character on the driver's seat of truck T (card faces the camera); hands to world points (null = their pose) */
const SEAT_DROP = 0.12;
const inCab = (cx: Ctx, i: number, T: Truck, S: CharSpec, P0: Pose, ex: Ex | undefined, m: LitMode, hands: [THREE.Vector3 | null, THREE.Vector3 | null] = [null, null], seat: V3 = DRIVER) => {
  const c = cx.card(i); lit(c, m); const sp = T.w([seat[0], seat[2] - SEAT_DROP - S.legLen * SU, seat[1] + 0.06]); let P = tame(seated(P0));
  if (hands[0]) P = reach(c, S, P, 0, hands[0], sp.x, sp.z, cx, sp.y, ex); if (hands[1]) P = reach(c, S, P, 1, hands[1], sp.x, sp.z, cx, sp.y, ex);
  if (!hands[0] && !hands[1]) put(c, S, P, sp.x, sp.z, cx, sp.y, ex); c.contact.visible = false; return c; };
/** a character standing at a world point (y = ground there) */
const stand = (cx: Ctx, i: number, S: CharSpec, P: Pose, p: THREE.Vector3, ex: Ex | undefined, m: LitMode, contact = false) => { const c = cx.card(i); lit(c, m); put(c, S, tame(P), p.x, p.z, cx, p.y, ex); c.contact.visible = contact; return c; };
const hideCards = (cx: Ctx, ...ids: number[]) => ids.forEach((i) => cx.card(i).setVisible(false));

// ---------------- sets ----------------
type RK = Tol & { A: Truck; B: Truck; C: Truck; fx: FX; fill: THREE.PointLight; bus?: THREE.Object3D; pick?: THREE.Object3D; cart?: Cart; xtra?: THREE.Object3D[] };
const road = (o: TolOpts, who: string, extra?: (k: RK) => void, ops: Partial<Record<"A" | "B" | "C", Partial<TruckOpts>>> = {}) => () => { const k = new Tol(o) as RK;
  const mkT = (base: TruckOpts, w: "A" | "B" | "C") => { const t = new Truck({ ...base, ...(ops[w] ?? {}) }); t.g.visible = false; k.root.add(t.g); return t; };
  if (who.includes("A")) k.A = mkT(DARTO_T, "A"); if (who.includes("B")) k.B = mkT(RUDI_T, "B"); if (who.includes("C")) k.C = mkT({ ...OTHER_T, interior: false }, "C");
  k.fx = addFx(k.root); k.fill = new THREE.PointLight("#fff0dc", 0, 6, 2); k.root.add(k.fill); extra?.(k); return k as unknown as SetLike; };
type DOpts = { head?: boolean; brake?: number; marks?: boolean; heat?: number; steer?: number; flat?: boolean; shadow?: boolean };
/** put truck T on the road at (s, d), wheels rolled by s, lights */
const drive = (k: RK, T: Truck, s: number, d: number, o: DOpts = {}) => { T.g.visible = true; k.place(T.g, s, d); if (o.flat) { T.g.rotation.x = 0; T.g.updateMatrixWorld(true); }
  T.roll(s, o.steer ?? 0); T.lights(o.head ?? false, o.brake ?? 0, o.marks ?? false); T.heat(o.heat ?? 0); if (o.shadow !== false) k.shadowAt(k.at(s - 2, d)); };
type CabO = { kmh: number; rpm: number; exh?: boolean; gear?: [keyof typeof GEARS_N, keyof typeof GEARS_N, number, number?]; press?: number; flip?: number; turn?: number; swing?: number; vib?: number; light?: number };
const GEARS_N = { N: 0, LOW: 1, HIGH: 2 };
const cabSet = (T: Truck, t: number, o: CabO) => { T.dash(o.kmh, o.rpm, o.exh ?? false, t); const g = o.gear ?? ["LOW", "LOW", 1]; T.gear(g[0], g[1], g[2], g[3] ?? 0); T.press(o.press ?? 0); T.flip(o.flip ?? (o.exh ? 1 : 0)); T.turn(o.turn ?? 0);
  T.life(t, o.swing ?? 0, o.vib ?? 0.3); T.cabLight.intensity = 0.6 * (o.light ?? 0); T.swheel.visible = true; const col = T.g.getObjectByName("column"); if (col) col.visible = true; };
const camRoad = (cx: Ctx, k: RK, p: [number, number, number], l: [number, number, number], fov: number, focus?: THREE.Vector3) => { const h = Math.max(p[2], k.gy(p[0], p[1]) - k.at(p[0], p[1]).y + 0.7); setCam(cx, k.at(p[0], p[1], h), k.at(l[0], l[1], l[2]), fov, focus); };
const camT = (cx: Ctx, T: Truck, p: V3, l: V3, fov: number, focus?: V3) => setCam(cx, T.w(p), T.w(l), fov, focus ? T.w(focus) : undefined);
/** a light near the camera so cab interiors read (cards are self-lit; the 3D needs a fill) */
const fillAt = (k: RK, p: THREE.Vector3, I: number, col = "#fff0dc") => { k.fill.position.copy(p); k.fill.intensity = I; k.fill.color.set(col); };

// pickup + bus helpers (models face: pickup -z, bus +z)
const PICK_WIN = { x: 0.96, y: 1.22, z: -0.25 }; // the pickup's driver window (right side): sill height, centre
const addPick = (k: RK) => { const p = mdl("pickup"); p.visible = false; k.root.add(p); k.pick = p; };
const addBus = (k: RK) => { const b = new THREE.Group(); const m = mdl("bus"); m.rotation.y = Math.PI; b.add(m); b.visible = false; k.root.add(b); k.bus = b; };
const placeV = (k: RK, o: THREE.Object3D, s: number, d: number) => { o.visible = true; k.place(o, s, d); };
const busFront = (k: RK, s: number, d: number, side: number) => k.at(s - 6.0, d + side * 1.0, 1.0);

// ---------------- the voice lines (lip flaps over the narrator's quotes) ----------------
// times are scene-local (seconds from the scene's start)

// ======================================================================================
// ACT 1 (blue day): Darto's routine
// ======================================================================================
const S100 = kmS(100);
// A1 0 - 2.62 "Tiap mendekati KM 100 Tol Cipularang": crane down onto the KM 100 sign, Darto's truck crawling up to it
const A1 = sc(0, 2.62, DAY, road({ s: S100 - 60, look: "day", km: [100], warn: true, from: -400, to: 700 }, "A"), (cx, k: RK, t) => {
  const s = -95 + 16.7 * t; drive(k, k.A, s, LANE_L, { head: true });
  const u = easeIO(t / 2.62); camRoad(cx, k, [lerp(-22, -31, u), lerp(-25, -21.2, u), lerp(15, 2.1, u)], [lerp(-130, -58, u), lerp(-10, -13.5, u), lerp(0, 2.3, u)], lerp(42, 36, u), k.at(-40, -18.3, 2.2));
  rumble(cx.cam, t, 0.2); });

// A2 2.62 - 4.6 "Pak Darto memperlambat truknya": his flat face, both hands on the wheel, the road sliding past his window
const DA2 = beats(1, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.75, 0.05] }, { t: 1.2, mood: "neutral", look: [-0.85, 0.08] }]);
const A2 = sc(2.62, 4.6, CAB(DAY), road({ s: S100 + 30, look: "day", from: -200, to: 600 }, "A"), (cx, k: RK, t) => {
  const s = 10 + lerp(17, 15, clamp01(t / 2)) * t; drive(k, k.A, s, LANE_L, { flat: true }); cabSet(k.A, t, { kmh: 62 - 3 * t, rpm: 1500, exh: false, gear: ["HIGH", "HIGH", 1], light: 1.2 });
  const u = easeO(t / 2); camT(cx, k.A, [-0.9 + 0.08 * u, 2.68, -4.7 - 0.04 * u], [0.46, 2.48, -4.25], lerp(48, 44, u), FACE); rumble(cx.cam, t, 0.5); fillCab(k, k.A);
  inCab(cx, 0, k.A, DARTO, actAt(DA2, t), DX, "cab", [k.A.grip(-0.95), k.A.grip(0.95)]); });

// A3 4.6 - 5.95 "Masuk gigi rendah": hand on the knob, HIGH -> N -> LOW, a clunk
/** the passenger-seat medium: the driver's face, both hands, the lever and the windscreen in one readable frame.
 *  The character's own card hand leaves the wheel, takes the knob and (optionally) lets go again. */
const FL = (dx = 0, fov = 48): [V3, V3, number] => [[-0.86 + dx, 2.64, -4.72], [0.36, 2.34, -4.32], fov];
const PASS: [V3, V3, number] = [[-0.95, 2.6, -4.48], [0.38, 2.42, -4.32], 46]; const FACE: V3 = [0.56, 2.66, -4.16]; // PASS (lever shots): a little to the side, so the arm to the knob clears the body
/** the cab fill sits low by the camera (a light near the headliner burns it white) */
const fillCab = (k: RK, T: Truck, I = 1.3, col?: string) => fillAt(k, T.w([-0.45, 2.38, -4.66]), I, col);
type GearN = keyof typeof GEARS_N;
type Who = { S: CharSpec; P: Pose; ex?: Ex; m: LitMode };
const leverShot = (T: Truck, cx: Ctx, k: RK, t: number, o: { a: GearN; b: GearN; c?: GearN; t1: number; t2: number; t3?: number; t4?: number; who: Who; rattle?: number; kmh: number; rpm: number; exh?: boolean; cam?: [V3, V3, number]; cap?: number; grab?: number; off?: number; light?: number; vib?: number }) => {
  let g: [GearN, GearN, number, number?] = [o.a, o.a, 1, o.rattle ?? 0];
  if (t > o.t1) g = [o.a, o.b, Math.min(o.cap ?? 1, easeIO((t - o.t1) / (o.t2 - o.t1))), o.rattle ?? 0];
  if (o.c && o.t3 !== undefined && o.t4 !== undefined && t > o.t3) g = [o.b, o.c, easeIO((t - o.t3) / (o.t4 - o.t3)), o.rattle ?? 0];
  cabSet(T, t, { kmh: o.kmh, rpm: o.rpm, exh: o.exh, gear: g, light: o.light ?? 1.4, vib: o.vib ?? 0.4 });
  const cm = o.cam ?? PASS; camT(cx, T, cm[0], cm[1], cm[2], FACE);
  const on = easeIO((t - (o.grab ?? o.t1 - 0.3)) / 0.22) * (1 - easeIO((t - (o.off ?? 99)) / 0.22));
  inCab(cx, 0, T, o.who.S, o.who.P, o.who.ex, o.who.m, [lv(T.grip(-0.95), T.knob().add(V(0, 0.05, 0)), on), T.grip(0.95)]);
  fillAt(k, T.w([0.62, 1.95, -4.7]), 2.2, "#ffe6c8"); }; // lights the driver's door below the belt: the dark card arm reads against it
/** insert on one dial (speedometer or rev counter). The steering wheel's hub sits in the line of sight, so it is hidden
 *  for the insert (cabSet shows it again in every other shot). */
const DIAL = { km: [0.43, 2.186, -4.966] as V3, rpm: [0.69, 2.186, -4.966] as V3 };
const dialCam = (cx: Ctx, T: Truck, which: "km" | "rpm", zoom = 0, drift = 0) => { T.swheel.visible = false; const col = T.g.getObjectByName("column"); if (col) col.visible = false; const c = DIAL[which], d = 0.55 - 0.1 * zoom, cl: V3 = [c[0], c[1] + 0.02, c[2]];
  camT(cx, T, [c[0] + 0.01 + drift * 0.02, c[1] + 0.315 * d + 0.02, c[2] + 0.949 * d], cl, 56 - 8 * zoom, cl); hideCards(cx, 0); };
const DA3 = beats(31, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.75, 0.05] }, { t: 0.7, mood: "neutral", look: [-0.8, 0.06] }]);
const A3 = sc(4.6, 5.95, CAB(DAY), road({ s: S100 + 70, look: "day", from: -200, to: 600 }, "A"), (cx, k: RK, t) => {
  const s = 40 + 15 * t; drive(k, k.A, s, LANE_L, { flat: true }); const rpm = t < 1.0 ? 1400 : lerp(1400, 2250, easeO((t - 1.0) / 0.35));
  leverShot(k.A, cx, k, t, { a: "HIGH", b: "N", c: "LOW", t1: 0.3, t2: 0.5, t3: 0.64, t4: 0.98, grab: 0.02, off: 1.08, who: { S: DARTO, P: actAt(DA3, t), ex: DX, m: "cab" }, kmh: 58, rpm,
    cam: [[lerp(-0.98, -0.94, easeIO(t / 1.35)), 2.6, lerp(-4.48, -4.6, easeIO((t - 0.55) / 0.45))], [lerp(0.38, 0.45, easeIO((t - 0.55) / 0.45)), lerp(2.41, 2.37, easeIO((t - 0.55) / 0.45)), lerp(-4.32, -4.46, easeIO((t - 0.55) / 0.45))], lerp(46, 54, easeIO((t - 0.55) / 0.45))] });
  jolt(cx.cam, t, 0.98, 0.012); if (t > 0.98 && t < 1.05) k.fx.star.add(k.A.knob(), 0.18, 1 - (t - 0.98) / 0.07); rumble(cx.cam, t, 0.4); });

// A4 5.95 - 7.45 "nyalakan rem gas buang": the toggle flips, EXH lamp lights, the rev needle climbs
const A4 = sc(5.95, 7.45, DAY, road({ s: S100 + 95, look: "day", from: -200, to: 600 }, "A"), (cx, k: RK, t) => {
  const s = 60 + 15 * t; drive(k, k.A, s, LANE_L, { head: true }); const on = t > 0.45; const rpm = on ? lerp(2250, 2400, easeO((t - 0.45) / 0.5)) : 2250;
  cabSet(k.A, t, { kmh: 56, rpm, exh: on, gear: ["LOW", "LOW", 1], vib: on ? 1 : 0.4 });
  const tip: V3 = [Truck.EXH[0], Truck.EXH[1] + 0.25, Truck.EXH[2]], u = easeIO(t / 1.5), tw = k.A.w(tip);
  camT(cx, k.A, [lerp(3.3, 3.0, u), lerp(2.9, 3.1, u), lerp(-0.2, -0.9, u)], [tip[0] - 0.3, tip[1] - 0.4, tip[2] - 0.5], lerp(44, 40, u), tip);
  if (on) { roar(k.fx, k.A.w([Truck.EXH[0], Truck.EXH[1] + 0.05, Truck.EXH[2]]), t - 0.45, 1, 0.6, 4, 0.6); stream(k.fx.dark, () => tw.clone(), t, 1, { rate: 30, life: 0.9, size: 0.32, rise: 1.0, t0: 0.45, grow: 2.4, wind: k.frame(s, 0).T.clone().multiplyScalar(-4) }); jolt(cx.cam, t, 0.45, 0.01); }
  rumble(cx.cam, t, on ? 0.8 : 0.3); });

// A5 7.45 - 9.75 "lalu merayap di lajur paling kiri": crane up, the truck crawls in the left lane, a bus and a pickup zip by
const A5 = sc(7.45, 9.75, DAY, road({ s: S100 + 160, look: "day", from: -300, to: 800, traffic: [{ m: "bus", d: LANE_R, v: 26, s0: 100 }, { m: "pickup", d: LANE_R, v: 28, s0: 85 }] }, "A"), (cx, k: RK, t) => {
  const s = 120 + 16.7 * t; drive(k, k.A, s, LANE_L, { head: true }); const u = easeIO(t / 2.3);
  camRoad(cx, k, [s - 24 + 4 * u, lerp(-14.5, -13, u), lerp(3.2, 24, u)], [s + lerp(14, 30, u), -9.4, lerp(1.5, 0, u)], lerp(42, 46, u), k.at(s, LANE_L, 1.5));
  roar(k.fx, k.A.w(Truck.EXH), t, 0.6, 1.4, 4, 0.8); });

// ======================================================================================
// the setup: two drivers, one rule
// ======================================================================================
type DK = Depot & { A: Truck; B: Truck; C?: Truck; fx: FX; xtra?: THREE.Object3D[] };
const depot = (look: "dawn" | "hot" | "day", city: "BANDUNG" | "JAKARTA", extra?: (k: DK) => void, at0: V3 = [0, 0, 0], size = 22) => () => {
  const k = new Depot({ look, city, shadowAt: at0, shadowSize: size }) as DK; k.A = new Truck(DARTO_T); k.B = new Truck(RUDI_T); k.root.add(k.A.g, k.B.g); k.A.g.visible = k.B.g.visible = false; k.fx = addFx(k.root); extra?.(k); return k as unknown as SetLike; };
const park = (T: Truck, x: number, z: number, yaw: number) => { T.g.visible = true; T.g.position.set(x, 0, z); T.g.rotation.set(0, yaw, 0); T.g.updateMatrixWorld(true); T.roll(0); T.lights(false, 0, false); T.heat(0); };

// B1 9.75 - 12.85 "Jadi begini. Darto dan Bang Rudi sama-sama bawa tronton": the Bandung yard at dawn
const DB1 = beats(3, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [0.3, 0.05] }, { t: 1.25, mood: "neutral", look: [0.05, 0], nod: 1 }, { t: 2.2, mood: "neutral", look: [0.6, 0.02] }]);
const RB1 = beats(4, [{ t: 0, mood: "smug", arms: ["hip", "rest"], look: [-0.3, 0] }, { t: 1.85, mood: "smug", arms: ["hip", "point"], look: [0.05, -0.05], event: "shockSmall" }, { t: 2.6, mood: "smug", arms: ["hip", "rest"], look: [-0.5, 0] }]);
const B1 = sc(9.75, 12.85, DAWN, depot("dawn", "BANDUNG", undefined, [0, 0, 4], 20), (cx, k: DK, t) => {
  park(k.A, -3.4, 0.5, Math.PI); park(k.B, 3.4, 0.5, Math.PI); k.A.lights(true, 0, true); k.B.lights(true, 0, true);
  const W = [0, 1.05, 1.4, 2.1, 2.45, 3.1], xs = [0, -1.6, -1.6, 1.6, 1.6, 0.0], zs = [16.5, 13.5, 13.5, 13.5, 13.5, 16.8];
  let i = 0; while (i < W.length - 2 && t > W[i + 1]) i++; const u = easeIO((t - W[i]) / (W[i + 1] - W[i]));
  const x = lerp(xs[i], xs[i + 1], u), z = lerp(zs[i], zs[i + 1], u); setCam(cx, V(x, 1.75, z), V(x * 1.7, 1.55, 7.5), 40, V(x * 1.7, 1.5, 8));
  stand(cx, 0, DARTO, actAt(DB1, t), V(-3.0, 0, 8.9), DX, "dusk", true);
  stand(cx, 1, RUDI, actAt(RB1, t), V(3.1, 0, 8.9), RX, "dusk", true);
  // two loaders far back carrying sacks along the dock
  for (const [j, S] of [[2, KULI[0]], [3, KULI[1]]] as [number, CharSpec][]) { const ph = (t * 0.8 + j * 0.37) % 1, wx = lerp(-14, 10, ph) + j * 3; const P = actAt(beats(10 + j, [{ t: 0, mood: "neutral", arms: ["up", "up"], legs: ["stand", "stand"] }]), t);
    stand(cx, j, S, { ...P, bob: P.bob + 6 * Math.abs(Math.sin(t * 9 + j)) }, V(wx, DOCK_H, DOCK_Z - 1.0), undefined, "dusk"); } });

// B2 12.85 - 14.95 "dari Bandung ke Jakarta": both trucks roll toward the JAKARTA gantry
const B2 = sc(12.85, 14.95, DAY, road({ s: 260, look: "day", gantry: 330, from: -300, to: 800 }, "AB"), (cx, k: RK, t) => {
  const sA = 262 + 17.5 * t, sB = 268 + 17.8 * t; drive(k, k.A, sA, LANE_L, { head: true }); drive(k, k.B, sB, LANE_R, { head: true }, ); k.shadowAt(k.at(sA + 5, -9));
  const u = easeIO(t / 2.1); camRoad(cx, k, [lerp(236, 268, u), -9.1, lerp(1.2, 3.6, u)], [lerp(300, 340, u), -9.2, lerp(3.2, 6.8, u)], lerp(42, 40, u), k.at(330, -9, 6));
  rumble(cx.cam, t, 0.3); });

// B3 14.95 - 17.7 "Yang sampai duluan, dapat muatan berikutnya": Mbak Sari on the Jakarta dock raises the next load's sheet
const drawLoad = (g: CanvasRenderingContext2D, w: number, h: number) => { g.fillStyle = "#f6f3ea"; g.fillRect(0, 0, w, h); g.fillStyle = "#1a3a7a"; g.fillRect(0, 0, w, 96); g.fillStyle = "#fff"; g.font = "bold 40px Arial"; g.textAlign = "center"; g.fillText("CV LINA EKSPEDISI", w / 2, 62);
  g.fillStyle = "#c81e28"; g.font = "bold 62px Arial"; g.fillText("MUATAN", w / 2, 210); g.fillText("BERIKUTNYA", w / 2, 285); g.fillStyle = "#1a1a22"; g.font = "30px Arial"; g.textAlign = "left";
  ["Tujuan: BANDUNG", "Isi: 340 karton", "Berangkat: HARI INI"].forEach((s, i) => g.fillText(s, 40, 370 + i * 54)); g.strokeStyle = "#1a1a22"; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(40, 560 + i * 34); g.lineTo(w - 40, 560 + i * 34); g.stroke(); } };
const SB3 = beats(5, [{ t: 0, mood: "story", arms: ["chest", "point"], look: [0.1, 0.05] }, { t: 1.2, mood: "excited", arms: ["chest", "up"], look: [0, 0] }, { t: 2.2, mood: "story", arms: ["chest", "point"], look: [0.15, 0] }], say("yang pertama dapat ini", 0.2, 2.2, [1]));
const B3 = sc(14.95, 17.7, HOT, depot("hot", "JAKARTA", undefined, [-4, 0, DOCK_Z + 2], 14), (cx, k: DK, t) => {
  park(k.B, 6.0, DOCK_Z + 8.2, Math.PI); k.A.g.visible = false; const u = easeIO(t / 2.75);
  setCam(cx, V(lerp(-2.2, -3.0, u), lerp(1.35, 1.6, u), lerp(DOCK_Z + 4.6, DOCK_Z + 2.7, u)), V(-4.1, lerp(2.45, 2.55, u), DOCK_Z - 0.8), lerp(42, 40, u), V(-4.1, 2.5, DOCK_Z - 0.8));
  const P = actAt(SB3, t); const c = stand(cx, 0, SARI, P, V(-4.1, DOCK_H, DOCK_Z - 0.75), vestEx(SARI), "day");
  // the clipboard in her left hand (arm 0), raised at "dapat muatan berikutnya"
  const raise = easeIO((t - 1.1) / 0.35) * (1 - easeIO((t - 2.4) / 0.3)); const hp = V(-4.1 - 0.32, DOCK_H + lerp(1.05, 1.62, raise), DOCK_Z - 0.62);
  const Q = reach(c, SARI, tame(P), 0, hp, -4.1, DOCK_Z - 0.75, cx, DOCK_H, vestEx(SARI)); void Q; const B = k.fx.board; B.visible = true; B.position.copy(hp).add(V(0.02, 0.1, 0.05)); B.lookAt(cx.cam.position); B.rotateX(-0.05); k.fx.boardTex.draw("load", drawLoad);
  for (const [j, S] of [[1, KULI[2]], [2, KULI[0]]] as [number, CharSpec][]) { const ph = (t * 0.55 + j * 0.5) % 1; const x = lerp(-9, 2, ph); stand(cx, j, S, walk(actAt(beats(20 + j, [{ t: 0, mood: "neutral", arms: ["rest", "rest"] }]), t), t * 1.6 + j * 0.5), V(x, DOCK_H, DOCK_Z - 2.6), undefined, "day"); } });

// ======================================================================================
// the mocking
// ======================================================================================
// C1 17.7 - 20.5 "Di belakang Darto, klakson nggak berhenti": the queue behind him on a long lens, horn bursts
const C1 = sc(17.7, 20.5, DAY, road({ s: kmS(98), look: "day", from: -300, to: 700 }, "AC", (k) => { addBus(k); addPick(k); }), (cx, k: RK, t) => {
  const s = k.o.s + 20 + 16.7 * t; drive(k, k.A, s, LANE_L, { head: true }); placeV(k, k.bus!, s - 19, LANE_L); placeV(k, k.pick!, s - 31, LANE_L); drive(k, k.C, s - 4, LANE_R, { head: true, shadow: false });
  const u = easeIO(t / 2.8); camRoad(cx, k, [s + 70 - 6 * u, -16.2, lerp(1.4, 1.9, u)], [s - 18, -10.4, 1.9], lerp(15, 13, u), k.at(s - 19, LANE_L, 2));
  const honks = [0.0, 0.45, 1.2, 1.55, 1.75, 2.3]; honks.forEach((h0, i) => { const a = t - h0; if (a < 0 || a > 0.35) return; const p = i % 3 === 2 ? k.at(s - 31 - 2.6, LANE_L, 1.0) : busFront(k, s - 19, LANE_L, 0).add(V(0, 0.8, 0)); k.fx.horn.add(p, (i % 3 === 2 ? 1.6 : 2.6) * (0.7 + 0.8 * a / 0.35), 1 - a / 0.35, i); });
  // headlight flashes on the bus
  const fl = (Math.floor(t * 6) % 3 === 0) && t > 0.6 && t < 2.2; if (fl) for (const sd of [-1, 1]) k.fx.flash.add(busFront(k, s - 19, LANE_L, sd), 1.1, 0.9);
  rumble(cx.cam, t, 0.15); });

// C2a 20.5 - 22.6 "Sopir yang nyalip teriak dari jendela": the pickup pulls alongside Darto's cab, the driver leans out
const MOCK_X = crop(0);
/** a point in the pickup's frame in metres (its root carries the model's scale, so localToWorld would scale it) */
const pl = (o: THREE.Object3D, x: number, y: number, z: number) => V(x, y, z).applyQuaternion(o.quaternion).add(o.position);
const MOCK_X0 = -(PICK_WIN.x + 0.12); // left window, leaning out
const mockAt = (k: RK, cx: Ctx, i: number, sPick: number, P: Pose, ex?: Ex) => { const c = cx.card(i); lit(c, "day");
  const base = pl(k.pick!, MOCK_X0, 0.08, PICK_WIN.z); const row = rowAt(PICK_WIN.y + 0.04, 0.08); put(c, MOCK, P, base.x, base.z, cx, base.y, both(ex, crop(row))); c.contact.visible = false; void sPick; return c; };
const MC2 = beats(6, [{ t: 0, mood: "laugh", arms: ["mouthHand", "rest"], look: [-0.8, 0.05], lean: -0.12 }, { t: 1.2, mood: "smug", arms: ["mouthHand", "rest"], look: [-0.85, 0], lean: -0.15 }]);
const sPickC2 = (t: number, sA: number) => sA + 3.6 - 28 * (1 - easeO(t / 1.7));
const C2a = sc(20.5, 22.6, DAY, road({ s: kmS(97.6), look: "day", from: -300, to: 700 }, "A", (k) => addPick(k)), (cx, k: RK, t) => {
  const sA = k.o.s + 16.7 * t, sP = sPickC2(t, sA); drive(k, k.A, sA, LANE_L, { head: true }); placeV(k, k.pick!, sP, LANE_R + 0.2);
  const u = easeIO(t / 2.1); camRoad(cx, k, [sA + lerp(16, 10, u), -9.0, lerp(2.6, 2.3, u)], [sA + 2, lerp(-9.2, -8.6, u), 1.9], lerp(44, 40, u), k.at(sP + 0.25, LANE_R + 0.2 + MOCK_X0, 1.6));
  mockAt(k, cx, 0, sP, actAt(MC2, t)); rumble(cx.cam, t, 0.25); });

// C2b 22.6 - 24.55 "Takut kuntilanak KM 97 ya, Pak?": close on the mocker, hand at his mouth, Darto's cab behind him
const MC3 = beats(7, [{ t: 0, mood: "smug", arms: ["mouthHand", "rest"], look: [-0.85, 0.05], lean: -0.14 }, { t: 1.95, mood: "laugh", arms: ["rest", "rest"], look: [-0.4, 0], lean: -0.06, event: "shockSmall" }],
  say("Takut kuntilanak KM 97 ya", 0.13, 2.0, [1]));
const C2b = sc(22.6, 24.55, DAY, road({ s: kmS(97.55), look: "day", from: -300, to: 700 }, "A", (k) => addPick(k)), (cx, k: RK, t) => {
  const sA = k.o.s + 16.7 * t, sP = sA + 3.6 + 0.3 * Math.sin(t * 1.3); drive(k, k.A, sA, LANE_L, { head: true }); placeV(k, k.pick!, sP, LANE_R + 0.2);
  cabSet(k.A, t, { kmh: 58, rpm: 2300, exh: true, light: 0.4 }); inCab(cx, 1, k.A, DARTO, actAt(DC2, t), DX, "day", [k.A.grip(-0.95), k.A.grip(0.95)]);
  const head = pl(k.pick!, MOCK_X0, 1.55, PICK_WIN.z), dar = k.A.w([0.56, 2.66, -4.16]), mid = head.clone().lerp(dar, 0.5), F = k.frame(sP, 0); const u = easeO(t / 1.95);
  setCam(cx, mid.clone().addScaledVector(F.T, lerp(9.5, 8.4, u)).add(V(0, 0.35, 0)), mid.clone().add(V(0, -0.15, 0)), 34, head);
  const P = actAt(MC3, t); mockAt(k, cx, 0, sP, P, t > 1.95 ? ringEx(MOCK, (t - 1.95) / 0.55) : undefined); rumble(cx.cam, t, 0.35); });

// C2c 24.55 - 25.3: the reply: Darto's flat face through his open window. Nothing moves.
const DC2 = beats(8, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.9, 0.04] }]);
const C2c = sc(24.55, 25.3, DAY, road({ s: kmS(97.5), look: "day", from: -300, to: 700 }, "A", (k) => addPick(k), { A: { winOpen: [false, true] } }), (cx, k: RK, t) => {
  const sA = k.o.s + 16.7 * t; drive(k, k.A, sA, LANE_L, { head: true }); placeV(k, k.pick!, sA + 3.6 + 12 * t * t, LANE_R + 0.2); cabSet(k.A, t, { kmh: 58, rpm: 2300, exh: true, light: 0.5 });
  camT(cx, k.A, [2.75, 2.7, -4.55 - 0.08 * t], [0.6, 2.58, -4.2], 30, [0.56, 2.6, -4.2]); inCab(cx, 0, k.A, DARTO, actAt(DC2, t), DX, "day", [k.A.grip(-0.95), k.A.grip(0.95)]); rumble(cx.cam, t, 0.25); });

// ======================================================================================
// Rudi
// ======================================================================================
// D1 25.3 - 27.2 "Rudi lain. Begitu turunan,": the red truck tips over the crest toward the low lens
const D1 = sc(25.3, 27.2, DAY, road({ s: 260, look: "day", from: -500, to: 600 }, "B"), (cx, k: RK, t) => {
  const s = 232 + 24 * t + 2 * t * t; drive(k, k.B, s, LANE_L, { head: true });
  const u = easeIO(t / 1.9); camRoad(cx, k, [300, -13.8, 0.55], [lerp(200, 262, u), -10.4, lerp(3.0, 2.2, u)], 34, k.at(s, LANE_L, 2));
  if (t > 1.55) { const a = (t - 1.55) / 0.35; k.fx.ov.show(cx.cam, `sl${Math.round(t * 30)}`, (g, w, h) => speedLines(g, w, h, a, Math.round(t * 30))); } rumble(cx.cam, t, 0.3 + t * 0.4); });

// D2 27.2 - 28.9 "persnelingnya dinetralin.": Rudi slaps the lever to N, the revs fall, the speed climbs
const RD2 = beats(32, [{ t: 0, mood: "smug", arms: ["rest", "rest"], look: [-0.7, 0.04] }, { t: 0.45, mood: "excited", look: [-0.5, -0.1], event: "shockSmall" }, { t: 0.9, mood: "smug", look: [-0.75, 0.04] }]);
const D2 = sc(27.2, 28.9, CAB(DAY), road({ s: 420, look: "day", from: -300, to: 700 }, "B"), (cx, k: RK, t) => {
  const s = 300 + 25 * t; drive(k, k.B, s, LANE_L, { flat: true }); const rpm = t < 0.45 ? 1600 : lerp(1600, 650, easeO((t - 0.45) / 0.5)), kmh = 70 + 6 * t;
  leverShot(k.B, cx, k, t, { a: "HIGH", b: "N", t1: 0.25, t2: 0.42, grab: 0.0, off: 0.62, who: { S: RUDI, P: actAt(RD2, t), ex: RX, m: "cab" }, rattle: Math.max(0, kick(t, 0.42, 6, 0.25)), kmh, rpm,
    cam: [[lerp(-0.98, -0.9, easeIO(t / 1.7)), 2.6, -4.48], [0.38, 2.42, -4.32], 46] });
  if (t > 0.42 && t < 0.49) { k.fx.flash.add(k.B.knob(), 0.5, 1); } jolt(cx.cam, t, 0.42, 0.016); rumble(cx.cam, t, 0.5); });

// D3 28.9 - 31.6 "Turunan itu gratis, Dar. Solar irit.": the rest-stop warung, Rudi with his coffee, Darto flat
const RD3 = beats(9, [{ t: 0, mood: "smug", arms: ["rest", "open"], look: [-0.7, 0.05] }, { t: 1.2, mood: "excited", arms: ["rest", "open"], look: [-0.75, 0] }, { t: 1.8, mood: "smug", arms: ["rest", "chest"], look: [-0.7, 0.05] }],
  [...say("Turunan itu gratis, Dar.", 0.1, 1.6, [2]), ...say("Solar irit.", 1.78, 2.5, [1])]);
const DD3 = beats(10, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [0.7, 0.12] }, { t: 1.9, mood: "neutral", look: [0.2, 0.2] }]);
const D3 = sc(28.9, 31.6, DAY, depot("day", "BANDUNG", undefined, [WARUNG[0], 0, WARUNG[2]], 10), (cx, k: DK, t) => {
  k.A.g.visible = k.B.g.visible = false; park(k.A, WARUNG[0] - 12, WARUNG[2] + 2, -0.3); park(k.B, WARUNG[0] - 13, WARUNG[2] + 12, 0.2);
  const u = easeIO(t / 2.7), d3 = lerp(7.2, 6.4, u); setCam(cx, V(22.27 - 0.94 * d3, lerp(1.55, 1.45, u), 6.55 - 0.34 * d3), V(22.27, 1.2, 6.55), lerp(38, 35, u), V(22.27, 1.3, 6.55));
  // Darto on the bench (cup on the table by him), Rudi standing with his cup
  const bx = W_TABLE.x - W_TABLE.hw - 0.32, bz = WARUNG[2] + 0.1; /* the near bench (depot.ts) */ const cd = cx.card(0); lit(cd, "day"); const PD = tame(seated(actAt(DD3, t))); const yD = 0.45 + 0.04 - DARTO.legLen * SU;
  const fw = new THREE.Vector3(); cx.cam.getWorldDirection(fw); fw.y = 0; fw.normalize(); const rt = V(-fw.z, 0, fw.x); /* camera forward / screen-right on the ground: held cups go IN FRONT of the card, or the body hides them (v1) */
  const cupD = V(W_TABLE.x - W_TABLE.hw + 0.12, W_TABLE.top, bz + 0.6); /* on the table top, near edge, screen-right of Darto so his body does not hide it */ const sip = easeIO((t - 2.0) / 0.3);
  const mouthD = V(bx, 1.17, bz).addScaledVector(rt, 0.1).addScaledVector(fw, -0.18); const handD = lv(cupD.clone().add(V(-0.05, 0.05, 0.03)), mouthD, sip);
  reach(cd, DARTO, PD, 1, handD, bx, bz, cx, yD, DX); cd.contact.visible = false; k.fx.cup2.visible = true; k.fx.cup2.position.copy(sip > 0.01 ? handD.clone().add(V(0.04, -0.06, 0.02)) : cupD);
  const cr = cx.card(1); lit(cr, "day"); const PR = actAt(RD3, t); const rx = bx - 1.15, rz = bz + 0.9; const handR = V(rx, 0.96 + 0.03 * Math.sin(t * 2), rz).addScaledVector(rt, -0.37).addScaledVector(fw, -0.16); /* beside his belly, outside the body outline so the hand on the cup shows */
  reach(cr, RUDI, tame(PR), 0, handR, rx, rz, cx, 0, RX); cr.contact.visible = true; k.fx.cup.visible = true; k.fx.cup.position.copy(handR).add(V(0.03, -0.07, 0.03)); });

// D4 31.6 - 33.6 "Rudi selalu sampai duluan.": Jakarta dock, Rudi already waiting on the crates; Darto's truck only now rolls in
const RD4 = beats(11, [{ t: 0, mood: "smug", arms: ["chest", "chest"], look: [0.6, -0.05] }, { t: 1.2, mood: "smug", arms: ["chest", "chest"], look: [0.75, -0.08], nod: 1 }]);
const D4X = 8.7, D4Z = -14.72;
const D4 = sc(31.6, 33.6, HOT, depot("hot", "JAKARTA", (k) => { const c1 = mdl("crate", 1.0); c1.position.set(D4X - 0.05, DOCK_H, D4Z + 0.3); k.root.add(c1); }, [4, 0, 2], 24), (cx, k: DK, t) => {
  park(k.B, 9.7, -8.75, Math.PI); const zA = lerp(36, 17, easeO(t / 2.0)); park(k.A, -3.3, zA, 0); k.A.lights(true, 0, true); k.A.roll(-zA);
  const u = easeIO(t / 2.0); setCam(cx, V(lerp(9.2, 9.0, u), DOCK_H + 1.2, lerp(-16.95, -16.7, u)), V(lerp(1.8, 1.2, u), 1.8, 12), 46, V(D4X, DOCK_H + 1.0, D4Z));
  const c = cx.card(0); lit(c, "day"); put(c, RUDI, tame(seated(actAt(RD4, t))), D4X, D4Z, cx, DOCK_H + CRATE_H - RUDI.legLen * SU, both(RX)); c.contact.visible = false;
  roar(k.fx, k.A.w(Truck.EXH), t, 0.4, 1.2, 4, 0.8); });

// D5 33.6 - 35.4 "Bos sampai nelpon Darto.": Bu Lina at her office booth, phone at her ear, furious
const BD5 = beats(12, [{ t: 0, mood: "angry", arms: ["hip", "chest"], look: [0.2, 0.05] }, { t: 0.9, mood: "angry", arms: ["hip", "chest"], look: [0.3, 0], event: "shockSmall" }], say("Darto! Di mana kamu?!", 0.15, 1.6, [0]));
const D5 = sc(33.6, 35.4, HOT, depot("hot", "BANDUNG", undefined, [25, 0, DOCK_Z + 3], 10), (cx, k: DK, t) => {
  const p = V(24.6, 0, DOCK_Z + 4.2), u = easeO(t / 1.8); setCam(cx, V(lerp(21.4, 22.4, u), 1.55, lerp(DOCK_Z + 9.4, DOCK_Z + 7.6, u)), V(24.6, 1.45, DOCK_Z + 4.0), lerp(42, 36, u), V(24.6, 1.5, DOCK_Z + 4.2));
  jolt(cx.cam, t, 0.9, 0.008); const c = cx.card(0); lit(c, "day"); const P = tame(actAt(BD5, t)); put(c, BOS, P, p.x, p.z, cx, 0); const [hx, hy] = headAt(BOS, P); const ear = cardPt(c, hx + BOS.R * 0.92, hy + BOS.R * 0.12);
  reach(c, BOS, P, 1, ear, p.x, p.z, cx, 0); c.contact.visible = true; k.fx.phone.visible = true; k.fx.phone.position.copy(ear).add(V(0.03, 0.02, 0.04)); k.fx.phone.lookAt(cx.cam.position); k.fx.phone.rotateZ(0.3);
  if (t > 0.9) roar(k.fx, ear.clone().add(V(-0.25, 0.25, 0.1)), t, 0.45, 0.7, 6, 0.5); });

// D6a 35.4 - 36.45 "Kamu bawa truk apa...": Darto holds the phone away from his ear; the shouting bursts out of it
const DD6 = beats(13, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.8, 0.05] }, { t: 0.5, mood: "neutral", look: [0.5, -0.05] }]);
const D6a = sc(35.4, 36.45, CAB(DAY), road({ s: kmS(98.5), look: "day", from: -200, to: 600 }, "A"), (cx, k: RK, t) => {
  const s = k.o.s - 10 + 16.7 * t; drive(k, k.A, s, LANE_L, { flat: true }); cabSet(k.A, t, { kmh: 58, rpm: 2300, exh: true, light: 1.2, vib: 0.6 });
  camT(cx, k.A, [-0.9 + 0.06 * t, 2.68, -4.7], [0.44, 2.56, -4.22], 48, FACE); fillCab(k, k.A); rumble(cx.cam, t, 0.6);
  const P0 = actAt(DD6, t), c = inCab(cx, 0, k.A, DARTO, P0, DX, "cab", [null, k.A.grip(0.95)]); const [hx, hy] = headAt(DARTO, tame(seated(P0)));
  const away = 0.55 * easeO(t / 0.2), ph = cardPt(c, hx - DARTO.R * (0.95 + away), hy + DARTO.R * (0.1 + 0.03 * Math.sin(t * 40))), hw = cardPt(c, hx, hy); inCab(cx, 0, k.A, DARTO, P0, DX, "cab", [ph, k.A.grip(0.95)]);
  k.fx.phone.visible = true; k.fx.phone.position.copy(ph).add(V(0, 0.03, 0)); k.fx.phone.lookAt(cx.cam.position); k.fx.phone.rotateZ(-0.4 + 0.05 * Math.sin(t * 50)); const out = ph.clone().sub(hw).normalize();
  for (let i = 0; i < 3; i++) { const a = (t * 5 + i / 3) % 1; k.fx.horn.add(ph.clone().addScaledVector(out, 0.06 + 0.22 * a).add(V(0, 0.04, 0)), 0.12 + 0.26 * a, 0.95 * (1 - a), i * 2); } });

// D6b 36.45 - 37.4 "...gerobak sapi?": a cow cart gallops past Darto's crawling truck
const D6b = sc(36.45, 37.4, DAY, road({ s: kmS(98.4), look: "day", from: -300, to: 600 }, "A", (k) => { k.cart = cart(); k.root.add(k.cart.g); }), (cx, k: RK, t) => {
  const s = k.o.s + 16.7 * t, sc0 = s - 9 + 26 * t; drive(k, k.A, s, LANE_L, { head: true }); const C = k.cart!; k.place(C.g, sc0, LANE_R); playCow(C, t * 1.4); C.wheels.forEach((w) => (w.rotation.x = -sc0 / 0.62));
  camRoad(cx, k, [s + 22, -1.8, 2.6], [s + 1 + 6 * t, -9.2, 1.4], 40, k.at(sc0, LANE_R, 1.2)); stream(k.fx.dust, (te) => k.at(k.o.s + 16.7 * te - 9 + 26 * te + 1.6, LANE_R, 0.3), t, 0.9, { rate: 18, life: 0.7, size: 0.7, rise: 0.4 });
  // the farmer on the cart (caping hat), whipping cheerfully
  const C2 = cx.card(0); lit(C2, "day"); const p = C.g.localToWorld(V(0, 1.0, -0.7)); put(C2, KULI[2], tame(seated(actAt(beats(14, [{ t: 0, mood: "excited", arms: ["up", "rest"], look: [0.6, 0] }]), t))), p.x, p.z, cx, p.y - KULI[2].legLen * SU, undefined); C2.contact.visible = false; });

// ======================================================================================
// the noise
// ======================================================================================
// E1 37.4 - 39.0 "Truk Darto juga berisik.": alongside the cab, the stack shakes, rings roll out
const E1 = sc(37.4, 39.0, DAY, road({ s: kmS(98.2), look: "day", from: -300, to: 600 }, "A"), (cx, k: RK, t) => {
  const s = k.o.s - 10 + 16.4 * t; drive(k, k.A, s, LANE_L, { head: true }); cabSet(k.A, t, { kmh: 58, rpm: 2350, exh: true, vib: 1 });
  const u = easeIO(t / 1.6); setCam(cx, k.A.w([lerp(4.6, 3.6, u), lerp(3.4, 3.9, u), lerp(-8.4, -6.2, u)]), k.A.w([0.6, 3.1, -3.6]), 44, k.A.w(Truck.EXH)); rumble(cx.cam, t, 1.2);
  roar(k.fx, k.A.w([Truck.EXH[0], Truck.EXH[1] + 0.25, Truck.EXH[2]]), t, 1, 1.5, 6, 0.65); stream(k.fx.smoke, (te) => k.A.w([Truck.EXH[0], Truck.EXH[1] + 0.2, Truck.EXH[2] + (t - te) * 16]), t, 0.5, { rate: 10, life: 0.9, size: 0.4, rise: 1.2 }); });

// E2 39.0 - 41.4 "Sepanjang turunan mesinnya meraung.": the rev needle sits high, the charm shivers, Darto is calm
const DE2 = beats(15, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.7, 0.06] }]);
const E2 = sc(39.0, 41.4, CAB(DAY), road({ s: kmS(97.9), look: "day", from: -200, to: 600 }, "A"), (cx, k: RK, t) => {
  const s = k.o.s - 10 + 16.4 * t; drive(k, k.A, s, LANE_L, { flat: true }); cabSet(k.A, t, { kmh: 58, rpm: 2300 + 40 * Math.sin(t * 7), exh: true, vib: 1.2, swing: 0.4, light: 1.4 });
  const u = easeIO(t / 2.4); camT(cx, k.A, [lerp(-0.92, -0.84, u), 2.66, -4.74], [0.42, 2.42, -4.3], lerp(50, 46, u), FACE); rumble(cx.cam, t, 1.0); fillCab(k, k.A);
  inCab(cx, 0, k.A, DARTO, actAt(DE2, t), DX, "cab", [k.A.grip(-0.95), k.A.grip(0.95)]); });

// E3 41.4 - 44.9 "'Dengar tuh,' kata Rudi. 'Mesinmu minta tolong.'": Rudi passes Darto; inside his cab (passenger-seat medium,
// like A2): one hand on the wheel, the other cupped at his ear toward Darto's roaring truck, then he laughs. Whole seated body in frame
// (v1 had him outside the door, cut at the sill: read as half a body floating behind the pillar).
const RE3 = beats(16, [{ t: 0, mood: "smug", arms: ["rest", "rest"], look: [0.2, 0.05], lean: -0.05 }, { t: 1.75, mood: "laugh", arms: ["rest", "rest"], look: [0.12, 0], lean: -0.08 }, { t: 3.0, mood: "laugh", look: [0.3, -0.05] }],
  [...say("Dengar tuh", 0.08, 0.68, [0]), ...say("Mesinmu minta tolong", 1.78, 3.1, [0])]);
/** the arm bent up so the hand cups the side of the head (k = 0 their pose, 1 at the ear) */
const EAR_ARM: Limb = { a: [-82, 0], b: [-4, -114] }; /* canvas space for arm 0 (screen-left): elbow out to the left, hand on the edge of the head at ear level */
const earArm = (P: Pose, k: number, i: 0 | 1): Pose => { if (k <= 0.001) return P; const L = P.arms[i], m = (u: [number, number], v: [number, number]): [number, number] => [lerp(u[0], v[0], k), lerp(u[1], v[1], k)];
  const arms: [Limb, Limb] = [...P.arms] as [Limb, Limb]; arms[i] = { a: m(L.a, EAR_ARM.a), b: m(L.b, EAR_ARM.b) }; return { ...P, arms }; };
const E3 = sc(41.4, 44.9, CAB(DAY), road({ s: kmS(97.7), look: "day", from: -300, to: 700 }, "AB", undefined, { B: { winOpen: [false, true] } }), (cx, k: RK, t) => {
  const sA = k.o.s - 10 + 16.4 * t, sB = sA - 8 + 4.2 * Math.min(t, 1.9) + (t > 1.9 ? 0.5 * (t - 1.9) : 0);
  drive(k, k.A, sA, LANE_L, { head: true }); drive(k, k.B, sB, LANE_R, { head: true, flat: true }); cabSet(k.A, t, { kmh: 58, rpm: 2300, exh: true, vib: 1 }); cabSet(k.B, t, { kmh: 75, rpm: 700, gear: ["N", "N", 1], light: 1.2 });
  const u = easeIO(t / 3.5); camT(cx, k.B, [lerp(-0.95, -0.88, u), 2.62, lerp(-4.62, -4.68, u)], [0.48, 2.4, -4.22], lerp(54, 50, u), FACE); rumble(cx.cam, t, 0.5); fillCab(k, k.B);
  const ear = t < 1.7 ? easeIO((t - 0.05) / 0.25) * (1 - easeIO((t - 1.4) / 0.3)) : 0; const P = earArm(actAt(RE3, t), ear, 0);
  inCab(cx, 0, k.B, RUDI, P, both(RX, earHandEx(RUDI, ear, -1), t > 1.75 ? ringEx(RUDI, (t - 1.75) / 0.6) : undefined), "cab", [null, k.B.grip(0.95)]);
  roar(k.fx, k.A.w([Truck.EXH[0], Truck.EXH[1] + 0.25, Truck.EXH[2]]), t, 0.9, 1.4, 6, 0.65); });

// ======================================================================================
// ACT 2 (magenta dusk): the race down
// ======================================================================================
// F1 44.9 - 48.8 "Sampai satu sore, mereka turun dari KM 100 barengan.": crane up behind both, into the low sun
const F1 = sc(44.9, 48.8, DUSK, road({ s: S100 - 120, look: "dusk", km: [100], warn: true, from: -400, to: 800 }, "AB"), (cx, k: RK, t) => {
  const sA = -150 + 13 * t, sB = -149 + 13.4 * t; drive(k, k.A, sA, LANE_L, { head: true, marks: true }); drive(k, k.B, sB, LANE_R, { head: true, marks: true }); k.shadowAt(k.at(sA, -9));
  const u = easeIO(t / 3.9); camRoad(cx, k, [lerp(-176, -168, u), lerp(-8.8, -12, u), lerp(1.8, 15, u)], [lerp(-120, -60, u), -9.2, lerp(2.4, 1.0, u)], lerp(40, 46, u), k.at(sA, -9, 2));
  roar(k.fx, k.A.w([Truck.EXH[0], Truck.EXH[1] + 0.25, Truck.EXH[2]]), t, 0.5, 1.3, 4, 0.8); });

// F2 48.8 - 50.0 "Rudi melesat.": the red truck rips past the low lens; speed lines, a dust whip
const F2 = sc(48.8, 50.0, DUSK, road({ s: S100 + 30, look: "dusk", from: -300, to: 600 }, "AB"), (cx, k: RK, t) => {
  const sB = 4 + 24 * t + 5 * t * t, sA = -12 + 14 * t; drive(k, k.B, sB, LANE_R, { head: true, marks: true }); drive(k, k.A, sA, LANE_L, { head: true, marks: true }); k.shadowAt(k.at(sB, -8));
  // low on the outer shoulder, no whip: both trucks come at us head-on; Rudi's (far lane) grows fast and leaves the frame
  // at ~40 deg/s while Darto's (near lane) plods on behind it
  const fp = k.at(sB, LANE_R, 1.5).lerp(k.at(sA, LANE_L, 1.5), easeIO((t - 0.55) / 0.4));
  camRoad(cx, k, [42 - 1.5 * t, -15.2, 0.9], [2, -9.6, 2.1], lerp(46, 42, easeIO(t / 1.2)), fp); const near = clamp01(1 - Math.abs(sB - 42) / 18);
  jolt(cx.cam, t, 1.0, 0.012 * near + 0.003); k.fx.ov.show(cx.cam, `f2${Math.round(t * 30)}`, (g, w, h) => speedLines(g, w, h, near * 0.6, Math.round(t * 30)));
  stream(k.fx.dust, (te) => k.at(4 + 24 * te + 5 * te * te + 4.5, LANE_R + 1.2, 0.2), t, 0.9, { rate: 24, life: 0.6, size: 1.0, rise: 0.6, grow: 2.5 }); });

// F3a 50.0 - 50.95 "Netral,": the lever rattling loose in N
const RF3 = beats(33, [{ t: 0, mood: "smug", arms: ["rest", "rest"], look: [-0.75, 0.05] }]);
const F3a = sc(50.0, 50.95, CAB(DUSK), road({ s: S100 + 200, look: "dusk", from: -200, to: 700 }, "B"), (cx, k: RK, t) => {
  const s = 120 + 27 * t; drive(k, k.B, s, LANE_R, { flat: true, head: true }); 
  leverShot(k.B, cx, k, t, { a: "N", b: "N", t1: 99, t2: 100, grab: 99, who: { S: RUDI, P: actAt(RF3, t), ex: RX, m: "dusk" }, rattle: 0.9 * Math.sin(t * 31), kmh: 82 + 3 * t, rpm: 650, light: 2.0, vib: 0.8,
    cam: [[-0.95, lerp(2.62, 2.56, t), -4.48], [0.38, 2.42, -4.32], 46] }); rumble(cx.cam, t, 0.8); });

// F3b 50.95 - 52.7 "kaki terus menginjak rem.": Rudi's sneaker on the pedal, holding it down
const FOOT: [V3, V3, number] = [[-1.0, 1.66, -4.9], [0.46, 1.74, -4.95], 42];
const footShot = (cx: Ctx, k: RK, T: Truck, t: number, press: number, o: { tremble?: number; cam?: [V3, V3, number]; red?: number } = {}) => {
  T.press(press); const pad = T.pad(); const heel = T.w([0.46, 1.47, -4.82]), toe = pad.clone().add(T.w([0, 0.04, -0.06]).sub(T.w([0, 0, 0]))); const tr = (o.tremble ?? 0) * 0.004 * Math.sin(t * 47);
  placeLeg(k.fx.legs[0], heel.add(V(tr, 0, 0)), toe.add(V(tr, 0, 0)), T.w([0.5, 2.04, -4.46]), T.w([0.52, 2.0, -4.0])); const cm = o.cam ?? FOOT;
  camT(cx, T, cm[0], cm[1], cm[2], [0.44, 1.66, -4.96]); fillAt(k, T.w([-0.35, 1.95, -4.45]), o.red ? 3 : 2.4, o.red ? "#ff3a2a" : "#ffe0c0"); hideCards(cx, 0); };
const F3b = sc(50.95, 52.7, CAB(DUSK, 0), road({ s: S100 + 230, look: "dusk", from: -200, to: 700 }, "B"), (cx, k: RK, t) => {
  const s = 150 + 28 * t; drive(k, k.B, s, LANE_R, { flat: true, head: true, brake: 1 }); cabSet(k.B, t, { kmh: 85, rpm: 650, gear: ["N", "N", 1], light: 1.6, vib: 0.8 });
  footShot(cx, k, k.B, t, 0.55 + 0.08 * Math.sin(t * 2.2), { cam: [[-1.0, lerp(1.7, 1.66, easeIO(t / 1.75)), lerp(-4.86, -4.92, easeIO(t / 1.75))], [0.46, 1.74, -4.95], lerp(44, 40, easeIO(t / 1.75))] }); rumble(cx.cam, t, 0.8); });

// ---------------- the brake failure (KM 95 -> 93) ----------------
/** a sign-pass shot: camera by the KM sign, Rudi's truck rushing past it, smoke from the drums */
const signPass = (km: number, from: number, to: number, L: Look, v: number, heat: number, o: { side?: number; t0?: number; look?: "dusk" } = {}) => {
  const sS = kmS(km) - 40; return sc(from, to, L, road({ s: sS, look: "dusk", km: [km], from: -300, to: 600 }, "B"), (cx, k: RK, t) => {
    const s = sS - 34 + v * (t + (o.t0 ?? 0)); drive(k, k.B, s, LANE_L, { head: true, brake: 1, marks: true, heat }); const side = o.side ?? 1;
    if (side > 0) camRoad(cx, k, [sS + 9, -19.4, 1.25], [lerp(sS - 30, sS + 18, easeIO(t / (to - from))), -12, 2.2], 44, k.at(sS, -18.3, 2.2));
    else camRoad(cx, k, [sS + 14, -3.4, 1.5], [lerp(sS - 25, sS + 25, easeIO(t / (to - from))), -13, 2.0], 40, k.at(s, LANE_L, 2));
    const d = k.B.drumPts(); for (const [i, p] of d.entries()) stream(i % 2 ? k.fx.dark : k.fx.smoke, () => p.clone(), t, heat * 1.2, { rate: 16, life: 1.0, size: 0.7, rise: 0.9, wind: k.frame(s, 0).T.clone().multiplyScalar(-v * 0.6), seed: i });
    const near = clamp01(1 - Math.abs(s - sS - 9) / 25); jolt(cx.cam, t, (sS + 9 - (sS - 34)) / v - (o.t0 ?? 0) - 0.1, 0.012 * near); rumble(cx.cam, t, 0.3 + near); }); };
const G1 = signPass(95, 52.7, 54.2, DUSK, 25, 0.25);

// G2 54.2 - 56.5 "bau kampas terbakar masuk kabin.": the smell reaches Rudi; smug -> sniff -> worried
const RG2 = beats(17, [{ t: 0, mood: "smug", arms: ["rest", "rest"], look: [-0.7, 0.05] }, { t: 0.6, mood: "suspicious", look: [-0.3, -0.1] }, { t: 1.4, mood: "worried", look: [0.4, 0.15] }]);
const G2 = sc(54.2, 56.5, CAB(DUSK), road({ s: kmS(95) + 120, look: "dusk", from: -200, to: 700 }, "B"), (cx, k: RK, t) => {
  const s = k.o.s + 40 + 26 * t; drive(k, k.B, s, LANE_L, { flat: true, head: true, brake: 1, heat: 0.35 }); cabSet(k.B, t, { kmh: 86, rpm: 650, gear: ["N", "N", 1], light: 1.8, vib: 0.9, press: 0.6 });
  const u = easeIO(t / 2.3); camT(cx, k.B, [lerp(-0.9, -0.8, u), 2.68, -4.7], [0.46, 2.5, -4.25], lerp(48, 42, u), FACE); fillCab(k, k.B, 1.3, "#ffc0a0"); rumble(cx.cam, t, 0.9);
  const sm = easeIO((t - 0.25) / 0.5); inCab(cx, 0, k.B, RUDI, actAt(RG2, t), both(RX, smellEx(RUDI, t, sm)), "dusk", [k.B.grip(-0.95), k.B.grip(0.95)]);
  stream(k.fx.dark, (te) => k.B.w([0.2 + 0.5 * hash(te * 7), 1.6, -4.9 + 0.3 * hash(te * 3)]), t, 0.35 * sm, { rate: 6, life: 1.6, size: 0.35, rise: 0.25, grow: 1.4 }); });

const G3 = signPass(94, 56.5, 57.95, LATE, 27, 0.55, { side: -1 });

// G4 57.95 - 59.2 "roda berasap.": low by the rear tandem, drums glowing in the vents, smoke pouring back
const G4 = sc(57.95, 59.2, LATE, road({ s: kmS(94) + 160, look: "dusk", from: -200, to: 600 }, "B"), (cx, k: RK, t) => {
  const s = k.o.s + 20 + 27.5 * t; drive(k, k.B, s, LANE_L, { head: true, brake: 1, marks: true, heat: 0.62 }); const u = easeIO(t / 1.25);
  setCam(cx, k.B.w([lerp(3.6, 3.2, u), lerp(1.0, 0.85, u), lerp(8.5, 7.6, u)]), k.B.w([0.9, 0.7, 2.9]), lerp(40, 36, u), k.B.w([1.1, 0.6, 2.9])); rumble(cx.cam, t, 1.2);
  const d = k.B.drumPts(), back = k.frame(s, 0).T.clone().multiplyScalar(-15); for (const [i, p] of d.entries()) { stream(k.fx.smoke, () => p.clone().add(V(0, 0.1, 0)), t, 1.1, { rate: 22, life: 0.9, size: 0.6, rise: 0.8, wind: back, seed: i, grow: 3 }); stream(k.fx.dark, () => p.clone(), t, 0.8, { rate: 14, life: 0.7, size: 0.45, rise: 0.5, wind: back, seed: i + 9, grow: 2.5 }); } });

const G5 = signPass(93, 59.2, 60.75, LATE, 28.5, 0.8);

// G6 60.75 - 62.45 "rem diinjak makin dalam,": the panic montage (7-3-3-7 frame cuts): foot, face, needle, foot...
const RG6 = beats(18, [{ t: 0, mood: "scared", arms: ["rest", "rest"], look: [-0.6, 0.1], sweat: true }]);
const montage = (f: number) => { const seq: [number, string][] = [[9, "foot"], [7, "face"], [7, "needle"], [9, "foot2"], [99, "needle2"]]; let a = 0; for (const [n, w] of seq) { if (f < a + n) return { w, f0: a }; a += n; } return { w: "needle2", f0: a }; };
const G6 = sc(60.75, 62.45, CAB(LATE), road({ s: kmS(93) + 120, look: "dusk", from: -200, to: 600 }, "B"), (cx, k: RK, t) => {
  const s = k.o.s + 40 + 29 * t; drive(k, k.B, s, LANE_L, { flat: true, head: true, brake: 1, heat: 0.85 }); const f = Math.round(t * FPS), M = montage(f), kmh = 88 + 6 * t, press = Math.min(1, 0.65 + 0.25 * t);
  cabSet(k.B, t, { kmh, rpm: 650, gear: ["N", "N", 1], light: 1.8, vib: 1.2, press, swing: 0.6 }); hideCards(cx, 0);
  if (M.w === "foot" || M.w === "foot2") { footShot(cx, k, k.B, t, M.w === "foot2" ? 1 : press, { tremble: 1, cam: M.w === "foot2" ? [[-0.8, 1.68, -4.92], [0.46, 1.72, -4.97], 34] : undefined }); jolt(cx.cam, t, M.f0 / FPS, 0.02); }
  else if (M.w === "face") { camT(cx, k.B, [-0.32, 2.62, -4.25], [0.56, 2.62, -4.2], 30, [0.56, 2.64, -4.2]); inCab(cx, 0, k.B, RUDI, actAt(RG6, t), both(RX, sweatEx(RUDI, t, 1)), "dusk", [k.B.grip(-0.95), k.B.grip(0.95)]); fillAt(k, k.B.w([-0.2, 2.6, -4.5]), 1.6, "#ffc0a0"); }
  else { dialCam(cx, k.B, "km", M.w === "needle2" ? 0.4 + 0.6 * easeIO((t - M.f0 / FPS) / 0.6) : 0.4); fillAt(k, k.B.w([0.45, 2.6, -4.6]), 1.2, "#ffc0a0"); } rumble(cx.cam, t, 1.2); });

// G7 62.45 - 64.0 "truknya nggak mau pelan.": the needle keeps climbing; the charm swings hard
const G7 = sc(62.45, 64.0, LATE, road({ s: kmS(93.6), look: "dusk", from: -200, to: 600 }, "B"), (cx, k: RK, t) => {
  const s = k.o.s + 80 + 30 * t; drive(k, k.B, s, LANE_L, { head: true, brake: 1, marks: true, heat: 0.9 }); const u = easeIO(t / 1.55);
  camRoad(cx, k, [s + lerp(27, 16, u), LANE_L + 2.7, lerp(1.0, 1.35, u)], [s + 2, LANE_L + 0.4, 2.0], lerp(40, 44, u), k.at(s + 4, LANE_L, 2)); rumble(cx.cam, t, 1.0);
  const d = k.B.drumPts(); for (const [i, p] of d.entries()) stream(i % 2 ? k.fx.dark : k.fx.smoke, () => p.clone(), t, 1.1, { rate: 16, life: 1.0, size: 0.8, rise: 0.9, wind: k.frame(s, 0).T.clone().multiplyScalar(-18), seed: i });
  k.fx.ov.show(cx.cam, `g7${Math.round(t * 30)}`, (g, w, h) => vignette(g, w, h, "120,10,20", 0.35 + 0.25 * Math.sin(t * 9) ** 2)); });

// H1 64.0 - 65.75 "Dia coba masuk gigi rendah.": he forces the lever toward LOW: it grinds, rattles, sticks
const RH1 = beats(34, [{ t: 0, mood: "scared", arms: ["rest", "rest"], look: [-0.4, -0.3], sweat: true }, { t: 0.6, mood: "worried", look: [-0.3, -0.35], sweat: true }]);
const H1 = sc(64.0, 65.75, CAB(LATE), road({ s: kmS(93) + 300, look: "dusk", from: -200, to: 600 }, "B"), (cx, k: RK, t) => {
  const s = k.o.s + 120 + 30 * t; drive(k, k.B, s, LANE_L, { flat: true, head: true, brake: 1, heat: 0.95 }); const grind = t > 0.55 ? 1 : 0;
  leverShot(k.B, cx, k, t, { a: "N", b: "LOW", t1: 0.3, t2: 0.75, grab: 0.05, who: { S: RUDI, P: actAt(RH1, t), ex: both(RX, sweatEx(RUDI, t, 1)), m: "dusk" }, rattle: grind * 0.5 * Math.sin(t * 61) * Math.min(1, (t - 0.55) * 3), kmh: 98, rpm: 650, cap: 0.5, light: 1.8, vib: 1.3,
    cam: [[lerp(-0.96, -0.9, easeIO(t / 1.75)), 2.6, -4.62], [0.45, 2.37, -4.46], lerp(56, 52, easeIO(t / 1.75))] });
  const base = k.B.w([LEVER_P[0], LEVER_P[1] + 0.05, LEVER_P[2]]);
  if (grind) { for (const [q, uu, i] of burst(t, 0.55 + Math.floor((t - 0.55) * 8) / 8, 0.3, 8, base, V(0, 1, 0), 0.9, 1.6, 6, 41 + Math.floor(t * 8))) k.fx.spark.add(q, (0.06 - 0.04 * uu) * (0.6 + hash(i)), 1 - uu); }
  jolt(cx.cam, t, 0.55, 0.01); rumble(cx.cam, t, 1.2 + grind); });

// H2 65.75 - 66.65 "Nggak masuk.": the lever kicks back to N, a white flash, Rudi's shock
const RH2 = beats(19, [{ t: 0, mood: "shock", arms: ["rest", "rest"], look: [0, 0.1], event: "shock" }]);
const H2 = sc(65.75, 66.65, CAB(LATE), road({ s: kmS(93) + 360, look: "dusk", from: -200, to: 600 }, "B"), (cx, k: RK, t) => {
  const s = k.o.s + 160 + 30.5 * t; drive(k, k.B, s, LANE_L, { flat: true, head: true, brake: 1, heat: 1 }); const f = Math.round(t * FPS);
  if (f < 12) { const back = 0.5 * (1 - easeO(t / 0.2)) - 0.12 * kick(t, 0.2, 5, 0.3); leverShot(k.B, cx, k, t, { a: "N", b: "N", t1: 9, t2: 10, grab: -1, off: 0, who: { S: RUDI, P: actAt(RH1, 1.2), ex: both(RX, sweatEx(RUDI, t, 1)), m: "dusk" }, kmh: 99, rpm: 650, light: 1.8, vib: 1.4,
      cam: [[-0.9, 2.6, -4.62], [0.45, 2.37, -4.46], 52] });
    k.B.gear("N", "LOW", Math.max(0, back)); if (t < 0.12) k.fx.star.add(k.B.knob(), 0.22, 1 - t / 0.12);
    if (f < 2) k.fx.ov.show(cx.cam, `h2f${f}`, (g, w, h) => wash(g, w, h, "255,255,255", f === 0 ? 0.9 : 0.45)); jolt(cx.cam, t, 0, 0.03); }
  else { cabSet(k.B, t, { kmh: 99, rpm: 650, gear: ["N", "N", 1], light: 1.8, vib: 0.8, press: 1 }); camT(cx, k.B, [-0.78, 2.6, -4.3], [0.56, 2.56, -4.2], 40 - 4 * easeO((t - 0.4) / 0.4), [0.56, 2.64, -4.2]);
    inCab(cx, 0, k.B, RUDI, actAt(RH2, t - 0.4), both(RX, shockEx(RUDI, clamp01((t - 0.4) / 0.15)), sweatEx(RUDI, t, 1)), "dusk", [k.B.grip(-0.95), k.B.grip(0.95)]); fillAt(k, k.B.w([-0.2, 2.6, -4.5]), 1.6, "#ffc0a0"); jolt(cx.cam, t, 0.4, 0.007); }
  rumble(cx.cam, t, t < 0.4 ? 1.4 : 0.7); });

// H3 66.65 - 67.95 "Udah kekencangan.": the speedometer at ~100, needle trembling, red pulse
const H3 = sc(66.65, 67.95, CAB(LATE), road({ s: kmS(93) + 400, look: "dusk", from: -200, to: 600 }, "B"), (cx, k: RK, t) => {
  const s = k.o.s + 190 + 31 * t; drive(k, k.B, s, LANE_L, { flat: true, head: true, brake: 1, heat: 1 }); cabSet(k.B, t, { kmh: 100 + 1.5 * Math.sin(t * 23), rpm: 650, gear: ["N", "N", 1], light: 1.6, vib: 0.6, press: 1, swing: 1 }); // low vib: the dial is a close-up and blur doubled its numbers
  dialCam(cx, k.B, "km", 0.5 + 0.5 * easeIO(t / 1.3), t); fillAt(k, k.B.w([0.45, 2.6, -4.6]), 1.2, "#ffc0a0"); rumble(cx.cam, t, 0.9);
  k.fx.ov.show(cx.cam, `h3${Math.round(t * 30)}`, (g, w, h) => vignette(g, w, h, "140,10,20", 0.45 + 0.3 * Math.sin(t * 8) ** 2)); });

// ---------------- the escape lanes ----------------
const E0 = ESC[0], E1L = ESC[1];
// I1 67.95 - 69.45 "KM 92,": low at the verge just past the KM 92 board: the truck comes down at us, blows past the board
// and the camera (whip, motion-blurred in the final), leaving its brake smoke swirling round the board
const I1 = sc(67.95, 69.45, LATE, road({ s: E0.s - 520, look: "dusk", kmAt: [[92, E0.s - 530]], from: -300, to: 700 }, "B"), (cx, k: RK, t) => {
  const s = E0.s - 560 + 33 * t; drive(k, k.B, s, LANE_L, { head: true, brake: 1, marks: true, heat: 1 });
  // camera on the verge 25 m past the KM 92 board (the 500 m board is behind it): board right, lane left, both in frame;
  // once the truck is close the look turns with it (~60 deg/s at most)
  const cs = E0.s - 505, w = 0.78 * easeIO((t - 0.8) / 0.65), B: V3 = [cs - 35, -13.3, 2.2], Tp: V3 = [s, LANE_L + 1.0, 2.0];
  camRoad(cx, k, [cs, -17.0, 1.4], [lerp(B[0], Tp[0], w), lerp(B[1], Tp[1], w), lerp(B[2], Tp[2], w)], 44, k.at(s, LANE_L, 2));
  const d = k.B.drumPts(); for (const [i, p] of d.entries()) stream(i % 2 ? k.fx.dark : k.fx.smoke, () => p.clone(), t, 1.2, { rate: 16, life: 1.0, size: 0.8, rise: 0.9, wind: k.frame(s, 0).T.clone().multiplyScalar(-18), seed: i });
  jolt(cx.cam, t, (cs - (E0.s - 560)) / 33 - 0.05, 0.014); rumble(cx.cam, t, 0.5 + 0.8 * clamp01(1 - Math.abs(s - cs) / 25)); });

// I2 69.45 - 71.65 "Rudi melihat rambu jalur penyelamat.": his view through the windscreen: the boards rush up on the left
const I2 = sc(69.45, 71.65, CAB(LATE, 0), road({ s: E0.s - 280, look: "dusk", from: -300, to: 600 }, "B"), (cx, k: RK, t) => {
  const s = E0.s - 330 + 31 * t; drive(k, k.B, s, LANE_L, { flat: true, head: true, brake: 1, heat: 1 }); cabSet(k.B, t, { kmh: 101, rpm: 650, gear: ["N", "N", 1], light: 0.6, vib: 1.5, press: 1, swing: 1 });
  camT(cx, k.B, [0.56, 2.64, -4.2], [lerp(0.2, -0.6, easeIO((t - 0.8) / 1.0)), 2.55, -9.5], 54, [-0.4, 2.6, -40]); rumble(cx.cam, t, 1.6); hideCards(cx, 0); });

// I3 71.65 - 73.95 "Terlalu kencang buat belok. Lewat.": at the lane mouth: too sharp, too fast; it shoots past
const I3 = sc(71.65, 73.95, LATE, road({ s: E0.s - 40, look: "dusk", from: -300, to: 600 }, "B"), (cx, k: RK, t) => {
  const s = E0.s - 50 + 31 * (t - 1.6); drive(k, k.B, s, LANE_L, { head: true, brake: 1, marks: true, heat: 1, steer: -0.12 * easeIO((t - 1.0) / 0.4) }); k.shadowAt(k.at(E0.s, -12));
  const cp = k.esc(0, 26, -1.5, 1.6), passing = clamp01(1 - Math.abs(t - 1.6) / 0.35); const look = lv(k.at(E0.s - 70, LANE_L, 2), k.at(E0.s + 60, LANE_L, 2), easeIO((t - 1.2) / 0.8));
  setCam(cx, cp, look, 40, k.at(s, LANE_L, 2)); jolt(cx.cam, t, 1.55, 0.02);
  if (passing > 0) k.fx.ov.show(cx.cam, `i3${Math.round(t * 30)}`, (g, w, h) => speedLines(g, w, h, passing, Math.round(t * 30)));
  const d = k.B.drumPts(); for (const [i, p] of d.entries()) stream(i % 2 ? k.fx.dark : k.fx.smoke, () => p.clone(), t, 1.2, { rate: 16, life: 1.4, size: 0.9, rise: 0.8, wind: k.frame(s, 0).T.clone().multiplyScalar(-12), seed: i });
  stream(k.fx.dust, (te) => k.at(E0.s - 50 + 31 * (te - 1.6) + 6, LANE_L - 1.5, 0.3), t, t > 1.3 ? 0.9 : 0, { rate: 20, life: 1.2, size: 1.4, rise: 0.5, t0: 1.3 }); });

// J1 73.95 - 75.35 "KM 91,": the KM 91 sign, darker now
const J1 = sc(73.95, 75.35, BLUE, road({ s: E1L.s - 460, look: "dusk", kmAt: [[91, E1L.s - 470]], from: -300, to: 600 }, "B"), (cx, k: RK, t) => {
  const s = E1L.s - 520 + 31 * t; drive(k, k.B, s, LANE_L, { head: true, brake: 1, marks: true, heat: 1 }); const sg = E1L.s - 470;
  camRoad(cx, k, [sg + 10, -3.6, 1.6], [lerp(sg - 20, sg + 22, easeIO(t / 1.4)), -14, 2.2], 38, k.at(s, LANE_L, 2));
  const d = k.B.drumPts(); for (const [i, p] of d.entries()) stream(i % 2 ? k.fx.dark : k.fx.smoke, () => p.clone(), t, 1.2, { rate: 16, life: 1.2, size: 0.9, rise: 0.9, wind: k.frame(s, 0).T.clone().multiplyScalar(-15), seed: i }); rumble(cx.cam, t, 0.8); });

// J2 75.35 - 76.3 "jalur kedua.": through the windscreen: the long gravel lane opens on the left
const J2 = sc(75.35, 76.3, CAB(BLUE, 0), road({ s: E1L.s - 60, look: "dusk", from: -300, to: 600 }, "B"), (cx, k: RK, t) => {
  const s = E1L.s - 75 + 30 * t; drive(k, k.B, s, LANE_L, { flat: true, head: true, brake: 1, heat: 1 }); cabSet(k.B, t, { kmh: 100, rpm: 650, gear: ["N", "N", 1], light: 0.6, vib: 1.5, press: 1 });
  camT(cx, k.B, [0.56, 2.68, -4.1], [-0.9, 2.56, -9.5], 54, [-1, 2.4, -40]); rumble(cx.cam, t, 1.2); hideCards(cx, 0); }); // camera at eye height, well under the 2.82 m headliner

// J3 76.3 - 77.45 "Banting setir.": both hands crank the wheel hard left
const RJ3 = beats(35, [{ t: 0, mood: "scared", arms: ["rest", "rest"], look: [0.1, 0.05], sweat: true }, { t: 0.15, mood: "shock", look: [0.5, 0.05], lean: 0.12, sweat: true }]);
const J3 = sc(76.3, 77.45, CAB(BLUE, 0), road({ s: E1L.s - 10, look: "dusk", from: -300, to: 600 }, "B"), (cx, k: RK, t) => {
  const s = E1L.s - 30 + 30 * t; drive(k, k.B, s, LANE_L, { flat: true, head: true, brake: 1, heat: 1 }); const r = -1.15 * easeIO((t - 0.1) / 0.4);
  cabSet(k.B, t, { kmh: 98, rpm: 650, gear: ["N", "N", 1], light: 1.6, vib: 1.6, press: 1, turn: r, swing: 1 });
  camT(cx, k.B, [lerp(-0.72, -0.66, easeIO(t / 1.15)), 2.8, -4.86], [0.55, 2.42, -4.38], lerp(62, 58, easeIO(t / 1.15)), [0.56, 2.45, -4.6]); fillAt(k, k.B.w([0.62, 1.95, -4.7]), 2.0, "#ffc0a0");
  inCab(cx, 0, k.B, RUDI, actAt(RJ3, t), both(RX, sweatEx(RUDI, t, 1)), "dusk", [k.B.grip(-0.9), k.B.grip(0.9)]);
  jolt(cx.cam, t, 0.12, 0.035); rumble(cx.cam, t, 1.8); if (t > 0.1 && t < 0.55) k.fx.ov.show(cx.cam, `j3${Math.round(t * 30)}`, (g, w, h) => speedLines(g, w, h, 0.7, Math.round(t * 30))); });

// J4 77.45 - 79.6 "Roda-rodanya terbenam di kerikil.": into the gravel bed: spray, sinking wheels, a hard stop
const escU = (t: number) => { const v0 = 22, a = 9, T = v0 / a; return t < T ? 30 + v0 * t - 0.5 * a * t * t : 30 + (v0 * v0) / (2 * a); }; // t from 77.45
const escPlace = (k: RK, T: Truck, u: number, sink: number, nose: number) => { const E = E1L, F = escFrame(E), p = k.esc(1, u, 0, -sink); const p2 = k.esc(1, u + 4, 0, -sink); const yaw = Math.atan2(-F.dir.x, -F.dir.z), pitch = Math.atan2(p2.y - p.y, 4) - nose;
  T.g.visible = true; T.g.position.copy(p); T.g.rotation.set(pitch, yaw, 0, "YXZ"); T.g.updateMatrixWorld(true); T.roll(u); };
const J4 = sc(77.45, 79.6, BLUE, road({ s: E1L.s + 40, look: "dusk", from: -300, to: 600 }, "B"), (cx, k: RK, t) => {
  const u = escU(t), v = Math.max(0, 22 - 9 * t), sink = 0.22 * easeO((u - 36) / 20) * (u > 36 ? 1 : 0), nose = 0.03 * kick(t, 0.6, 1.2, 0.5);
  escPlace(k, k.B, u, sink, nose); k.B.lights(true, 1, true); k.B.heat(1); k.shadowAt(k.esc(1, u, 0, 0));
  const cp = k.esc(1, lerp(40, 50, easeIO(t / 2.15)), 7.0, 2.6); setCam(cx, cp, k.B.w([0, 1.4, -1]), 44, k.B.w([0, 1.4, 0])); jolt(cx.cam, t, 0.25, 0.02);
  if (u > 36) { const w = k.B.drumPts(); const fw = k.B.w([0, 0.3, -4.45]); for (const [i, p] of [...w, fw].entries()) { const vk = v / 22; for (const [q, uu, j] of burst(t, Math.floor(t * 10) / 10, 0.5, 6, p.clone().add(V(0, -0.2, 0)), k.B.w([0, 0.8, 1.2]).sub(k.B.w([0, 0, 0])).normalize(), 0.8, 3 + 6 * vk, 9.8, 60 + i * 7 + Math.floor(t * 10))) k.fx.grit.add(q, 0.07 + 0.05 * hash(j), (1 - uu) * Math.min(1, vk * 2));
      stream(k.fx.dust, () => p.clone(), t, 0.9 * Math.min(1, vk * 1.5 + 0.2), { rate: 16, life: 1.6, size: 1.4, rise: 0.6, grow: 3, seed: i, t0: 0.2 }); } }
  rumble(cx.cam, t, v / 10); });

// J5 79.6 - 80.55 "Berhenti.": the stop; dust drifts over the half-buried wheels; hush
const J5 = sc(79.6, 80.55, BLUE, road({ s: E1L.s + 40, look: "dusk", from: -300, to: 600 }, "B"), (cx, k: RK, t) => {
  const u = escU(9); escPlace(k, k.B, u, 0.22, 0); k.B.lights(true, 0.6, true); k.B.heat(1 - 0.1 * t);
  const cp = k.esc(1, u - 22, 4.5, 3.2); setCam(cx, cp.clone().add(V(0, 0, 0)), k.B.w([0, 1.2, 0]), 42 - 3 * easeO(t / 0.95), k.B.w([0, 1.2, 0])); k.shadowAt(k.esc(1, u, 0, 0));
  for (let i = 0; i < 26; i++) { const r = hash(i * 3.3), a = r * 6.28; k.fx.dust.add(k.B.w([Math.cos(a) * (1.6 + 2.5 * hash(i)), 0.4 + 1.2 * hash(i * 5) + 0.25 * t, Math.sin(a) * 5 + 0.5 * t]), 2.2 + 1.5 * hash(i * 7) + 0.6 * t, 0.5 * (1 - t / 1.4), i); } });

// ---------------- after ----------------
// K1 80.55 - 83.95 "Beberapa menit kemudian, truk Darto lewat. Pelan.": Rudi by his stuck truck; Darto crawls past below
const RK1 = beats(20, [{ t: 0, mood: "worried", arms: ["hip", "hip"], look: [-0.6, 0.1] }, { t: 1.6, mood: "worried", arms: ["chin", "hip"], look: [-0.8, 0.15] }]);
const K1 = sc(80.55, 83.95, BLUE, road({ s: E1L.s + 30, look: "dusk", from: -300, to: 600 }, "AB", undefined, {}), (cx, k: RK, t) => {
  const u = escU(9); escPlace(k, k.B, u, 0.22, 0); k.B.lights(true, 0, true); k.B.heat(0.5);
  const sA = E1L.s - 30 + 15 * t; drive(k, k.A, sA, LANE_L, { head: true, marks: true, shadow: false }); cabSet(k.A, t, { kmh: 55, rpm: 2300, exh: true, light: 1.2 });
  const rp = k.esc(1, u - 10, 2.6, 0); const cp = k.esc(1, u - 2.5, 4.0, 2.6 - 0.2 * easeIO(t / 3.4)); const lk = lv(rp.clone().add(V(0, 1.3, 0)), k.at(sA, LANE_L, 1.5), 0.15 + 0.05 * easeIO(t / 3.4)); setCam(cx, cp, lk, 46, rp);
  stand(cx, 0, RUDI, actAt(RK1, t), rp, both(shadesEx(RUDI), sweatEx(RUDI, t, 0.5)), "dusk"); roar(k.fx, k.A.w([Truck.EXH[0], Truck.EXH[1] + 0.3, Truck.EXH[2]]), t, 0.7, 2.2, 4, 0.9); k.shadowAt(rp); });

// K2 83.95 - 85.35 "Mesin meraung.": alongside Darto's cab, the stack roaring; Darto's face flat in the window
const DK2 = beats(21, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.85, 0.04] }, { t: 0.7, mood: "neutral", look: [0.6, 0.08] }, { t: 1.1, mood: "neutral", look: [-0.85, 0.04] }]);
const K2 = sc(83.95, 85.35, BLUE, road({ s: E1L.s + 120, look: "dusk", from: -300, to: 600 }, "A", undefined, { A: { winOpen: [false, true] } }), (cx, k: RK, t) => {
  const s = k.o.s + 40 + 15 * t; drive(k, k.A, s, LANE_L, { head: true, marks: true }); cabSet(k.A, t, { kmh: 55, rpm: 2300, exh: true, light: 2.2, vib: 1 });
  const u = easeIO(t / 1.4); camT(cx, k.A, [lerp(3.6, 3.0, u), lerp(3.3, 3.0, u), lerp(-6.6, -5.6, u)], [0.6, 2.9, -3.9], 40, [0.56, 2.65, -4.2]); rumble(cx.cam, t, 0.7);
  inCab(cx, 0, k.A, DARTO, actAt(DK2, t), DX, "dusk", [k.A.grip(-0.95), k.A.grip(0.95)]); roar(k.fx, k.A.w([Truck.EXH[0], Truck.EXH[1] + 0.25, Truck.EXH[2]]), t, 1, 1.5, 6, 0.65); });

// K3 85.35 - 86.75 "Remnya dingin.": Darto's rear wheels: dark drums, no smoke, cool blue light
const K3 = sc(85.35, 86.75, BLUE, road({ s: E1L.s + 150, look: "dusk", from: -300, to: 600 }, "A"), (cx, k: RK, t) => {
  const s = k.o.s + 60 + 15 * t; drive(k, k.A, s, LANE_L, { head: true, marks: true, heat: 0 }); const u = easeIO(t / 1.4);
  setCam(cx, k.A.w([lerp(3.4, 3.1, u), 0.9, lerp(8.2, 7.4, u)]), k.A.w([0.9, 0.7, 2.9]), lerp(40, 36, u), k.A.w([1.1, 0.6, 2.9])); fillAt(k, k.A.w([2.4, 1.2, 4.6]), 4, "#9ac8ff"); rumble(cx.cam, t, 0.6); });

// ======================================================================================
// ACT 3 (navy studio): why
// ======================================================================================
type MK = MechSet & { fx: FX; arrows: (THREE.Group & { len: (L: number, op?: number) => void })[] };
const mech = () => () => { const m = new MechSet() as MK; m.fx = addFx(m.root); m.arrows = [arrow("#ff5a3a"), arrow("#ff5a3a")]; m.arrows.forEach((a) => { a.scale.setScalar(0.18); m.root.add(a); a.visible = false; }); return m as unknown as SetLike; };
const sparks = (k: MK, t: number, k0: number) => { if (k0 <= 0.01) return; const cs = k.contacts(); for (const [i, c] of cs.entries()) { const tang = V(-c.y, c.x, 0).normalize().multiplyScalar(-1); for (const [q, uu, j] of burst(t, Math.floor(t * 12) / 12, 0.35, 3, c, tang, 0.5, 2.2, 3, 90 + i * 11 + Math.floor(t * 12))) k.fx.spark.add(q, (0.05 - 0.03 * uu) * (0.6 + hash(j)), (1 - uu) * k0); } };
// L1 86.75 - 88.0 "Rem itu gesekan,": the drum spins; the shoes press out; first sparks
const L1 = sc(86.75, 88.0, STUDIO, mech(), (cx, k: MK, t) => { const press = easeIO((t - 0.25) / 0.35); k.set(t * 5, press, 0, 0); sparks(k, t, press);
  const u = easeIO(t / 1.25); setCam(cx, V(lerp(1.7, 1.4, u), lerp(1.1, 0.9, u), lerp(2.6, 2.3, u)), V(0, 0.05, 0), 36, V(0.4, 0.4, 0)); });
// L2 88.0 - 90.15 "dan gesekan bikin panas.": the iron goes dull red, then orange; smoke off the lining
const L2 = sc(88.0, 90.15, STUDIO, mech(), (cx, k: MK, t) => { const heat = easeIO(t / 2.0) * 0.62; k.set(6.25 + t * 5, 1, heat, 0); sparks(k, t, 1);
  for (const c of k.contacts().slice(0, 4)) stream(k.fx.smoke, () => c.clone().add(V(0, 0, 0.2)), t, heat, { rate: 6, life: 1.2, size: 0.18, rise: 0.35, grow: 2, seed: c.x * 9 });
  const a = lerp(0.55, 0.95, easeIO(t / 2.15)); setCam(cx, V(Math.sin(a) * 2.6, 0.95, Math.cos(a) * 2.6), V(0, 0.15, 0), 36, V(0.5, 0.4, 0)); });
// L3 90.15 - 92.2 "Diinjak terus sepanjang turunan,": hotter still, the camera closes on a contact
const L3 = sc(90.15, 92.2, STUDIO, mech(), (cx, k: MK, t) => { const heat = 0.62 + 0.33 * easeIO(t / 1.6), fade = 0.25 * easeIO((t - 1.0) / 1.0); k.set(17 + t * 5, 1, heat, fade); sparks(k, t, 1 - fade * 2);
  for (const c of k.contacts().slice(0, 4)) stream(k.fx.smoke, () => c.clone().add(V(0, 0, 0.2)), t, heat, { rate: 8, life: 1.2, size: 0.2, rise: 0.4, grow: 2, seed: c.x * 9 });
  const u = easeIO(t / 2.05); setCam(cx, V(lerp(1.9, 1.15, u), lerp(1.0, 0.75, u), lerp(1.7, 1.2, u)), V(lerp(0, 0.5, u), lerp(0.1, 0.45, u), 0), lerp(36, 30, u), V(0.6, 0.55, 0)); });
// L4 92.2 - 95.05 "remnya kepanasan sampai nggak mempan lagi.": brake fade: the hot drum swells off the shoes, sparks die
const L4 = sc(92.2, 95.05, STUDIO, mech(), (cx, k: MK, t) => { const fade = 0.25 + 0.75 * easeIO(t / 1.6); k.set(27 + t * 6, 1, 0.95, fade); sparks(k, t, 1 - fade * 1.3);
  const c = k.contacts()[6], gap = 0.09 * fade; for (const [i, a] of k.arrows.entries()) { const dir = c.clone().normalize().multiplyScalar(i ? 1 : -1); a.position.copy(c).addScaledVector(c.clone().normalize(), i ? 0.12 + gap : -0.12); a.quaternion.setFromUnitVectors(V(0, 1, 0), dir); a.len(1.1, easeIO((t - 1.2) / 0.3)); }
  const u = easeIO(t / 2.0); setCam(cx, V(lerp(1.15, c.x - 0.3, u), lerp(0.75, c.y + 0.05, u), lerp(1.2, 2.4, u)), V(lerp(0.5, c.x - 0.05, u), lerp(0.45, c.y, u), 0), lerp(30, 34, u), V(c.x, c.y, 0.2)); });

// M1 95.05 - 96.05 "Di gigi rendah,": Darto's hand drops the lever into LOW (night cab)
const M1 = sc(95.05, 96.05, CAB(BLUE), road({ s: kmS(99) + 40, look: "dusk", from: -200, to: 600 }, "A"), (cx, k: RK, t) => {
  const s = k.o.s - 10 + 15 * t; drive(k, k.A, s, LANE_L, { flat: true, head: true }); const rpm = t < 0.6 ? 1400 : lerp(1400, 2300, easeO((t - 0.6) / 0.3));
  leverShot(k.A, cx, k, t, { a: "N", b: "LOW", t1: 0.3, t2: 0.6, grab: 0.02, off: 0.78, who: { S: DARTO, P: actAt(DA3, t), ex: DX, m: "night" }, kmh: 58, rpm, exh: true, light: 1.6,
    cam: [[lerp(-0.96, -0.92, t), 2.6, -4.62], [0.45, 2.37, -4.46], 54] }); jolt(cx.cam, t, 0.6, 0.012); if (t > 0.6 && t < 0.67) k.fx.star.add(k.A.knob(), 0.2, 1); rumble(cx.cam, t, 0.4); });

// M2 96.05 - 98.9 "mesin dan rem gas buang yang ikut menahan truk.": the x-ray truck on a slope, flap shuts, arrows balance
class XRay { root = new THREE.Group(); sunDir = V(0.4, 0.8, 0.5).normalize(); T: Truck; fx: FX; down: ReturnType<typeof arrow>; up: ReturnType<typeof arrow>; slope = 0.08;
  constructor() { const R = this.root; const bg = canvasTex(512, 512, (g) => { const gr = g.createRadialGradient(256, 230, 20, 256, 256, 360); gr.addColorStop(0, "#1c2a4a"); gr.addColorStop(0.6, "#0c1428"); gr.addColorStop(1, "#04060c"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16), new THREE.MeshBasicMaterial({ map: bg, side: THREE.BackSide, fog: false, depthWrite: false })); sky.layers.set(NOINK); R.add(sky);
    R.add(new THREE.HemisphereLight("#6a80b0", "#141018", 0.9)); const key = new THREE.DirectionalLight("#fff0e0", 2.0); key.position.set(10, 14, 8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 }); R.add(key, key.target);
    const rim = new THREE.DirectionalLight("#7ab0ff", 1.8); rim.position.set(-8, 5, -10); R.add(rim);
    const grid = canvasTex(512, 512, (g) => { g.fillStyle = "#101a30"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "rgba(120,170,255,0.35)"; g.lineWidth = 2; for (let i = 0; i <= 512; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); } }); grid.wrapS = grid.wrapT = THREE.RepeatWrapping; grid.repeat.set(10, 10);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: grid, roughness: 0.8 })); fl.rotation.x = -Math.atan(this.slope); fl.receiveShadow = true; R.add(fl);
    this.T = new Truck({ ...DARTO_T, xray: true, interior: false }); R.add(this.T.g); this.T.g.rotation.x = -Math.atan(this.slope); this.T.ghost(0.22);
    this.down = arrow("#ff4a3a", 2.2); this.up = arrow("#3aa8ff", 2.4); R.add(this.down, this.up); this.fx = addFx(R); }
  update() {} }
const xr = () => () => new XRay() as unknown as SetLike;
/** the truck at distance z along the slope (negative = further down, toward -z) */
const xrPose = (k: XRay, t: number, z: number) => { const th = Math.atan(k.slope), T = k.T; T.g.position.set(0, z * Math.sin(th), z * Math.cos(th)); T.g.updateMatrixWorld(true); T.roll(-z); void t; };
const M2 = sc(96.05, 98.9, STUDIO, xr(), (cx, k: XRay, t) => { const z = -t * 4.5; xrPose(k, t, z); const flap = easeIO((t - 0.3) / 0.5); k.T.run(t, 600, flap); k.T.lights(true, 0, true);
  const c = k.T.w([0, 1.6, 0]); k.down.position.copy(c); k.down.quaternion.setFromUnitVectors(V(0, 1, 0), V(0, -Math.sin(Math.atan(k.slope)), -1).normalize()); k.down.len(3.4, easeIO(t / 0.3));
  k.up.position.copy(k.T.w([0, 0.9, -4.6])); k.up.quaternion.setFromUnitVectors(V(0, 1, 0), V(0, Math.sin(Math.atan(k.slope)), 1).normalize()); k.up.len(lerp(0.4, 3.4, easeIO((t - 0.5) / 1.2)), easeIO((t - 0.4) / 0.3));
  const u = easeIO(t / 2.85); setCam(cx, k.T.w([lerp(-13, -11, u), lerp(5, 4, u), lerp(-2, 1, u)]), k.T.w([0, 1.4, -1.2]), 40, k.T.w([0, 1.4, -2]));
  if (flap > 0.95) roar(k.fx, k.T.w([Truck.EXH[0], Truck.EXH[1] + 0.3, Truck.EXH[2]]), t, 0.8, 1.6, 5, 0.7); });
// M3 98.9 - 100.95 "Raungan tadi bukan mesin rusak.": close on the x-ray engine pumping, rings rolling out
const M3 = sc(98.9, 100.95, STUDIO, xr(), (cx, k: XRay, t) => { const z = -12.8 - t * 4.5; xrPose(k, t, z); k.T.run(t, 600, 1); k.T.lights(false, 0, true); k.down.visible = k.up.visible = false;
  const u = easeIO(t / 2.05); setCam(cx, k.T.w([lerp(-4.0, -3.0, u), lerp(2.0, 1.7, u), lerp(-7.6, -6.6, u)]), k.T.w([0, 1.0, -4.6]), lerp(40, 34, u), k.T.w([0, 1.0, -4.6]));
  roar(k.fx, k.T.w([0, 1.3, -4.6]), t, 0.8, 0.8, 6, 0.6); roar(k.fx, k.T.w([Truck.EXH[0], Truck.EXH[1] + 0.3, Truck.EXH[2]]), t + 0.3, 0.7, 1.0, 5, 0.6); });
// M4 100.95 - 102.85 "Itu mesin yang lagi ngerem.": pull out: the blue (engine) arrow matches the red (gravity) one
const M4 = sc(100.95, 102.85, STUDIO, xr(), (cx, k: XRay, t) => { const z = -22 - t * 4.5; xrPose(k, t, z); k.T.run(t, 600, 1); k.T.lights(true, 0, true);
  const c = k.T.w([0, 1.6, 0]); k.down.position.copy(c); k.down.quaternion.setFromUnitVectors(V(0, 1, 0), V(0, -Math.sin(Math.atan(k.slope)), -1).normalize()); k.down.len(3.4, 1);
  k.up.position.copy(k.T.w([0, 0.9, -4.6])); k.up.quaternion.setFromUnitVectors(V(0, 1, 0), V(0, Math.sin(Math.atan(k.slope)), 1).normalize()); k.up.len(3.4, 1);
  const u = easeIO(t / 1.9); setCam(cx, k.T.w([lerp(-8, -14, u), lerp(3, 6, u), lerp(-3, 1, u)]), k.T.w([0, 1.3, -1.6]), 40, k.T.w([0, 1.3, -2])); roar(k.fx, k.T.w([0, 1.3, -4.6]), t, 0.8, 1.6, 5, 0.6); });

// ======================================================================================
// the turn: KM 97 in fog, the foot
// ======================================================================================
// N1 102.85 - 106.3 "Yang angker bukan KM 97.": KM 97 in cold fog; a truck's lights crawl through it
const N1 = sc(102.85, 106.3, FOGL, road({ s: kmS(97) - 40, look: "fog", km: [97], from: -300, to: 500 }, "A"), (cx, k: RK, t) => {
  const s = kmS(97) - 120 + 14 * t; drive(k, k.A, s, LANE_L, { head: true, marks: true }); const u = easeIO(t / 3.45); const sg = kmS(97) - 40;
  camRoad(cx, k, [sg + lerp(16, 9, u), lerp(-21.5, -20.5, u), lerp(1.3, 1.9, u)], [sg - 4, -17.5, 2.3], lerp(40, 30, u), k.at(sg, -18.3, 2.2)); });

// N2 106.3 - 109.35 "Yang angker itu kaki yang nggak mau lepas dari rem.": the foot on the brake, lit red from below
const N2 = sc(106.3, 109.35, CAB({ ...BLUE, night: true, exposure: -0.12, sat: 0.1 }, 0), road({ s: kmS(96), look: "night", from: -200, to: 500 }, "B"), (cx, k: RK, t) => {
  const s = k.o.s + 24 * t; drive(k, k.B, s, LANE_L, { flat: true, brake: 1 }); cabSet(k.B, t, { kmh: 90, rpm: 650, gear: ["N", "N", 1], light: 0, vib: 0.6, press: 0.85 });
  const u = easeIO(t / 3.05); footShot(cx, k, k.B, t, 0.85 + 0.02 * Math.sin(t * 3), { tremble: 0.4, red: 1, cam: [[lerp(-1.05, -0.85, u), lerp(1.7, 1.66, u), -4.9], [0.46, 1.72, -4.96], lerp(44, 34, u)] });
  k.fill.intensity = 3.2 + 0.6 * Math.sin(t * 2.1); k.fill.position.copy(k.B.w([0.2, 1.48, -4.95])); k.fx.ov.show(cx.cam, `n2${Math.round(t * 30)}`, (g, w, h) => vignette(g, w, h, "40,0,6", 0.7 + 0.15 * Math.sin(t * 2.1))); });

// ======================================================================================
// ACT 4 (golden morning): the ending, one take
// ======================================================================================
const RO1 = beats(22, [{ t: 0, mood: "nervous", arms: ["rest", "rest"], look: [-0.85, 0.04], sweat: true }]);
const O1 = sc(109.35, 118.1, MORN, road({ s: S100 + 40, look: "morning", km: [100], warn: true, from: -500, to: 900 }, "B", undefined, { B: { winOpen: [false, true] } }), (cx, k: RK, t) => {
  const s = -60 + 15.2 * t; drive(k, k.B, s, LANE_L, { head: false, marks: true }); cabSet(k.B, t, { kmh: 55, rpm: 2450, exh: true, vib: 1.2 });
  // the move (truck-relative): far behind, up the right side past the box, the stack, then the window; then hold
  const keys: [number, V3, V3, number][] = [[0, [3.0, 4.0, 72], [0, 2.4, 0], 30], [2.2, [3.6, 3.2, 24], [0, 2.2, -2], 32], [4.6, [4.2, 3.0, 4.5], [0.6, 2.4, -2.5], 38], [6.0, [3.9, 4.1, -2.2], [1.0, 3.9, -3.3], 40], [7.0, [2.9, 2.75, -4.8], [0.56, 2.62, -4.2], 34], [8.75, [2.75, 2.72, -4.62], [0.56, 2.62, -4.2], 31]];
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const [t0, p0, l0, f0] = keys[i], [t1, p1, l1, f1] = keys[i + 1]; const u = easeIO((t - t0) / (t1 - t0));
  const P = V(...p0).lerp(V(...p1), u), L = V(...l0).lerp(V(...l1), u); camT(cx, k.B, P.toArray() as V3, L.toArray() as V3, lerp(f0, f1, u), t > 6.4 ? [0.56, 2.64, -4.2] : L.toArray() as V3); rumble(cx.cam, t, 0.25);
  inCab(cx, 0, k.B, RUDI, actAt(RO1, t), both(RX, sweatEx(RUDI, t, t > 7.3 ? 0.6 : 0)), "morn", [k.B.grip(-0.95), k.B.grip(0.95)]);
  const ex = k.B.w([Truck.EXH[0], Truck.EXH[1] + 0.25, Truck.EXH[2]]); roar(k.fx, ex, t, t < 4 ? 0.7 : t > 4.4 && t < 6.8 ? 0.75 : 1, t > 4.4 && t < 6.8 ? 0.9 : 1.6, 5, 0.75); // small rings while the camera is close to the stack
  stream(k.fx.smoke, (te) => k.B.w([Truck.EXH[0], Truck.EXH[1] + 0.2, Truck.EXH[2] + (t - te) * 15]), t, 0.35, { rate: 8, life: 1.0, size: 0.5, rise: 1.0 }); });

// ---------------- the reel ----------------
export const CIP_SCENES: SceneDef[] = [A1, A2, A3, A4, A5, B1, B2, B3, C1, C2a, C2b, C2c, D1, D2, D3, D4, D5, D6a, D6b, E1, E2, E3, F1, F2, F3a, F3b, G1, G2, G3, G4, G5, G6, G7, H1, H2, H3, I1, I2, I3, J1, J2, J3, J4, J5, K1, K2, K3, L1, L2, L3, L4, M1, M2, M3, M4, N1, N2, O1];
export const CIP_FRAMES = Math.round(118.8 * FPS);
void MOCK_X; void PASSENGER; void EDGE; void std; void shad; void glow; void span; void headAt; void wash; void escAbs;
export const CipularangFilm: React.FC = () => {
  const [ok, setOk] = React.useState(hasModels()), [h] = React.useState(() => (hasModels() ? null : delayRender("cip models", { timeoutInMilliseconds: 240000 })));
  React.useEffect(() => { if (!ok) loadModels().then(() => { setOk(true); if (h !== null) continueRender(h); }); }, [ok, h]);
  return ok ? <Reel scenes={CIP_SCENES} /> : null;
};
type _U = MoodName | ArmName; // eslint-disable-line @typescript-eslint/no-unused-vars

/** motion-blurred render: 4 samples per frame over a 180 degree shutter (120 fps; average with scripts/motion_blur.mjs) */
export const CipularangFilmBlur = withBlur(CipularangFilm, 4);

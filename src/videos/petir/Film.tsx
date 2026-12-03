// "Petir di Lapangan" (~115 s): docs/scripts/petir-lapangan-naskah-v5.md, shot list docs/scripts/petir-lapangan-shotlist-v1.md,
// voice public/petir/voice/voice.wav (original speed), word times src/videos/petir/words.json.
// Rules (from the script notes and the lessons of the earlier films):
// - No captions here (a separate Captions comp goes over the render). Text only where it lives in the world.
// - 3D world, 2D card people. Pak Udin's face stays flat all film and never smiles; Dodi may smile only at the end.
// - The angkot is parked in the open, far from the beringin and the power poles. In a storm its door and windows are
//   shut; Udin and Dodi sit upright on the padded benches, hands in their laps, touching no metal. Everyone survives.
// - Camera: smooth one-take moves with purpose (crane, orbit, push, low tracking, top-down + spin), never only
//   front/side; inside the angkot and under the tree the camera slides from one person to the next instead of cutting.
//   Holds at the important beats; the climax gets the truck film's treatment (silence, flash frames, 7-3-3-7 montage).
// - Everything is a pure function of the frame number.
import React from "react";
import * as THREE from "three";
import { continueRender, delayRender } from "remotion";
import { actAt, FPS, kick, hash, Beat } from "../../lib/acting";
import { Pose, CharSpec, Limb } from "../../lib/toon2";
import { SU, ToonCard } from "../../lib/toonCard";
import { Reel, SceneDef, SetLike, Ctx, V3, withBlur } from "../../lib/scene";
import { wash, vignette, speedLines } from "../cipularang/kit";
import { V, lerp, say, actor, put, reach, walk, cardPt } from "../ladakh/rig";
import { loadModels, hasModels, mdl } from "./models";
import { Field, FieldOpts, BER, ANG, ANG_YAW, ROAD_Z, GATE_X, makeBolt, showBolt, strikeK, pfxBegin, pfxEnd, Bolt } from "./field";
import { Angkot, SEAT_Y, SEAT_R, SEAT_L } from "./angkot";
import { CROWN } from "./beringin";
import { UDIN, DODI, JAJA, HOME, AWAY, HOME_N, AWAY_N, FANS, IBU_KOPI, REMAJA, jerseyEx, refEx, towelEx, sweatEx, shockEx, ringEx, mudEx, soakEx, faintEx, dizzyEx, fanEx, flushEx, both, Ex, headAt } from "./cast";
import { Studio, S_ANG, S_TREE, TREE_P, ANG_P, MINI_A, MINI_B, treeTop } from "./studio";
import { LiveTex } from "../ketindihan2/sets";
import { burst } from "../kopi/fx";

// ---------------- looks ----------------
type G3 = [V3, V3, number];
type Look = Pick<SceneDef, "fog" | "dens" | "bg" | "cInf" | "env" | "exposure" | "bloom" | "sat" | "contrast" | "grade" | "near" | "far" | "night" | "ao" | "cardPull">;
const OUT = { near: 0.05, far: 5000, cInf: 3 };
const DAY: Look = { ...OUT, fog: "#b8cadc", dens: 0.0011, bg: "#9cc4ec", env: 0.42, exposure: 0.0, bloom: 0.5, sat: 0.18, contrast: 0.18, grade: [[0.42, 0.48, 0.62], [0.66, 0.56, 0.44], 0.24] as G3 };
const HOTL: Look = { ...DAY, exposure: 0.03, sat: 0.22, grade: [[0.44, 0.46, 0.58], [0.72, 0.56, 0.4], 0.3] as G3 };
const GATH: Look = { ...OUT, fog: "#9aa4ac", dens: 0.0016, bg: "#8a98a8", env: 0.36, exposure: -0.02, bloom: 0.6, sat: 0.12, contrast: 0.2, grade: [[0.4, 0.46, 0.58], [0.62, 0.58, 0.5], 0.26] as G3 };
const STORM: Look = { ...OUT, fog: "#8e98a2", dens: 0.0032, bg: "#8a949e", env: 0.34, exposure: 0.0, bloom: 0.8, sat: 0.1, contrast: 0.2, grade: [[0.4, 0.46, 0.6], [0.6, 0.6, 0.6], 0.28] as G3 }; // overcast afternoon drizzle (v1 note: "mendung sore gerimis aja")
const AFTER: Look = { ...OUT, fog: "#a8b2bc", dens: 0.0022, bg: "#a4b0bc", env: 0.38, exposure: 0.0, bloom: 0.6, sat: 0.12, contrast: 0.18, grade: [[0.42, 0.48, 0.6], [0.64, 0.6, 0.52], 0.24] as G3 };
const NEXTL: Look = { ...OUT, fog: "#e6d6be", dens: 0.0012, bg: "#c4e0f4", env: 0.45, exposure: 0.03, bloom: 0.7, sat: 0.2, contrast: 0.18, grade: [[0.46, 0.48, 0.6], [0.74, 0.58, 0.4], 0.32] as G3 };
const STUDIO: Look = { near: 0.04, far: 400, cInf: 2.5, fog: "#0c1428", dens: 0.006, bg: "#0c1428", env: 0.22, exposure: 0.0, bloom: 0.95, sat: 0.16, contrast: 0.2, grade: [[0.36, 0.42, 0.66], [0.72, 0.54, 0.4], 0.3] as G3 };
/** inside the angkot: close near plane, flat-depth cards so the benches never slice them */
const CAB = (L: Look, pull = 0.3): Look => ({ ...L, near: 0.02, cInf: 1.6, cardPull: pull });
const OVEN: Look = { ...CAB(HOTL), exposure: 0.05, sat: 0.3, bloom: 0.8, grade: [[0.48, 0.42, 0.5], [0.8, 0.54, 0.34], 0.42] as G3 };

// ---------------- helpers ----------------
const FOC = V(0, 0, 0);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeIO = (u: number) => { const x = clamp01(u); return x * x * (3 - 2 * x); };
const easeO = (u: number) => 1 - (1 - clamp01(u)) ** 3;
const easeI = (u: number) => clamp01(u) ** 3;
const ease5 = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const lv = (a: THREE.Vector3, b: THREE.Vector3, u: number) => a.clone().lerp(b, u);
const v3 = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
const setCam = (cx: Ctx, pos: THREE.Vector3, look: THREE.Vector3, fov: number, focus?: THREE.Vector3, roll = 0) => { const c = cx.cam; c.position.copy(pos); c.up.set(0, 1, 0); c.lookAt(look); if (roll) c.rotateZ(roll); c.fov = fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); FOC.copy(focus ?? look); };
/** camera keys [t, pos, look, fov]: each leg eased (the move settles on every key) */
type K = [number, V3, V3, number];
const keys = (cx: Ctx, t: number, K: K[], focus?: THREE.Vector3 | ((t: number) => THREE.Vector3), roll = 0) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [t0, p0, l0, f0] = K[i], [t1, p1, l1, f1] = K[Math.min(i + 1, K.length - 1)]; const u = t1 > t0 ? easeIO((t - t0) / (t1 - t0)) : 1;
  setCam(cx, V(...p0).lerp(V(...p1), u), V(...l0).lerp(V(...l1), u), lerp(f0, f1, u), typeof focus === "function" ? focus(t) : focus, roll); };
/** a continuous glide through points (Catmull-Rom) with one ease over the whole move: swoops that never stop midway */
const cr = (a: number, b: number, c: number, d: number, u: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
const crv = (P: V3[], s: number) => { const n = P.length, i = Math.min(n - 2, Math.floor(s)), u = s - i, g = (k: number) => P[Math.max(0, Math.min(n - 1, k))]; return V(...([0, 1, 2].map((j) => cr(g(i - 1)[j], g(i)[j], g(i + 1)[j], g(i + 2)[j], u)) as V3)); };
const glide = (cx: Ctx, t: number, t0: number, t1: number, pts: [V3, V3, number][], ease = easeIO, focus?: THREE.Vector3 | ((t: number) => THREE.Vector3), roll = 0) => { const u = ease((t - t0) / (t1 - t0)), s = u * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(s));
  setCam(cx, crv(pts.map((p) => p[0]), s), crv(pts.map((p) => p[1]), s), lerp(pts[k][2], pts[k + 1][2], s - k), typeof focus === "function" ? focus(t) : focus, roll); };
/** shake the view after t0, decaying */
const jolt = (cam: THREE.Camera, t: number, t0: number, amp: number, f = 9) => { const a = t - t0; if (a < 0 || a > 1.4) return; const k = amp * Math.exp(-a * 4.5); cam.rotateX(k * Math.sin(a * f * 6.3)); cam.rotateZ(k * 0.6 * Math.sin(a * f * 4.7 + 1)); cam.updateMatrixWorld(); };
/** a hand-held drift (tiny, deterministic) */
const drift = (cam: THREE.Camera, t: number, k: number) => { if (k <= 0) return; cam.rotateX(k * 0.0012 * (Math.sin(t * 1.3) + 0.5 * Math.sin(t * 2.9 + 1))); cam.rotateY(k * 0.0012 * Math.sin(t * 1.1 + 2)); cam.updateMatrixWorld(); };
const PH: SceneDef["keys"] = [{ t: 0, pos: [0, 5, 10], look: [0, 0, 0], fov: 40 }, { t: 999, pos: [0, 5, 10], look: [0, 0, 0], fov: 40 }];
type FK = Field & { far?: Map<number, ToonCard>; xtra?: Record<string, unknown> };
type Act = (cx: Ctx, k: FK, t: number) => void;
const sc = (from: number, to: number, L: Look, mk: () => SetLike, act: Act, o: Partial<SceneDef> = {}): SceneDef => ({ from, to, ...L, mk, keys: PH, focus: () => FOC.toArray() as V3,
  act: (cx) => { const k = cx.set as unknown as FK; if (k.fx) pfxBegin(k.fx); act(cx, k, cx.t); if (k.fx) pfxEnd(k.fx); }, ...o });
const field = (o: FieldOpts, extra?: (k: FK) => void) => () => { const k = new Field(o) as FK; extra?.(k); return k as unknown as SetLike; };

// ---------------- cards ----------------
type LitMode = "day" | "gather" | "storm" | "hot" | "after" | "morn" | "studio" | "cab";
const lit = (c: ToonCard, m: LitMode) => { const s: Record<LitMode, [number, string, string]> = { day: [0.42, "255,236,206", "60,80,150"], gather: [0.55, "230,232,236", "50,60,90"], storm: [0.5, "220,226,238", "50,60,92"],
  hot: [0.45, "255,214,170", "120,60,60"], after: [0.5, "235,238,240", "60,70,100"], morn: [0.42, "255,226,180", "70,90,150"], studio: [0.6, "190,210,255", "20,24,60"], cab: [0.5, "255,222,190", "60,60,120"] }; const [sh, l, d] = s[m]; c.shade = sh; c.liftCol = l; c.shadeCol = d; };
const SIT: [Limb, Limb] = [{ a: [-16, 22], b: [-10, -150] }, { a: [16, 22], b: [10, -150] }];
const seated = (P: Pose): Pose => ({ ...P, legs: SIT });
/** hands in the lap (seated, storm rule): both forearms forward onto the thighs */
const lap = (P: Pose): Pose => ({ ...P, arms: [{ a: [-30, 70], b: [8, 110] }, { a: [30, 70], b: [-8, 110] }] as [Limb, Limb] });
/** ducking to climb into the angkot: hips drop, knees bend outward (k 0..1) */
const crouch = (P: Pose, S: CharSpec, k: number): Pose => ({ ...P, bob: P.bob + Math.min(2, k) * 0.42 * S.legLen, legs: [{ a: [-70 * k, -8 * k], b: [-10 * k, 0] }, { a: [70 * k, -8 * k], b: [10 * k, 0] }] as [Limb, Limb] });
const tame = (P: Pose): Pose => ({ ...P, head: { ...P.head, sx: Math.min(P.head.sx, 1.04), sy: Math.min(P.head.sy, 1.06), dy: Math.max(P.head.dy, -6) } });
const beats = (seed: number, b: Beat[], words: ReturnType<typeof say> = []) => actor(seed, b, words);
const UX = (k = 0) => (k > 0 ? sweatEx(UDIN, k, Math.min(1, k)) : undefined); // no towel: in v1 it read as a pole through him
const DX = (num = 9) => jerseyEx(DODI, num);
/** a far (cheaper, half-resolution) card for crowds */
const farCard = (cx: Ctx, k: FK, i: number) => { k.far ??= new Map(); let c = k.far.get(i); if (!c) { c = new ToonCard(k.root, 1); c.shade = 0.35; k.far.set(i, c); } return c; };
const stand = (cx: Ctx, c: ToonCard, S: CharSpec, P: Pose, p: THREE.Vector3, ex: Ex | undefined, m: LitMode, contact = true, scale = 1) => { lit(c, m); c.update(S, tame(P), p.x, p.z, cx.cam, cx.set.sunDir, scale, p.y, ex); c.contact.visible = contact && p.y < 0.05; return c; };
const hideCards = (cx: Ctx, ...ids: number[]) => ids.forEach((i) => cx.card(i).setVisible(false));
/** seated in the angkot on a bench point (angkot-local [x, z]); y = seat top */
const inAng = (cx: Ctx, i: number, A: Angkot, S: CharSpec, P0: Pose, xz: [number, number], ex: Ex | undefined, m: LitMode, hands: [THREE.Vector3 | null, THREE.Vector3 | null] = [null, null], scale = 1) => {
  const c = cx.card(i); lit(c, m); const sp = A.w([xz[0], SEAT_Y + 0.02 - S.legLen * SU * scale, xz[1]]); let P = tame(seated(P0));
  if (hands[0] || hands[1]) { put(c, S, P, sp.x, sp.z, cx, sp.y, ex); if (hands[0]) P = reach(c, S, P, 0, hands[0], sp.x, sp.z, cx, sp.y, ex); if (hands[1]) P = reach(c, S, P, 1, hands[1], sp.x, sp.z, cx, sp.y, ex); }
  else c.update(S, P, sp.x, sp.z, cx.cam, cx.set.sunDir, scale, sp.y, ex); c.contact.visible = false; return c; };
/** where Udin and Dodi sit (angkot-local x, z) */
const U_SEAT: [number, number] = [SEAT_R.x, 0.15], D_SEAT: [number, number] = [SEAT_L.x, 0.75];
/** a point in the parked angkot's frame (world) */
const aw = (k: FK, p: V3) => k.A.w(p);
/** the same, before the set exists (for shadow boxes): angkot-local (x, z) on the ground */
const aw0 = (x: number, z: number): V3 => [ANG[0] - z, 0, ANG[2] + x];
/** the cabin fill light near the camera (cards are self-lit; the 3D interior needs a fill) */
const cabFill = (k: FK, p: THREE.Vector3, I = 1.2, col = "#fff0dc") => { k.fill.position.copy(p); k.fill.intensity = I; k.fill.color.set(col); k.fill.distance = 6; };
/** a ball rolling from a to b between t0 and t1 (spins with distance) */
const rollBall = (k: FK, t: number, t0: number, t1: number, a: V3, b: V3, ease = easeO) => { const u = ease((t - t0) / (t1 - t0)), p = V(...a).lerp(V(...b), u); k.ball.position.set(p.x, 0.11 + p.y, p.z); const d = V(...a).distanceTo(V(...b)) * u; k.ball.rotation.set(d / 0.11, 0.6, 0); };
/** foot-on-ball point for a dribbler at x, z heading dir (radians) */
const players = (cx: Ctx, k: FK, t: number, list: { S: CharSpec; n: number; home: boolean; p: [number, number]; v?: [number, number]; ph?: number; look?: [number, number]; mood?: Beat["mood"]; arms?: Beat["arms"]; far?: boolean }[], m: LitMode, base = 10) => {
  list.forEach((q, j) => { const x = q.p[0] + (q.v?.[0] ?? 0) * t, z = q.p[1] + (q.v?.[1] ?? 0) * t, mv = Math.hypot(q.v?.[0] ?? 0, q.v?.[1] ?? 0) > 0.05; let P = actAt(beats(base + j, [{ t: 0, mood: q.mood ?? "neutral", arms: q.arms ?? ["rest", "rest"], look: q.look ?? [0, 0] }]), t);
    if (mv) P = walk(P, t * 1.6 + (q.ph ?? j * 0.37), Math.min(1.2, Math.hypot(q.v![0], q.v![1]) / 3)); const c = q.far ? farCard(cx, k, base + j) : cx.card(base + j); stand(cx, c, q.S, P, V(x, 0, z), jerseyEx(q.S, q.n, q.home ? "#f4f2ec" : "#f2d21a"), m); }); };

// ======================================================================================
// ACT 1: the hook (bright day, the storm bank far over the sawah)
// ======================================================================================
// P1 0 - 2.5 "Tiap guntur pertama terdengar di lapangan,": high over the match, the camera sinks and swings round toward the
// dark bank over the sawah; a far flash inside the cloud on "guntur"; it lands low behind the green angkot.
const PLAY1 = (t: number) => [
  { S: HOME[0], n: HOME_N[0], home: true, p: [-6, -4] as [number, number], v: [2.2, 0.6] as [number, number] }, { S: AWAY[0], n: AWAY_N[0], home: false, p: [-3, -2] as [number, number], v: [2.0, 0.3] as [number, number] },
  { S: DODI, n: 9, home: true, p: [-1, 1] as [number, number], v: [2.6, -0.2] as [number, number] }, { S: AWAY[1], n: AWAY_N[1], home: false, p: [4, 3] as [number, number], v: [-0.6, -0.8] as [number, number] },
  { S: HOME[1], n: HOME_N[1], home: true, p: [-10, 6] as [number, number], v: [1.6, 0] as [number, number] }, { S: AWAY[2], n: AWAY_N[2], home: false, p: [9, -6] as [number, number], v: [-1, 0.5] as [number, number] }].map((q) => ({ ...q, far: true })).slice(0, t < 0 ? 0 : 6);
const DOD = (S: CharSpec) => S === DODI;
const P1 = sc(0, 2.5, DAY, field({ look: "day", shadowAt: [0, 0, 6], shadowSize: 40 }), (cx, k, t) => {
  glide(cx, t, 0, 2.5, [[[34, 34, 62], [-2, 0, -14], 44], [[38, 14, 50], [-4, 2, -20], 42], [[30, 3.2, 40], [-6, 4, -40], 40]], easeIO);
  players(cx, k, t, PLAY1(t).map((q) => (DOD(q.S) ? { ...q, far: true } : q)), "day", 20); rollBall(k, t, 0, 2.5, [0.4, 0, 1.2], [5.6, 0, 0.6], (u) => u);
  const f = Math.max(strikeK(t, 1.25, 0.3), 0.6 * strikeK(t, 1.5, 0.25)); k.flash(0.12 * f, f * 0.9);
  // Udin by the angkot, watching the match from a monobloc chair
  stand(cx, cx.card(0), UDIN, seated(actAt(beats(1, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.4, 0.05] }, { t: 1.4, mood: "neutral", look: [0.2, -0.25] }]), t)), aw(k, [-1.6, 0.47 - UDIN.legLen * SU + 0.02, 0.4]), UX(), "day", false); drift(cx.cam, t, 0.5); });

// P2 2.5 - 4.7 "Pak Udin langsung masuk ke angkotnya.": low tracking: he gets up off his chair, walks to the side door, slides
// it open and climbs in
const FLOOR_Y = 0.6;
const withChair = (k: FK) => { const c = mdl("chair"); c.position.copy(k.A.w([-1.7, 0, 0.7])); c.rotation.y = Math.PI * 0.9; k.root.add(c); k.xtra = { chair: c }; };
const UP2 = beats(2, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [0.5, -0.15] }, { t: 0.35, mood: "neutral", look: [0.7, 0.02] }]);
const P2 = sc(2.5, 4.7, DAY, field({ look: "day", shadowAt: ANG, shadowSize: 14 }, withChair), (cx, k, t) => {
  glide(cx, t, 0, 2.2, [[v3(aw(k, [-5.4, 0.5, 3.6])), v3(aw(k, [-1.4, 1.0, 0.5])), 40], [v3(aw(k, [-4.8, 0.65, 1.4])), v3(aw(k, [-1.0, 1.1, -0.1])), 38], [v3(aw(k, [-3.9, 1.0, -1.7])), v3(aw(k, [-0.4, 1.3, -0.45])), 36]], easeIO);
  // up off the chair, to the side door, slide it open, duck in through the gap (never through the body), sit on the bench
  const chair = aw(k, [-1.75, 0, 0.12]) /* already up, beside his chair (clear of it) */, door = aw(k, [-1.25, 0, -0.5]), sill = aw(k, [-0.55, 0, -0.5]), aisle = aw(k, [0.2, 0, -0.45]); const w0 = 0.25, w1 = 1.0, u = easeIO((t - w0) / (w1 - w0));
  const dk = easeIO((t - 0.95) / 0.3); k.A.setDoor(dk); const P0 = actAt(UP2, t), c = cx.card(0);
  if (t < w0) stand(cx, c, UDIN, P0, chair, UX(), "day");
  else if (t < 1.3) { const p = lv(chair, door, u), P = u < 0.999 ? walk(P0, (t - w0) * 1.9, 1) : P0; stand(cx, c, UDIN, P, p, UX(), "day");
    if (t > 0.9) reach(c, UDIN, tame(P), 1, aw(k, [-0.92, 1.05, -0.12 + 0.9 * dk]), p.x, p.z, cx, 0, UX()); }
  else if (t < 1.85) { const s1 = easeIO((t - 1.3) / 0.25), s2 = easeIO((t - 1.55) / 0.3), p = lv(lv(door, sill, s1), aisle, s2), y = (FLOOR_Y - 0.02) * easeIO((t - 1.32) / 0.2);
    stand(cx, c, UDIN, crouch(walk(P0, (t - 1.3) * 2, 0.6), UDIN, easeIO((t - 1.3) / 0.15)), V(p.x, y, p.z), UX(), "day", false); }
  else inAng(cx, 0, k.A, UDIN, P0, [SEAT_R.x, -0.4], UX(), "day");
  players(cx, k, t, PLAY1(t), "day", 20); drift(cx.cam, t, 0.6); });

// P3 4.7 - 7.05 "Semua jendela ditutup rapat.": outside, a dolly along the angkot's right side: pane after pane slams shut
// (Udin's hand from inside, a white tick on each slam), ending on his flat face behind the closed glass
const P3 = sc(4.7, 7.05, DAY, field({ look: "day", shadowAt: ANG, shadowSize: 10 }), (cx, k, t) => {
  const T = [1.5, 0.95, 0.42, 0.0]; // slot 3 (rear) first ... slot 0 (front door) last; left side already shut
  k.A.setWin((i, S) => (S.side < 0 ? 0 : 1 - easeIO((t - T[i]) / 0.16))); k.A.setDoor(0);
  glide(cx, t, 0, 2.35, [[v3(aw(k, [2.6, 1.55, 2.6])), v3(aw(k, [0.7, 1.5, 1.2])), 40], [v3(aw(k, [2.3, 1.5, 1.0])), v3(aw(k, [0.7, 1.45, 0.2])), 38], [v3(aw(k, [1.9, 1.5, -0.2])), v3(aw(k, [0.5, 1.42, -0.45])), 34]], easeIO, aw(k, [0.75, 1.5, 0.2]));
  // Udin scoots along the bench toward the front, his right hand pushing each pane shut
  const z = lerp(1.55, -0.35, easeIO((t - 0.1) / 1.6)); const slot = t < 0.2 ? 3 : t < 0.65 ? 2 : t < 1.2 ? 1 : 0, S = k.A.slots[slot], m = S.slide.position.z;
  const handOn = t < 1.75 ? 1 : 1 - easeIO((t - 1.75) / 0.25); const P = actAt(beats(3, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [0.85, 0.05] }, { t: 1.8, mood: "neutral", look: [0.7, 0.0] }]), t);
  inAng(cx, 0, k.A, UDIN, t > 1.95 ? lap(P) : P, [SEAT_R.x - 0.05, z], UX(), "day", [null, handOn > 0.05 ? lv(aw(k, [0.45, 1.15, z]), aw(k, [0.78, 1.5, m - 0.2]), handOn) : null]);
  T.forEach((t0, i) => { const a = t - t0 - 0.16; if (a > 0 && a < 0.12) { k.fx.flash.add(aw(k, [0.9, 1.56, k.A.slots[i].z0 + 0.05]), 0.35, 1 - a / 0.12); } });
  [0.16, 0.58, 1.11, 1.66].forEach((t0) => jolt(cx.cam, t, t0, 0.006)); });

// P4 7.05 - 9.45 "Padahal hujannya belum turun.": two players stand puzzled by the sealed angkot on a dry, sunny pitch; crane up
// and back over them to show the sunlight on the field and the dark bank still far away over the sawah
const P4 = sc(7.05, 9.45, DAY, field({ look: "day", shadowAt: aw0(-4, 0), shadowSize: 22 }), (cx, k, t) => {
  const a = aw(k, [-4.2, 0, 1.6]), b = aw(k, [-4.6, 0, -0.9]);
  glide(cx, t, 0, 2.4, [[v3(aw(k, [-8.6, 1.3, 3.4])), v3(aw(k, [-1.0, 1.2, 0.2])), 40], [v3(aw(k, [-10.5, 3.6, 4.6])), v3(aw(k, [-2.0, 1.2, -0.2])), 42], [v3(aw(k, [-13, 7.5, 6.5])), v3(aw(k, [-40, 4.5, -15])), 50]], easeIO, aw(k, [-3, 1.2, 0]));
  inAng(cx, 0, k.A, UDIN, lap(actAt(beats(4, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.6, 0.02] }]), t)), U_SEAT, UX(), "day");
  stand(cx, cx.card(1), HOME[2], actAt(beats(5, [{ t: 0, mood: "suspicious", arms: ["hip", "hip"], look: [0.6, 0.02] }, { t: 1.3, mood: "suspicious", arms: ["hip", "shrug"], look: [0.4, 0] }]), t), a, jerseyEx(HOME[2], HOME_N[2]), "day");
  stand(cx, cx.card(2), AWAY[1], actAt(beats(6, [{ t: 0, mood: "surprised", arms: ["rest", "chin"], look: [0.6, -0.04] }, { t: 1.0, mood: "suspicious", arms: ["rest", "point"], look: [0.7, 0] }]), t), b, jerseyEx(AWAY[1], AWAY_N[1], "#f2d21a"), "day");
  k.ball.position.copy(aw(k, [-4.0, 0.11, 0.4])); drift(cx.cam, t, 0.4); });

// ======================================================================================
// ACT 2: the setup (Agustusan, the drive to the field, Dodi)
// ======================================================================================
// Q1 9.45 - 11.75 "Jadi begini. Tiap Agustusan,": close on a red-white flag over a house, crane down past the umbul-umbul
// to the kampung road and the gapura
const Q1 = sc(9.45, 11.75, DAY, field({ look: "day", shadowAt: [GATE_X - 10, 0, ROAD_Z], shadowSize: 30 }), (cx, k, t) => {
  glide(cx, t, 0, 2.3, [[[GATE_X - 18.5, 4.6, ROAD_Z + 8.5], [GATE_X - 22.6, 3.9, ROAD_Z + 6], 30], [[GATE_X - 14, 3.4, ROAD_Z + 6], [GATE_X - 2, 3.2, ROAD_Z - 1], 40], [[GATE_X - 12, 1.6, ROAD_Z + 2], [GATE_X, 3.0, ROAD_Z - 3], 42]], easeIO);
  // a mother and a boy walking along the road with flags
  const w = (t * 1.2); stand(cx, cx.card(0), FANS[1], walk(actAt(beats(7, [{ t: 0, mood: "story", arms: ["rest", "rest"], look: [0.4, 0] }]), t), w), V(GATE_X - 9 + w * 0.8, 0, ROAD_Z + 1.2), undefined, "day");
  stand(cx, cx.card(1), FANS[5], walk(actAt(beats(8, [{ t: 0, mood: "excited", arms: ["up", "rest"], look: [-0.4, 0] }]), t), w + 0.3), V(GATE_X - 10 + w * 0.8, 0, ROAD_Z + 0.4), undefined, "day", true, 0.78); });

// Q2 11.75 - 13.65 "kampungnya ikut turnamen tarkam.": low orbit past a bamboo goal post: the banner, players warming up
const Q2 = sc(11.75, 13.65, DAY, field({ look: "day", shadowAt: [-4, 0, 16], shadowSize: 22 }), (cx, k, t) => {
  const a = lerp(-0.2, 0.55, easeIO(t / 1.9)), c = V(-3, 1.6, 17); setCam(cx, c.clone().add(V(Math.sin(a) * 11, lerp(0.6, 1.4, easeIO(t / 1.9)), -Math.cos(a) * 11)), V(-3, lerp(2.0, 2.6, easeIO(t / 1.9)), 21.5), 40);
  const L = [{ S: HOME[3], n: HOME_N[3], home: true, p: [-6, 15] as [number, number], v: [0.8, 0] as [number, number] }, { S: HOME[4], n: HOME_N[4], home: true, p: [-1, 14] as [number, number], v: [0, 0] as [number, number], arms: ["up", "up"] as Beat["arms"] },
    { S: AWAY[3], n: AWAY_N[3], home: false, p: [2, 12.5] as [number, number], v: [-0.6, 0.3] as [number, number] }, { S: HOME[0], n: HOME_N[0], home: true, p: [-9, 12.6] as [number, number], v: [0, 0] as [number, number], arms: ["hip", "hip"] as Beat["arms"] }];
  players(cx, k, t, L, "day", 10); rollBall(k, t, 0, 1.9, [-5.5, 0, 14.6], [-2, 0, 14.3]); drift(cx.cam, t, 0.4); });

// Q3 13.65 - 15.6 "Pak Udin yang nyopirin timnya.": the angkot comes down the kampung road straight at a low lens, the team
// waving out of the open windows, sweeps past and turns in under the gapura toward the field
const ROUTE = (t: number) => { // angkot path: along the road (from -x) then right turn through the gate, heading into the field
  const s = 11 * t - 24; if (s < 0) return { p: V(GATE_X + s, 0, ROAD_Z - 1.4), yaw: -Math.PI / 2 }; const a = Math.min(Math.PI / 2, s / 6.5), R = 4.2; const p = V(GATE_X - R * 0 + R * Math.sin(a), 0, ROAD_Z - 1.4 - R * (1 - Math.cos(a)));
  if (s / 6.5 > Math.PI / 2) p.z -= (s - 6.5 * Math.PI / 2); return { p, yaw: -Math.PI / 2 + a }; };
const Q3 = sc(13.65, 15.6, DAY, field({ look: "day", angkot: true, shadowAt: [GATE_X - 4, 0, ROAD_Z], shadowSize: 22 }), (cx, k, t) => {
  const r = ROUTE(t + 0.35); k.A.g.position.copy(r.p); k.A.g.rotation.y = r.yaw; k.A.roll(11 * t, 0); k.A.setWin(1); k.A.setDoor(1); k.A.rock(0.012 * Math.sin(t * 9), 0.006 * Math.sin(t * 7));
  // camera: low by the road verge ahead of it, then whips round as it passes and turns under the gate
  const pa = V(GATE_X - 3.5, 0.45, ROAD_Z - 4.6), look = r.p.clone().add(V(0, 1.1, 0)); const u = easeIO((t - 1.05) / 0.6);
  setCam(cx, pa.clone().add(V(lerp(0, -1.2, u), lerp(0, 0.5, u), 0)), look.clone().lerp(V(GATE_X + 1, 1.6, ROAD_Z - 12), 0.35 * u), lerp(46, 40, easeIO(t / 1.95)), look);
  // the team in the windows (heads + waving arms), Udin at the wheel
  const team: [CharSpec, number, [number, number], boolean][] = [[HOME[0], HOME_N[0], [-0.62, 1.15], true], [HOME[1], HOME_N[1], [-0.62, 0.35], true], [HOME[2], HOME_N[2], [0.6, 1.4], false], [DODI, 9, [0.6, 0.6], false], [HOME[3], HOME_N[3], [-0.6, 1.75], true]];
  team.forEach(([S, n, xz, wave], j) => inAng(cx, 2 + j, k.A, S, actAt(beats(30 + j, [{ t: 0, mood: "excited", arms: [wave ? "up" : "rest", "rest"], look: [0, 0] }]), t + j * 0.2), xz, jerseyEx(S, n), "day"));
  inAng(cx, 0, k.A, UDIN, actAt(beats(9, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.2, 0.02] }]), t), [0.4, -1.42], UX(), "day");
  k.fx.dust.add(k.A.w([0, 0.3, 2.4]), 1.4, 0.4 * clamp01(t), 0); jolt(cx.cam, t, 1.0, 0.006); });

// Q4 15.6 - 18.3 "Anaknya, Dodi, main di depan.": low tracking in front of Dodi as he dribbles upfield, number 9; the camera
// swings round him on "main di depan" (a half orbit) and he shoots past the lens
const KEEPER: CharSpec = { ...AWAY[3], cloth: { ...AWAY[3].cloth, top: "#2a9a4a" } };
const Q4 = sc(15.6, 18.3, DAY, field({ look: "day", shadowAt: [24, 0, 1], shadowSize: 16 }), (cx, k, t) => {
  const x = 21.2 + 0.9 * t, z = 1.0 - 0.05 * t, dp = V(x, 0, z);
  // camera FIRST (cards turn to face it): from the goal mouth over the keeper's shoulder, Dodi coming straight at us
  glide(cx, t, 0, 2.7, [[[29.3, 1.0, 1.3], [22.6, 1.1, 0.95], 38], [[29.0, 0.98, 1.25], [23.1, 1.1, 0.9], 37], [[28.6, 0.95, 1.2], [23.5, 1.1, 0.88], 36]], easeIO, dp.clone().add(V(0, 1.3, 0)));
  // seen from the front (v1 note 5): Dodi drives at goal with the ball, a defender hanging on to his shoulder, a second one
  // closing in, the keeper crouched in his goal, a red teammate calling for it on the far side. Tense faces.
    const P0 = actAt(beats(11, [{ t: 0, mood: "angry", arms: ["rest", "rest"], look: [0.5, 0.06] }, { t: 1.4, mood: "angry", arms: ["rest", "rest"], look: [0.3, 0.1], event: "shockSmall" }]), t);
  const cD = stand(cx, cx.card(0), DODI, walk(P0, t * 2.2, 1.1), dp, DX(), "day"); void cD;
  k.ball.position.set(x + 0.5, 0.11 + 0.03 * Math.abs(Math.sin(t * 6.5)), z - 0.15); k.ball.rotation.set(0, 0, -x / 0.11);
  // defender A: alongside, a hand on Dodi's shoulder (really touching it), leaning into him
  const ap = V(x - 0.25, 0, z - 0.58), PA = walk(actAt(beats(12, [{ t: 0, mood: "angry", arms: ["rest", "rest"], look: [-0.4, 0] }]), t), t * 2.2 + 0.5, 1.0);
  const cA = stand(cx, cx.card(1), AWAY[2], PA, ap, jerseyEx(AWAY[2], AWAY_N[2], "#f2d21a"), "day"); reach(cA, AWAY[2], tame(PA), 0, V(x - 0.08, 1.32, z - 0.2), ap.x, ap.z, cx, 0, jerseyEx(AWAY[2], AWAY_N[2], "#f2d21a"));
  // defender B: closing from the goal side
  const bp = lv(V(25.5, 0, -0.6), V(24.95, 0, 0.5), easeIO(t / 2.2)); stand(cx, cx.card(2), AWAY[0], walk(actAt(beats(16, [{ t: 0, mood: "angry", arms: ["open", "open"], look: [-0.6, 0.04] }]), t), t * 2.4, 1.0), bp, jerseyEx(AWAY[0], AWAY_N[0], "#f2d21a"), "day");
  // the keeper, crouched, arms wide, shuffling
  const kp = V(26.0, 0, 1.38 + 0.08 * Math.sin(t * 2.4)); /* off his line, foreground left */ stand(cx, cx.card(3), KEEPER, crouch(actAt(beats(17, [{ t: 0, mood: "nervous", arms: ["open", "open"], look: [-0.7, 0.06] }]), t), KEEPER, 0.45), kp, jerseyEx(KEEPER, 1, "#f4f2ec"), "day");
  // the red teammate calling for the ball
  stand(cx, cx.card(4), HOME[1], walk(actAt(beats(18, [{ t: 0, mood: "excited", arms: ["up", "rest"], look: [0.4, 0] }]), t), t * 2.4 + 1.1, 1.1), V(18.6 + 0.9 * t, 0, 1.6), jerseyEx(HOME[1], HOME_N[1]), "day");
  // camera: in front of the attack (goal side), a slow push-in that keeps every face toward us
  k.fx.dust.add(V(x - 0.1, 0.1, z), 0.6, 0.35, t); drift(cx.cam, t, 0.4); });

// ======================================================================================
// ACT 3 (the sky greys over): the routine, the referee
// ======================================================================================
const MATCH = (t: number, base: [number, number] = [0, 0]): { S: CharSpec; n: number; home: boolean; p: [number, number]; v: [number, number]; far: boolean }[] => [
  { S: HOME[0], n: HOME_N[0], home: true, p: [base[0] - 6, base[1] - 4], v: [1.6, 0.5], far: true }, { S: AWAY[0], n: AWAY_N[0], home: false, p: [base[0] - 3, base[1] - 2.5], v: [1.4, 0.2], far: true },
  { S: AWAY[1], n: AWAY_N[1], home: false, p: [base[0] + 4, base[1] + 3], v: [-0.6, -0.6], far: true }, { S: HOME[1], n: HOME_N[1], home: true, p: [base[0] - 9, base[1] + 5], v: [1.2, 0], far: true },
  { S: AWAY[2], n: AWAY_N[2], home: false, p: [base[0] + 8, base[1] - 5], v: [-0.8, 0.4], far: true }, { S: HOME[2], n: HOME_N[2], home: true, p: [base[0] + 1, base[1] + 7], v: [0.4, -0.6], far: true }].map((q) => ({ ...q, p: q.p as [number, number], v: [q.v[0] * (t < 99 ? 1 : 0), q.v[1]] as [number, number] }));
// R1 18.3 - 19.95 "Begitu guntur terdengar,": mid-match; the camera tilts up off the players to the grey bank, a flash glows inside it
const R1 = sc(18.3, 19.95, GATH, field({ look: "gather", shadowAt: [0, 0, 0], shadowSize: 30 }), (cx, k, t) => {
  glide(cx, t, 0, 1.65, [[[3, 1.5, 15], [1, 1.3, 2], 40], [[3.3, 1.5, 15.6], [-1, 8, -40], 44], [[3.6, 1.6, 16.2], [-6, 40, -200], 50]], easeIO);
  players(cx, k, t, MATCH(t), "gather", 20); rollBall(k, t, 0, 1.6, [-1, 0, -0.5], [3, 0, 0.5]); const f = strikeK(t, 0.75, 0.4); k.flash(0.15 * f, f); jolt(cx.cam, t, 0.78, 0.004); });

// R2 19.95 - 24.4 "Pak Udin memanggil Dodi keluar lapangan dan menyuruhnya ikut masuk angkot.": over Udin's shoulder at the
// open door: he calls; Dodi stops, trudges off the pitch toward the lens; the camera arcs round as they climb in together
const UR2 = beats(13, [{ t: 0, mood: "neutral", arms: ["up", "rest"], look: [-0.2, -0.05] }, { t: 1.1, mood: "neutral", arms: ["mouthHand", "rest"], look: [-0.25, -0.05] }, { t: 2.0, mood: "neutral", arms: ["point", "rest"], look: [0.2, 0] }, { t: 3.2, mood: "neutral", arms: ["rest", "rest"], look: [0.5, 0] }],
  [...say("Dodi! Masuk!", 0.15, 1.0, [0]), ...say("Masuk angkot!", 1.2, 2.0, [1])]);
const DR2 = beats(14, [{ t: 0, mood: "excited", arms: ["rest", "rest"], look: [0.4, 0] }, { t: 0.7, mood: "surprised", arms: ["rest", "rest"], look: [0.6, 0.02], event: "shockSmall" }, { t: 1.4, mood: "worried", arms: ["shrug", "shrug"], look: [0.5, 0] }, { t: 2.2, mood: "worried", arms: ["rest", "rest"], look: [0.2, 0.1] }]);
const R2 = sc(19.95, 24.4, GATH, field({ look: "gather", shadowAt: aw0(-4, 0), shadowSize: 26 }), (cx, k, t) => {
  k.A.setDoor(1 - easeIO((t - 4.05) / 0.3)); const door = aw(k, [-1.3, 0, -0.5]);
  // Dodi: stops on the pitch near the angkot end, then trudges to the door and climbs in
  const d0 = V(11.5, 0, 18.5), d1 = aw(k, [-1.45, 0, -0.5]), u = easeIO((t - 1.4) / 2.2), dp = lv(d0, d1, u); // door step, centred on the gap (v2 note: he went through the frame)
  const din = t - 3.62, dpp = din <= 0 ? dp : lv(lv(d1, aw(k, [-0.55, 0, -0.5]), easeIO(din / 0.2)), aw(k, [0.05, 0, -0.3]), easeIO((din - 0.2) / 0.16));
  const toDoor = door.clone().sub(d0).setY(0).normalize(), side = V(-toDoor.z, 0, toDoor.x);
  if (t < 1.5) { // A: long lens from the pitch on Udin calling at the open door (slow push)
    const c = d0.clone().addScaledVector(toDoor, 3).addScaledVector(side, 1.2).add(V(0, 1.35, 0)); setCam(cx, c.addScaledVector(toDoor, 0.6 * easeIO(t / 1.5)), door.clone().add(V(0, 1.45, 0)), lerp(24, 21, easeIO(t / 1.5)), door.clone().add(V(0, 1.5, 0))); }
  else if (t < 2.6) { // B: low in front of Dodi, tracking back as he trudges toward the angkot
    const c = dpp.clone().addScaledVector(toDoor, 2.6).addScaledVector(side, -0.7).add(V(0, 0.95, 0)); setCam(cx, c, dpp.clone().add(V(0, 1.2, 0)), 40, dpp.clone().add(V(0, 1.2, 0))); }
  else glide(cx, t, 2.6, 4.45, [[v3(aw(k, [-5.2, 1.2, -3.4])), v3(aw(k, [-1.6, 1.1, 0])), 40], [v3(aw(k, [-4.6, 1.4, -0.6])), v3(aw(k, [-1.1, 1.2, -0.3])), 40], [v3(aw(k, [-4.0, 1.5, 1.6])), v3(aw(k, [-0.9, 1.25, -0.4])), 38]], easeIO, dpp.clone().add(V(0, 1.2, 0)));
  // Dodi: walks to the door step, ducks in through the gap (door -> sill -> aisle), then sits on the left bench
  if (din < 0.36) { const P0 = u > 0 && u < 0.999 || din > 0 ? walk(actAt(DR2, t), (t - 1.4) * 1.5, 0.8) : actAt(DR2, t), y = (FLOOR_Y - 0.02) * easeIO((din - 0.02) / 0.14);
    stand(cx, cx.card(1), DODI, crouch(P0, DODI, easeIO(din / 0.1)), V(dpp.x, y, dpp.z), DX(), "gather", y < 0.05); cx.card(1).setVisible(din < 0.22); /* gone once past the sill (no half-body at the post) */ }
  else inAng(cx, 1, k.A, DODI, actAt(DR2, t), [SEAT_L.x, 1.6], DX(), "gather");
  // Udin calls from the door step, then ducks in first (door -> sill -> aisle) and sits by the door
  const ua = t - 3.15;
  if (ua < 0) stand(cx, cx.card(0), UDIN, actAt(UR2, t), door, UX(), "gather");
  else if (ua < 0.4) { const up = lv(lv(door, aw(k, [-0.55, 0, -0.5]), easeIO(ua / 0.2)), aw(k, [0.2, 0, -0.6]), easeIO((ua - 0.2) / 0.18)), y = (FLOOR_Y - 0.02) * easeIO((ua - 0.02) / 0.14);
    stand(cx, cx.card(0), UDIN, crouch(walk(actAt(UR2, t), ua * 2, 0.6), UDIN, easeIO(ua / 0.1)), V(up.x, y, up.z), UX(), "gather", y < 0.05); cx.card(0).setVisible(ua < 0.24); }
  else inAng(cx, 0, k.A, UDIN, actAt(UR2, t), [SEAT_R.x, -0.4], UX(), "gather");
  players(cx, k, t, MATCH(99).slice(0, 4), "gather", 20); }, { cuts: [1.5, 2.6] });

// R3 24.4 - 26.1 "Pertandingannya belum selesai.": high and still-ish: the players stand around, the ball rolls to a stop, a gap where Dodi was
const R3 = sc(24.4, 26.1, GATH, field({ look: "gather", shadowAt: [0, 0, 0], shadowSize: 30 }), (cx, k, t) => {
  glide(cx, t, 0, 1.7, [[[2, 9, 15], [0, 0, 0], 40], [[3, 12, 19], [0, 0, -1], 42]], easeIO);
  const L = MATCH(99).map((q, j) => ({ ...q, v: [0, 0] as [number, number], mood: (j % 2 ? "suspicious" : "worried") as Beat["mood"], arms: (j % 3 === 0 ? ["hip", "hip"] : j % 3 === 1 ? ["shrug", "shrug"] : ["rest", "chin"]) as Beat["arms"], look: [0.6, 0.1] as [number, number] }));
  players(cx, k, t, L, "gather", 20); rollBall(k, t, 0, 1.4, [0, 0, 0], [1.4, 0, 0.6]);
  stand(cx, farCard(cx, k, 40), JAJA, actAt(beats(15, [{ t: 0, mood: "suspicious", arms: ["hip", "hip"], look: [0.5, 0.05] }]), t), V(-2, 0, 2), refEx(JAJA), "gather"); });

// R4 26.1 - 30.25 "Wasitnya, Bang Jaja, sampai meniup peluit ke arah angkot.": a low half-orbit round Bang Jaja, hands on hips;
// cut over his shoulder as he blows hard toward the far angkot, whistle rings rolling out, the lens pushing past him
const JR4 = beats(16, [{ t: 0, mood: "smug", arms: ["hip", "hip"], look: [0.3, -0.1] }, { t: 1.2, mood: "smug", arms: ["hip", "hip"], look: [0.6, 0], nod: 1 }, { t: 1.9, mood: "angry", arms: ["hip", "mouthHand"], look: [0.9, 0] }, { t: 2.3, mood: "angry", arms: ["point", "mouthHand"], look: [0.9, 0], event: "shockSmall" }]);
const R4 = sc(26.1, 30.25, GATH, field({ look: "gather", shadowAt: [2, 0, 6], shadowSize: 18 }), (cx, k, t) => {
  const jp = V(2, 0, 6); const P = actAt(JR4, t), blow = t > 2.05;
  if (t < 2.0) { const a = lerp(-1.9, -0.9, easeIO(t / 2.0)); setCam(cx, jp.clone().add(V(Math.cos(a) * 3.2, lerp(0.35, 0.55, easeIO(t / 2)), Math.sin(a) * 3.2)), jp.clone().add(V(0, 1.45, 0)), 40, jp.clone().add(V(0, 1.5, 0))); }
  else { const u = easeIO((t - 2.0) / 2.15), dir = aw(k, [0, 1.2, 0]).sub(jp).setY(0).normalize(); const side = V(-dir.z, 0, dir.x);
    setCam(cx, jp.clone().addScaledVector(dir, lerp(-1.6, -0.4, u)).addScaledVector(side, 0.55).add(V(0, 1.75, 0)), aw(k, [0, 1.2, 0]), lerp(38, 22, u), aw(k, [0, 1.2, 0])); }
  stand(cx, cx.card(0), JAJA, P, jp, refEx(JAJA, blow ? 1 : 0), "gather");
  if (blow) { const c = cx.card(0), [hx, hy] = headAt(JAJA, tame(P)); const m = cardPt(c, hx + JAJA.R * 0.3, hy + JAJA.R * 0.5), dir = aw(k, [0, 1.4, 0]).sub(m).normalize();
    for (let i = 0; i < 4; i++) { const a = ((t - 2.05) * 3 + i / 4) % 1; { const rp = m.clone().addScaledVector(dir, 0.3 + 2.5 * a); const near = clamp01((rp.distanceTo(cx.cam.position) - 1.6) / 0.8); if (near > 0) k.fx.ring.add(rp, 0.06 + 0.22 * a, 0.7 * (1 - a) * near, i * 1.7); }; } jolt(cx.cam, t, 2.08, 0.008); }
  players(cx, k, t, MATCH(99).slice(0, 4), "gather", 20); stand(cx, cx.card(1), DODI, actAt(beats(17, [{ t: 0, mood: "worried", arms: ["rest", "rest"] }]), t), aw(k, [-2.6, 0, 0.4]), DX(), "gather"); cx.card(1).setVisible(t > 2.0); }, { cuts: [2.0] });

// R5 30.25 - 33.4 "'Pak! Petirnya di langit, bukan di lapangan!'": inside, from the back of the cabin: on Udin's flat face, then
// the camera slides across the aisle to the door window where Bang Jaja shouts through the glass (sky up, pitch down)
const JR5 = beats(18, [{ t: 0, mood: "angry", arms: ["rest", "mouthHand"], look: [0.1, 0] }, { t: 1.1, mood: "angry", arms: ["rest", "rest"], look: [0.1, -0.12] }, { t: 1.9, mood: "angry", arms: ["rest", "rest"], look: [0.1, 0.12], event: "shockSmall" }],
  [...say("Pak!", 0.1, 0.5, [0]), ...say("Petirnya di langit,", 0.62, 1.7, [2]), ...say("bukan di lapangan!", 1.85, 2.9, [2])]);
const R5 = sc(30.25, 33.4, CAB(GATH), field({ look: "gather", shadowAt: ANG, shadowSize: 10 }), (cx, k, t) => {
  k.A.setWin(0); k.A.setDoor(0); const u = easeIO((t - 0.45) / 0.8);
  setCam(cx, lv(aw(k, [-0.3, 1.45, 1.1]), aw(k, [0.2, 1.5, -0.3]), u), lv(aw(k, [0.52, 1.45, 0.15]), aw(k, [-0.86, 1.58, -0.5]), u), 44, lv(aw(k, [0.52, 1.5, 0.15]), aw(k, [-1.15, 1.6, -0.45]), u)); drift(cx.cam, t, 0.5);
  cabFill(k, aw(k, [0, 1.75, 1.2]), 1.0);
  inAng(cx, 0, k.A, UDIN, lap(actAt(beats(19, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [0.3, 0.02] }]), t)), U_SEAT, UX(), "cab");
  inAng(cx, 1, k.A, DODI, lap(actAt(beats(20, [{ t: 0, mood: "worried", arms: ["rest", "rest"], look: [-0.5, 0] }, { t: 1.0, mood: "nervous", look: [-0.7, 0.05] }]), t)), [SEAT_L.x, 1.55], DX(), "cab");
  // outside on the door step, his face filling the door glass; real depth (not pulled) so the door hides his body
  const cj = cx.card(2); cj.depthPull = 0; stand(cx, cj, JAJA, actAt(JR5, t), aw(k, [-1.1, 0.2, -0.5]), refEx(JAJA), "gather", false); });

// R6 33.4 - 35.55 "Lalu dia mengetuk kaca angkot.": close outside the door window: his knuckles rap the glass (a tick on each
// knock); focus racks from the hand to Udin's flat face inside
const R6 = sc(33.4, 35.55, GATH, field({ look: "gather", shadowAt: ANG, shadowSize: 8 }), (cx, k, t) => {
  k.A.setWin(0); k.A.setDoor(0); const glass = (z: number) => aw(k, [-0.87, 1.58, z]);
  const rack = easeIO((t - 1.1) / 0.5); setCam(cx, aw(k, [lerp(-2.9, -2.6, t / 2.15), 1.7, lerp(-1.35, -1.2, t / 2.15)]), lv(glass(-0.42), aw(k, [0.5, 1.55, 0.1]), 0.2 + 0.25 * rack), 40, lv(glass(-0.42), aw(k, [0.52, 1.55, 0.15]), rack));
  const knock = [0.35, 0.62, 0.89], ph = knock.reduce((m, k0) => { const a = t - k0; return a > -0.12 && a < 0.12 ? Math.max(m, 1 - Math.abs(a) / 0.12) : m; }, 0);
  const c = stand(cx, cx.card(0), JAJA, actAt(beats(21, [{ t: 0, mood: "angry", arms: ["rest", "point"], look: [0.85, 0] }]), t), aw(k, [-1.5, 0, -0.1]), refEx(JAJA), "gather");
  reach(c, JAJA, tame(actAt(beats(21, [{ t: 0, mood: "angry", arms: ["rest", "point"], look: [0.85, 0] }]), t)), 1, glass(-0.42).add(V(0, 0, 0)).add(aw(k, [-1, 0, 0]).sub(aw(k, [0, 0, 0])).multiplyScalar(0.12 * (1 - ph))), aw(k, [-1.5, 0, -0.1]).x, aw(k, [-1.5, 0, -0.1]).z, cx, 0, refEx(JAJA));
  knock.forEach((k0) => { const a = t - k0; if (a > 0 && a < 0.14) { k.fx.flash.add(glass(-0.42).add(V(0, 0, 0)), 0.22, 1 - a / 0.14); k.fx.ring.add(glass(-0.42), 0.12 + 0.5 * a / 0.14, 0.8 * (1 - a / 0.14), k0); } });
  inAng(cx, 1, k.A, UDIN, lap(actAt(beats(22, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.7, 0.02] }]), t)), U_SEAT, UX(), "gather"); });

// R7 35.55 - 39.5 "'Pak, ini angkot besi semua. Besi itu narik petir.'": a quarter orbit round the angkot's nose with Bang Jaja
// in front of it: he slaps the body ("besi semua"), points at the sky, then pulls his hand down onto the roof ("narik petir")
const JR7 = beats(23, [{ t: 0, mood: "story", arms: ["rest", "open"], look: [0.4, 0] }, { t: 0.55, mood: "story", arms: ["rest", "open"], look: [0.5, 0.1] }, { t: 2.2, mood: "angry", arms: ["rest", "up"], look: [0.3, -0.15], event: "shockSmall" }, { t: 3.0, mood: "suspicious", arms: ["rest", "point"], look: [0.6, 0.1] }],
  [...say("Pak, ini angkot besi semua.", 0.1, 2.1, [3]), ...say("Besi itu narik petir.", 2.35, 3.45, [3])]);
const R7 = sc(35.55, 39.5, GATH, field({ look: "gather", shadowAt: ANG, shadowSize: 12 }), (cx, k, t) => {
  k.A.setWin(0); k.A.setDoor(0); const jp = aw(k, [-1.45, 0, -1.6]);
  glide(cx, t, 0, 3.95, [[v3(aw(k, [-3.6, 1.5, -4.2])), v3(aw(k, [-1.0, 1.4, -1.0])), 40], [v3(aw(k, [-4.4, 1.9, -1.6])), v3(aw(k, [-1.1, 1.5, -0.8])), 40], [v3(aw(k, [-3.8, 2.4, 1.2])), v3(aw(k, [-1.1, 1.5, -1.2])), 38]], easeIO, jp.clone().add(V(0, 1.5, 0)));
  const P = actAt(JR7, t), c = stand(cx, cx.card(0), JAJA, P, jp, refEx(JAJA), "gather"); const slap = [0.75, 1.3];
  if (t > 0.55 && t < 1.7) { const hit = slap.reduce((m, s0) => Math.max(m, Math.max(0, 1 - Math.abs(t - s0) / 0.18)), 0); reach(c, JAJA, tame(P), 1, aw(k, [-0.86, 1.05 + 0.1 * (1 - hit), -1.4]), jp.x, jp.z, cx, 0, refEx(JAJA)); }
  if (t > 3.0) { const d = easeIO((t - 3.0) / 0.4); reach(c, JAJA, tame(P), 1, lv(jp.clone().add(V(0, 2.3, 0)), aw(k, [-0.86, 2.12, -1.5]), d), jp.x, jp.z, cx, 0, refEx(JAJA)); }
  slap.forEach((s0) => { const a = t - s0; if (a > 0 && a < 0.12) { k.fx.flash.add(aw(k, [-0.88, 1.05, -1.4]), 0.28, 1 - a / 0.12); jolt(cx.cam, t, s0, 0.006); } });
  inAng(cx, 1, k.A, UDIN, lap(actAt(beats(24, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.5, 0.02] }]), t)), U_SEAT, UX(), "gather"); });

// R8 39.5 - 43.2 "'Neduh di bawah beringin, Pak. Kayu. Adem.'": he points away; a whip pan to the giant beringin with people
// in its shade; a slow crane up its trunk ("Kayu") into the cool canopy ("Adem")
const JR8 = beats(25, [{ t: 0, mood: "story", arms: ["rest", "point"], look: [-0.3, 0] }, { t: 0.4, mood: "smug", arms: ["rest", "point"], look: [-0.6, -0.05] }], say("Neduh di bawah beringin, Pak.", 0.24, 1.9, [3]));
const R8 = sc(39.5, 43.2, GATH, field({ look: "gather", shadowAt: [BER[0], 0, BER[2] + 4], shadowSize: 22 }), (cx, k, t) => {
  const jp = aw(k, [-1.6, 0, -1.4]), tr = V(BER[0], 0, BER[2]);
  if (t < 0.95) { const w = easeI(clamp01((t - 0.55) / 0.4)); const pos = lv(aw(k, [-3.7, 1.6, -0.3]), aw(k, [-3.5, 1.55, -0.6]), t / 0.95), look = lv(jp.clone().add(V(0, 1.5, 0)), tr.clone().add(V(0, 6, 0)), w); setCam(cx, pos, look, lerp(36, 30, w), jp.clone().add(V(0, 1.5, 0))); drift(cx.cam, t, 0.5); }
  else { const u = (t - 0.95) / 2.75; glide(cx, u, 0, 1, [[[BER[0] + 3.0, 1.3, BER[2] + 12], [BER[0] + 1, 1.5, BER[2] + 3], 40], [[BER[0] + 4.5, 3.0, BER[2] + 17], [BER[0], 6.5, BER[2]], 44], [[BER[0] + 6, 5.0, BER[2] + 25], [BER[0], 9.5, BER[2]], 50]], easeO); }
  stand(cx, cx.card(0), JAJA, actAt(JR8, t), jp, refEx(JAJA), "gather"); cx.card(0).setVisible(t < 0.95);
  k.fill.position.set(BER[0] + 2, 2.5, BER[2] + 8); k.fill.intensity = t > 0.95 ? 10 : 0; k.fill.distance = 16; k.fill.color.set("#fff2dc");
  // people standing in the shade on the bare soil (far cards), chatting
  const standers: [CharSpec, number, number][] = [[FANS[0], 0.2, 6.0], [FANS[1], 1.6, 6.6], [FANS[4], 2.8, 5.8], [IBU_KOPI, 1.0, 5.2], [FANS[2], -1.4, 5.6], [FANS[3], 3.9, 6.4], [HOME[3], -0.6, 6.8]];
  standers.forEach(([S, dx, dz], j) => { const c = farCard(cx, k, 50 + j); stand(cx, c, S, actAt(beats(26 + j, [{ t: 0, mood: j % 2 ? "laugh" : "story", arms: j % 3 ? ["rest", "chest"] : ["hip", "rest"], look: [0.3, 0] }]), t + j), V(BER[0] + dx, 0, BER[2] + dz), S === HOME[3] ? jerseyEx(S, HOME_N[3]) : undefined, "gather"); c.setVisible(t > 0.6); });
  if (t > 0.55 && t < 0.95) k.fx.ov.show(cx.cam, `wh${Math.round(t * 30)}`, (g, w, h) => speedLines(g, w, h, Math.sin(Math.PI * (t - 0.55) / 0.4), Math.round(t * 30))); });

// ======================================================================================
// ACT 4 (hot sun): the mocking, the oven
// ======================================================================================
/** the phone screen: a generic short-video app (no real logo), with the clip of the angkot and a caption */
const phoneUI = (g: CanvasRenderingContext2D, w: number, h: number, t: number, likes: number) => { const sky = g.createLinearGradient(0, 0, 0, h * 0.55); sky.addColorStop(0, "#5a6a88"); sky.addColorStop(1, "#b4bcc4"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = "#5a8a3a"; g.fillRect(0, h * 0.55, w, h * 0.45); g.fillStyle = "rgba(60,72,92,0.55)"; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(w * (i / 6), h * 0.2 + 18 * Math.sin(i * 2), w * 0.2, h * 0.05, 0, 0, 7); g.fill(); }
  // the angkot (drawn), closed up in the middle of the field
  const ax = w * 0.5, ay = h * 0.56; g.fillStyle = "#2e9e5a"; g.beginPath(); g.roundRect(ax - w * 0.3, ay - h * 0.14, w * 0.6, h * 0.13, 12); g.fill(); g.fillStyle = "#b8d0dc"; for (let i = 0; i < 4; i++) g.fillRect(ax - w * 0.27 + i * w * 0.135, ay - h * 0.125, w * 0.11, h * 0.05);
  g.fillStyle = "#f2c230"; g.fillRect(ax - w * 0.3, ay - h * 0.055, w * 0.6, 8); g.fillStyle = "#1a1a1c"; for (const s of [-1, 1]) { g.beginPath(); g.arc(ax + s * w * 0.18, ay - h * 0.01, w * 0.05, 0, 7); g.fill(); }
  g.fillStyle = "#fbf9f6"; g.beginPath(); g.arc(ax - w * 0.13, ay - h * 0.1, 14, 0, 7); g.fill(); g.strokeStyle = "#1a1416"; g.lineWidth = 3; g.stroke();
  // UI: top tabs, right icons with counts, bottom caption, progress bar
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 0, w, 70); g.fillStyle = "#fff"; g.font = "bold 30px Arial"; g.textAlign = "center"; g.fillText("Mengikuti   |   Untuk Anda", w / 2, 48);
  const icons: [string, string][] = [["heart", `${(likes / 1000).toFixed(1)}rb`], ["chat", "2.403"], ["share", "8.118"]]; icons.forEach(([ic, n], i) => { const x = w - 62, y = h * 0.48 + i * 120; g.fillStyle = ic === "heart" ? "#ff3a5a" : "#ffffff";
    if (ic === "heart") { g.beginPath(); g.moveTo(x, y + 26); g.bezierCurveTo(x - 36, y, x - 22, y - 30, x, y - 12); g.bezierCurveTo(x + 22, y - 30, x + 36, y, x, y + 26); g.fill(); } else if (ic === "chat") { g.beginPath(); g.ellipse(x, y, 30, 24, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 14, y + 18); g.lineTo(x - 22, y + 34); g.lineTo(x, y + 20); g.fill(); } else { g.beginPath(); g.moveTo(x - 24, y + 20); g.lineTo(x + 26, y - 6); g.lineTo(x - 24, y - 30); g.lineTo(x - 14, y - 6); g.closePath(); g.fill(); }
    g.fillStyle = "#fff"; g.font = "bold 26px Arial"; g.fillText(n, x, y + 62); });
  g.textAlign = "left"; g.fillStyle = "#fff"; g.font = "bold 32px Arial"; g.fillText("@warga_sukamaju", 28, h - 190); g.font = "30px Arial"; const cap = ["Sopir angkot ngumpet di dalam", "penangkal petir"]; cap.forEach((l, i) => g.fillText(l, 28, h - 140 + i * 40));
  g.fillStyle = "#ffd23a"; g.beginPath(); g.arc(270, h - 108, 16, 0, 7); g.fill(); g.fillStyle = "#3a2410"; g.beginPath(); g.arc(270, h - 104, 9, 0, Math.PI); g.fill();
  g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(0, h - 10, w, 10); g.fillStyle = "#fff"; g.fillRect(0, h - 10, w * ((t * 0.18) % 1), 10);
  // floating hearts
  for (let i = 0; i < 9; i++) { const ph = (t * 0.9 + i / 9) % 1, x = w - 70 + 26 * Math.sin(ph * 6 + i), y = h * 0.47 - ph * h * 0.35, s = 1 - ph * 0.4; g.globalAlpha = 1 - ph; g.fillStyle = ["#ff3a5a", "#ff6a8a", "#ffd23a"][i % 3]; g.beginPath(); g.moveTo(x, y + 14 * s); g.bezierCurveTo(x - 20 * s, y, x - 12 * s, y - 16 * s, x, y - 6 * s); g.bezierCurveTo(x + 12 * s, y - 16 * s, x + 20 * s, y, x, y + 14 * s); g.fill(); } g.globalAlpha = 1; };
type Phone = { g: THREE.Group; tex: LiveTexT };
type LiveTexT = { tex: THREE.Texture; draw: (key: string, fn: (g: CanvasRenderingContext2D, w: number, h: number) => void) => void };
const withPhone = (k: FK) => { const g = new THREE.Group(), tex = new LiveTex(540, 1140); const body = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.162, 0.009), new THREE.MeshStandardMaterial({ color: "#1a1a20", roughness: 0.3, metalness: 0.5 })); g.add(body);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.071, 0.152), new THREE.MeshBasicMaterial({ map: tex.tex, toneMapped: false })); scr.position.z = 0.0048; g.add(scr); g.visible = false; k.root.add(g); k.xtra = { ...(k.xtra ?? {}), phone: { g, tex } as Phone }; };
// S1 43.2 - 45.2 "Videonya masuk TikTok.": a girl on the touchline films the sealed angkot; the camera pushes over her shoulder into the phone
const S1 = sc(43.2, 45.2, HOTL, field({ look: "hot", shadowAt: aw0(-7, 1), shadowSize: 14 }, withPhone), (cx, k, t) => {
  const gp = aw(k, [-7.5, 0, 2.2]), ph = (k.xtra!.phone as Phone); const tgt = aw(k, [0, 1.2, 0]); const dir = tgt.clone().sub(gp).setY(0).normalize(), side = V(-dir.z, 0, dir.x);
  // the camera stands where the angkot is from her (she films towards us): an arc from her left-front in to the phone,
  // then a quick push onto the phone's back as the next shot opens on its screen
  const P0 = (d: number, sd: number, y: number) => v3(gp.clone().addScaledVector(dir, d).addScaledVector(side, sd).add(V(0, y, 0)));
  const face = gp.clone().add(V(0, 1.05, 0));
  glide(cx, t, 0, 2.0, [[P0(3.1, -1.9, 1.45), v3(face), 38], [P0(2.4, -0.9, 1.3), v3(face), 35], [P0(1.75, -0.2, 1.2), v3(face.clone().add(V(0, -0.03, 0))), 31]], easeIO, face);
  // the phone sits between her and the camera, back to us, held in both hands at chest height
  const toCam = cx.cam.position.clone().sub(gp).setY(0).normalize(), sideC = V(-toCam.z, 0, toCam.x);
  const hp = gp.clone().addScaledVector(toCam, 0.3).add(V(0, 1.02, 0));
  const P = actAt(beats(27, [{ t: 0, mood: "laugh", arms: ["chest", "chest"], look: [0.2, 0] }]), t); const c = stand(cx, cx.card(0), REMAJA, P, gp, undefined, "day");
  reach(c, REMAJA, tame(P), 0, hp.clone().addScaledVector(sideC, -0.045).add(V(0, -0.03, 0)), gp.x, gp.z, cx, 0); reach(c, REMAJA, tame(P), 1, hp.clone().addScaledVector(sideC, 0.045).add(V(0, -0.03, 0)), gp.x, gp.z, cx, 0);
  ph.g.visible = true; ph.g.position.copy(hp); ph.g.lookAt(hp.clone().sub(toCam)); ph.tex.draw(`p${Math.round(t * 30)}`, (g, w, h) => phoneUI(g, w, h, t, 1200 + 9000 * t));
  // laughing friends next to her (far cards)
  stand(cx, farCard(cx, k, 60), FANS[5], actAt(beats(28, [{ t: 0, mood: "laugh", arms: ["chest", "point"], look: [0.4, 0] }]), t), gp.clone().addScaledVector(side, 0.9).addScaledVector(dir, -0.4), undefined, "day");
  inAng(cx, 1, k.A, UDIN, lap(actAt(beats(29, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.4, 0] }]), t)), U_SEAT, UX(), "day"); });
// S2 45.2 - 47.8 "'Sopir angkot ngumpet di dalam penangkal petir.'": the phone fills the frame (caption, hearts, likes climbing),
// then the camera pulls back to the crowd on the touchline laughing at it
const S2 = sc(45.2, 47.8, HOTL, field({ look: "hot", shadowAt: aw0(-7, 1), shadowSize: 14 }, withPhone), (cx, k, t) => {
  const gp = aw(k, [-7.5, 0, 2.2]), ph = (k.xtra!.phone as Phone); const tgt = aw(k, [0, 1.2, 0]); const dir = tgt.clone().sub(gp).setY(0).normalize(), side = V(-dir.z, 0, dir.x);
  const hp = gp.clone().addScaledVector(dir, 0.42).add(V(0, 1.38, 0)); ph.g.visible = true; ph.g.position.copy(hp); ph.g.lookAt(hp.clone().sub(dir)); ph.tex.draw(`p${Math.round(t * 30)}`, (g, w, h) => phoneUI(g, w, h, t + 2, 19000 + 14000 * t));
  const u = easeIO((t - 1.4) / 1.2); setCam(cx, lv(hp.clone().addScaledVector(dir, -0.17), gp.clone().addScaledVector(dir, -4.4).addScaledVector(side, 2.4).add(V(0, 1.6, 0)), u), lv(hp, gp.clone().add(V(0, 1.3, 0)).addScaledVector(side, 0.6), u), lerp(38, 40, u), lv(hp, gp.clone().add(V(0, 1.4, 0)), u));
  const P = actAt(beats(27, [{ t: 0, mood: "laugh", arms: ["chest", "chest"], look: [0.2, 0] }]), t); const c = stand(cx, cx.card(0), REMAJA, P, gp, undefined, "day");
  reach(c, REMAJA, tame(P), 0, hp.clone().addScaledVector(side, -0.05), gp.x, gp.z, cx, 0); reach(c, REMAJA, tame(P), 1, hp.clone().addScaledVector(side, 0.05), gp.x, gp.z, cx, 0); c.setVisible(u > 0.05);
  const crowd: [CharSpec, number, number, Beat["arms"]][] = [[FANS[5], 0.9, -0.4, ["chest", "point"]], [FANS[3], 1.8, -0.1, ["mouthHand", "rest"]], [FANS[2], -0.9, -0.3, ["hip", "point"]], [FANS[0], 2.7, -0.6, ["chest", "chest"]]];
  crowd.forEach(([S, s, d, arms], j) => { const cc = farCard(cx, k, 61 + j); stand(cx, cc, S, actAt(beats(30 + j, [{ t: 0, mood: "laugh", arms, look: [0.4, 0] }]), t + j * 0.3), gp.clone().addScaledVector(side, s).addScaledVector(dir, d), undefined, "day"); cc.setVisible(u > 0.05); }); });
// S3 47.8 - 51.0 "Di dalam angkot yang tertutup, panasnya kayak oven.": the hot cabin from the dashboard: sunlight blazing through
// shut glass, the air wobbling; the camera slides back down the aisle between them
const heat = (g: CanvasRenderingContext2D, w: number, h: number, t: number, k: number) => { g.strokeStyle = `rgba(255,190,120,${0.06 * k})`; g.lineWidth = 2; for (let i = 0; i < 12; i++) { const x0 = ((i + 0.5) / 12) * w; g.beginPath(); for (let y = h; y > 0; y -= 20) { const x = x0 + 8 * Math.sin(y / 40 + t * 6 + i); if (y === h) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); } vignette(g, w, h, "140,50,10", 0.45 * k); };
const S3 = sc(47.8, 51.0, OVEN, field({ look: "hot", shadowAt: ANG, shadowSize: 8 }), (cx, k, t) => {
  k.A.setWin(0); k.A.setDoor(0); k.A.wet(t, 0, 0.12 + 0.1 * t / 3.2);
  glide(cx, t, 0, 3.2, [[v3(aw(k, [0.05, 1.35, -1.35])), v3(aw(k, [0, 1.3, 1.0])), 54], [v3(aw(k, [-0.05, 1.4, -0.6])), v3(aw(k, [0, 1.3, 1.4])), 50], [v3(aw(k, [0.0, 1.5, 1.9])), v3(aw(k, [0, 1.3, -0.3])), 50]], easeIO, aw(k, [0, 1.4, 0.5]));
  cabFill(k, aw(k, [0, 1.45, 0.9]), 1.0, "#ffcf9a"); k.A.cabLight.intensity = 0.35;
  inAng(cx, 0, k.A, UDIN, lap(actAt(beats(33, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.3, 0.02] }]), t)), U_SEAT, both(UX(0.6), flushEx(UDIN, 0.6)), "hot");
  inAng(cx, 1, k.A, DODI, lap(actAt(beats(34, [{ t: 0, mood: "worried", arms: ["rest", "rest"], look: [0.3, 0.05], sweat: true }]), t)), D_SEAT, both(DX(), flushEx(DODI, 0.7), sweatEx(DODI, t, 0.8)), "hot");
  k.fx.ov.show(cx.cam, `ht${Math.round(t * 30)}`, (g, w, h) => heat(g, w, h, t, 1)); });
// S4 51.0 - 53.5 "Pak Udin dan Dodi basah keringat.": slide from Udin (sweat running, hands in his lap, face flat) across to
// Dodi fanning himself with his hand
const S4 = sc(51.0, 53.5, OVEN, field({ look: "hot", shadowAt: ANG, shadowSize: 8 }), (cx, k, t) => {
  k.A.setWin(0); k.A.setDoor(0); k.A.wet(t, 0, 0.3); const u = easeIO((t - 0.7) / 1.1);
  setCam(cx, aw(k, [lerp(-0.25, 0.28, u), 1.45, lerp(1.05, 1.6, u)]), lv(aw(k, [0.56, 1.52, 0.15]), aw(k, [-0.56, 1.42, 0.75]), u), lerp(40, 44, u)); drift(cx.cam, t, 0.5);
  cabFill(k, aw(k, [0, 1.8, 1.0]), 1.5, "#ffcf9a");
  inAng(cx, 0, k.A, UDIN, lap(actAt(beats(35, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.4, 0.04] }]), t)), U_SEAT, both(UX(1.0), flushEx(UDIN, 0.8), sweatEx(UDIN, t, 1)), "hot");
  inAng(cx, 1, k.A, DODI, actAt(beats(36, [{ t: 0, mood: "worried", arms: ["rest", "rest"], look: [0.3, 0.05], sweat: true }, { t: 1.0, mood: "nervous", arms: ["rest", "rest"], look: [0.5, 0.1], sweat: true }]), t), D_SEAT, both(DX(), flushEx(DODI, 0.9), sweatEx(DODI, t, 1), fanEx(DODI, t, easeIO((t - 1.0) / 0.3), -1)), "hot");
  // drops falling off the chins (3D)
  for (let i = 0; i < 6; i++) { const ph = ((t * 1.4 + i / 6) % 1); const base = i % 2 ? aw(k, [0.5, 1.42, 0.16]) : aw(k, [-0.5, 1.36, 0.74]); k.fx.rain.add(base.clone().add(V(0.03 * Math.sin(i), -0.6 * ph * ph, 0)), 0.05, 0.8 * (1 - ph), 0); }
  k.fx.ov.show(cx.cam, `ht${Math.round(t * 30)}`, (g, w, h) => heat(g, w, h, t, 0.8)); });
// S5 53.5 - 57.0 "Di bawah beringin, orang-orang ngopi sambil ketawa.": in the cool shade, a slow slide along the people on the
// tikar: cups of coffee really in their hands, laughing, one pointing at the far angkot
const S5 = sc(53.5, 57.0, HOTL, field({ look: "hot", shadowAt: [BER[0] + 1, 0, BER[2] + 6], shadowSize: 14 }, (k) => { const cups: THREE.Object3D[] = []; for (let i = 0; i < 5; i++) { const c = mdl("cup", 1.2); k.root.add(c); cups.push(c); } k.xtra = { cups }; }), (cx, k, t) => {
  // in the shade on the bare soil round the roots (no tikar, v1 note 8): a standing crowd, coffee cups really in hand,
  // laughing, one pointing at the far angkot; the camera slides along them
  const bz = BER[2] + 5.6; const ppl: [CharSpec, number, number, Beat["arms"], Beat["mood"], number][] = [[IBU_KOPI, -2.6, 0.3, ["rest", "chest"], "story", 0], [FANS[0], -1.5, -0.4, ["rest", "chest"], "laugh", 1], [HOME[3], -0.5, 0.5, ["hip", "rest"], "laugh", -1],
    [FANS[1], 0.5, -0.3, ["chest", "rest"], "laugh", 2], [FANS[4], 1.5, 0.4, ["rest", "point"], "laugh", -1], [FANS[3], 2.5, -0.2, ["rest", "chest"], "laugh", 3], [FANS[2], 3.4, 0.6, ["chest", "chest"], "story", 4], [FANS[5], 4.3, -0.1, ["rest", "rest"], "laugh", -1]];
  const u = easeIO(t / 3.5); setCam(cx, V(BER[0] + lerp(-2.2, 3.4, u), 1.45, bz + 4.4), V(BER[0] + lerp(-1.4, 2.6, u), 1.3, bz), 40, V(BER[0] + lerp(-1.4, 2.6, u), 1.35, bz));
  const fw = new THREE.Vector3(); cx.cam.getWorldDirection(fw); fw.y = 0; fw.normalize(); const cups = k.xtra!.cups as THREE.Object3D[]; cups.forEach((c) => (c.visible = false));
  ppl.forEach(([S, dx, dz, arms, mood, ci], j) => { const x = BER[0] + dx, z = bz + dz, p = V(x, 0, z); const P0 = actAt(beats(40 + j, [{ t: 0, mood, arms, look: [0.4 - 0.12 * j, 0] }]), t + j * 0.4);
    const c = stand(cx, j < 6 ? cx.card(j) : farCard(cx, k, 40 + j), S, P0, p, S === HOME[3] ? jerseyEx(S, HOME_N[3]) : undefined, "after");
    if (ci >= 0) { const sip = ci === 1 ? Math.max(0, Math.sin(Math.PI * clamp01((t - 1.2) / 1.2))) : 0; const hand = V(x + 0.22, 0.95 + 0.35 * sip, z).addScaledVector(fw, -0.2);
      reach(c, S, tame(P0), 1, hand, x, z, cx, 0); cups[ci].position.copy(hand).add(V(0, -0.05, 0)).addScaledVector(fw, -0.03); cups[ci].visible = true; } });
  k.fill.position.set(BER[0] + 1, 2.4, bz + 3); k.fill.intensity = 1.4; k.fill.color.set("#cfe0ff"); k.fill.distance = 9; });

// ======================================================================================
// ACT 5 (weeks pass): far strikes, the whisper
// ======================================================================================
// T1 57.0 - 61.25 "Minggu demi minggu, petirnya cuma menyambar jauh di sawah.": three Sundays in three cuts, each a slice of one
// slow orbit round the parked angkot; a far bolt drops into the sawah each time; the score board changes
const T1 = sc(57.0, 61.25, GATH, field({ look: "gather", shadowAt: ANG, shadowSize: 30, scores: [[1, 1], [2, 0], [0, 3]] }, (k) => { k.bolts.push(...[[-160, -420, 3], [120, -380, 5], [-40, -520, 9]].map(([x, z, sd]) => { const b = makeBolt(V(x + 30, 260, z - 40), V(x, 0, z), sd, 1.4, 4); k.root.add(b.g); return b; })); }), (cx, k, t) => {
  const seg = t < 1.4 ? 0 : t < 2.8 ? 1 : 2; k.setScore(seg); const a0 = [1.15, 1.7, 2.15][seg] + 0.3 * ((t - [0, 1.4, 2.8][seg]) / 1.45), r = [9, 7.5, 11][seg];
  setCam(cx, V(ANG[0] + Math.cos(a0) * r, [2.2, 4.0, 1.6][seg], ANG[2] + Math.sin(a0) * r), V(ANG[0] - 8, [3, 2, 6][seg], ANG[2] - 60), [44, 46, 42][seg], V(...ANG).add(V(0, 1.2, 0)));
  const bt = [0.7, 2.15, 3.5][seg]; k.bolts.forEach((b, i) => showBolt(b, i === seg ? strikeK(t, bt, 0.4) : 0)); const f = strikeK(t, bt, 0.4); k.flash(0.25 * f, f * 0.8);
  inAng(cx, 0, k.A, UDIN, lap(actAt(beats(45, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.6, 0] }]), t)), U_SEAT, UX(), "gather");
  inAng(cx, 1, k.A, DODI, lap(actAt(beats(46 + seg, [{ t: 0, mood: (["worried", "nervous", "worried"] as Beat["mood"][])[seg], arms: ["rest", "rest"], look: [0.4, 0.1] }]), t)), D_SEAT, DX(), "gather");
  players(cx, k, t, MATCH(t, [6, 6]).slice(0, 5), "gather", 20); }, { cuts: [1.4, 2.8] });
// T2 61.25 - 66.05 "Dodi sampai berbisik, 'Pak, parkirnya jauh-jauh aja. Malu.'": inside: Dodi has slid over beside his father and
// whispers behind his hand; outside the glass behind them two kids point and laugh; the camera slides from Dodi to Udin
const DT2 = beats(48, [{ t: 0, mood: "nervous", arms: ["rest", "rest"], look: [-0.6, 0.15] }, { t: 1.3, mood: "whisper", arms: ["rest", "mouthHand"], look: [0.7, 0.05] }, { t: 4.2, mood: "nervous", arms: ["rest", "rest"], look: [0.5, 0.12] }],
  [...say("Pak, parkirnya jauh-jauh aja.", 1.64, 3.82, [2]), ...say("Malu.", 4.09, 4.6, [0])]);
const T2 = sc(61.25, 66.05, CAB(GATH), field({ look: "gather", shadowAt: ANG, shadowSize: 10 }), (cx, k, t) => {
  k.A.setWin(0); k.A.setDoor(0); const u = easeIO((t - 3.9) / 0.8);
  setCam(cx, aw(k, [lerp(-0.5, -0.3, u), 1.45, 1.95]), lv(aw(k, [0.5, 1.4, 0.45]), aw(k, [0.56, 1.45, 0.12]), u), lerp(50, 46, u), lv(aw(k, [0.5, 1.45, 0.62]), aw(k, [0.56, 1.5, 0.12]), u)); drift(cx.cam, t, 0.4);
  cabFill(k, aw(k, [-0.2, 1.75, 1.2]), 1.0);
  inAng(cx, 0, k.A, UDIN, lap(actAt(beats(49, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [0.1, 0.02] }]), t)), U_SEAT, UX(), "cab");
  inAng(cx, 1, k.A, DODI, actAt(DT2, t), [SEAT_R.x, 0.66], DX(), "cab");
  // two kids outside the left windows, laughing and pointing
  [[1.45, 0.3], [1.7, 1.1]].forEach(([x, z], j) => stand(cx, cx.card(2 + j), FANS[5 - j * 2], actAt(beats(50 + j, [{ t: 0, mood: "laugh", arms: ["point", "chest"], look: [0.5, 0] }]), t + j * 0.5), aw(k, [x, 0, z]), undefined, "gather", true, 0.8)); });
// T3 66.05 - 67.7 "Pak Udin nggak menjawab.": a held close-up on his flat face; through the glass behind him the horizon flickers
const T3 = sc(66.05, 67.7, CAB(GATH), field({ look: "gather", shadowAt: ANG, shadowSize: 10 }, (k) => { const b = makeBolt(V(-60, 260, 560), V(-80, 0, 520), 17, 1.2, 3); /* south, behind Udin: the right windows face the kampung */ k.root.add(b.g); k.bolts.push(b); }), (cx, k, t) => {
  k.A.setWin(0); k.A.setDoor(0); setCam(cx, aw(k, [lerp(-0.45, -0.38, t / 1.65), 1.5, lerp(1.45, 1.3, t / 1.65)]), aw(k, [0.56, 1.45, 0.12]), 40, aw(k, [0.56, 1.52, 0.12]));
  cabFill(k, aw(k, [-0.2, 1.7, 0.9]), 1.0); const f = strikeK(t, 1.1, 0.35); showBolt(k.bolts[0], f); k.flash(0.2 * f, f);
  inAng(cx, 0, k.A, UDIN, lap(actAt(beats(52, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.3, 0.02] }]), t)), U_SEAT, UX(), "cab"); });

// ======================================================================================
// ACT 6 (the final, the storm): the climax
// ======================================================================================
// U1 67.7 - 69.5 "Sampai partai final.": low behind the gold cup on its red table, crane up over it to the packed touchline and
// both teams lining up under a darkening sky
const U1 = sc(67.7, 69.5, GATH, field({ look: "gather", final: true, trophy: true, shadowAt: [2, 0, 18], shadowSize: 18, score: [0, 0] }), (cx, k, t) => {
  glide(cx, t, 0, 1.8, [[[3.6, 1.05, 22.2], [2.5, 1.3, 20.2], 30], [[3.9, 2.4, 23.6], [1.5, 1.5, 14], 38], [[4.6, 4.6, 26.5], [0, 1.2, 4], 42]], easeIO, V(2.5, 1.3, 20.2));
  const line = [...HOME.slice(0, 4).map((S, j) => ({ S, n: HOME_N[j], home: true, p: [-7 + j * 1.3, 3] as [number, number], v: [0, 0] as [number, number], far: true })), { S: DODI, n: 9, home: true, p: [-2, 3] as [number, number], v: [0, 0] as [number, number], far: true },
    ...AWAY.map((S, j) => ({ S, n: AWAY_N[j], home: false, p: [2 + j * 1.3, 3] as [number, number], v: [0, 0] as [number, number], far: true }))];
  players(cx, k, t, line, "gather", 20); stand(cx, farCard(cx, k, 40), JAJA, actAt(beats(53, [{ t: 0, mood: "smug", arms: ["hip", "hip"] }]), t), V(0, 0, 1.6), refEx(JAJA), "gather");
  // the crowd on the touchline chairs
  FANS.forEach((S, j) => stand(cx, farCard(cx, k, 60 + j), S, seated(actAt(beats(54 + j, [{ t: 0, mood: j % 2 ? "excited" : "story", arms: j % 3 ? ["rest", "rest"] : ["up", "rest"] }]), t + j)), V(-24 + j * 2.1 * 1.6, 0.46 - S.legLen * SU, 21.4), undefined, "gather", false)); });
// U2 69.5 - 71.75 "Babak kedua, langit pecah.": play on; the camera whips up to the sky as a giant bolt splits it (white frames),
// the view shakes and the rain comes down in a wall
const U2 = sc(69.5, 71.75, STORM, field({ look: "storm", shadowAt: [0, 0, 0], shadowSize: 30 }, (k) => { const b = makeBolt(V(-120, 420, -620), V(-40, 0, -260), 41, 2.2, 7); k.root.add(b.g); k.bolts.push(b); }), (cx, k, t) => {
  const hit = 1.18; const w = easeI(clamp01((t - 0.75) / 0.42)); glide(cx, t, 0, 0.75, [[[10, 1.5, 16], [0, 1.2, 0], 42], [[10.5, 1.6, 17], [-2, 1.4, -2], 42]], easeIO);
  if (t > 0.75) setCam(cx, V(11, 1.7, 17.5), lv(V(-2, 1.4, -2), V(-60, 180, -500), w), lerp(42, 56, w));
  const f = strikeK(t, hit, 0.5); showBolt(k.bolts[0], f); k.flash(f, f); jolt(cx.cam, t, hit, 0.04, 7);
  players(cx, k, t, MATCH(t).map((q) => ({ ...q, v: t > hit ? [0, 0] as [number, number] : q.v })), "storm", 20); rollBall(k, t, 0, 1.2, [-1, 0, 0], [2.4, 0, 0.6]);
  const rk = easeIO((t - hit - 0.1) / 0.4); k.rain(cx.cam, t, rk); k.A.wet(t, rk, 0);
  if (f > 0.5 && t - hit < 0.07) k.fx.ov.show(cx.cam, `w${Math.round(t * 30)}`, (g, ww, hh) => wash(g, ww, hh, "255,255,255", 1)); }, { cuts: [] });
// U3 71.75 - 74.1 "Pak Udin dan Dodi sudah di angkot.": a low orbit round the angkot in the downpour, puddles jumping, the glass
// streaming; inside, both sit upright, hands in their laps
const U3 = sc(71.75, 74.1, STORM, field({ look: "storm", shadowAt: ANG, shadowSize: 12 }), (cx, k, t) => {
  k.A.setWin(0); k.A.setDoor(0); k.A.wet(t, 1, 0.1); k.A.cabLight.intensity = 0.8; const a = lerp(-2.7, -1.7, easeIO(t / 2.35));
  setCam(cx, V(ANG[0] + Math.cos(a) * 4.6, lerp(0.35, 0.8, easeIO(t / 2.35)), ANG[2] + Math.sin(a) * 4.6), aw(k, [0, 1.25, 0]), 40, aw(k, [-0.5, 1.4, 0.3]));
  inAng(cx, 0, k.A, UDIN, lap(actAt(beats(60, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.5, 0] }]), t)), U_SEAT, UX(), "storm");
  inAng(cx, 1, k.A, DODI, lap(actAt(beats(61, [{ t: 0, mood: "scared", arms: ["rest", "rest"], look: [0.4, 0.1] }]), t)), D_SEAT, DX(), "storm");
  k.rain(cx.cam, t, 1); const f = strikeK(t, 1.6, 0.3); k.flash(0.5 * f, f); });
// U4 74.1 - 76.0 "Yang lain lari ke beringin.": low and fast behind the crowd running through the rain toward the huge dark tree
const RUNNERS: [CharSpec, number, boolean, number, number][] = [[HOME[0], HOME_N[0], true, -2, 0], [AWAY[0], AWAY_N[0], false, 1.2, 0.8], [HOME[2], HOME_N[2], true, -0.4, 2.1], [AWAY[1], AWAY_N[1], false, 2.6, 2.4], [FANS[2], 0, false, -2.8, 3.0], [FANS[3], 0, false, 0.6, 3.6], [HOME[3], HOME_N[3], true, 3.6, 1.2], [FANS[0], 0, false, -1.6, 4.4]];
const U4 = sc(74.1, 76.0, STORM, field({ look: "storm", shadowAt: [BER[0], 0, BER[2] + 14], shadowSize: 20 }), (cx, k, t) => {
  const z0 = BER[2] + 26 - 5.2 * t;
  setCam(cx, V(BER[0] + 2.2 + 0.4 * Math.sin(t * 1.3), lerp(0.7, 1.0, t / 1.9), z0 + 7.2), V(BER[0], lerp(3, 5, easeIO(t / 1.9)), BER[2]), 46, V(BER[0] + 1, 1.2, z0 + 1));
  RUNNERS.forEach(([S, n, home, dx, dz], j) => { const P = walk(actAt(beats(62 + j, [{ t: 0, mood: j % 3 ? "scared" : "shock", arms: j % 2 ? ["up", "rest"] : ["rest", "rest"], look: [-0.1, -0.1] }]), t), t * 2.6 + j * 0.31, 1.35);
    stand(cx, j < 4 ? cx.card(j) : farCard(cx, k, 70 + j), S, P, V(BER[0] + 1 + dx, 0, z0 + dz), both(n ? jerseyEx(S, n, home ? "#f4f2ec" : "#f2d21a") : undefined, soakEx(S, t)), "storm"); });
  stand(cx, cx.card(9), JAJA, walk(actAt(beats(70, [{ t: 0, mood: "smug", arms: ["rest", "rest"], look: [0, -0.1] }]), t), t * 2.6, 1.3), V(BER[0] + 0.4, 0, z0 - 2.4), both(refEx(JAJA), soakEx(JAJA, t)), "storm");
  k.rain(cx.cam, t, 1); jolt(cx.cam, t, 0, 0.003); });
// U5 76.0 - 79.0 "Bang Jaja paling depan, bersandar di batangnya.": he reaches the trunk first and leans back on it, smug, arms
// folded, the others crowding under the branches; push in, then a slow crane up the trunk into the crown against the black sky. Hold.
const JU5 = beats(71, [{ t: 0, mood: "smug", arms: ["rest", "rest"], look: [0.2, 0] }, { t: 0.6, mood: "smug", arms: ["chest", "chest"], lean: -0.1, look: [0.4, -0.05] }, { t: 1.6, mood: "laugh", arms: ["chest", "chest"], lean: -0.12, look: [0.5, -0.1] }]);
const crowdUnder = (cx: Ctx, k: FK, t: number, m: LitMode, wet = 1) => { const L: [CharSpec, number, number, Beat["mood"]][] = [[HOME[0], 2.2, 0.9, "worried"], [AWAY[0], -2.0, 0.8, "scared"], [FANS[2], 3.3, 0.2, "nervous"], [FANS[3], -3.1, 0.1, "worried"], [HOME[2], 2.9, 1.7, "scared"], [FANS[0], -2.7, 1.6, "nervous"]];
  L.forEach(([S, dx, dz, mood], j) => stand(cx, farCard(cx, k, 80 + j), S, actAt(beats(72 + j, [{ t: 0, mood, arms: j % 2 ? ["chest", "chest"] : ["rest", "rest"], look: [0.2, -0.2] }]), t + j * 0.3), V(BER[0] + dx, 0, BER[2] + dz + 1.2), soakEx(S, t, wet), m)); };
const U5 = sc(76.0, 79.0, STORM, field({ look: "storm", shadowAt: [BER[0], 0, BER[2] + 3], shadowSize: 14 }), (cx, k, t) => {
  const jp = V(BER[0] + 0.15, 0, BER[2] + 2.35);
  glide(cx, t, 0, 2.95, [[[BER[0] + 1.0, 1.2, BER[2] + 6.6], [BER[0] + 0.2, 1.4, BER[2] + 2.4], 38], [[BER[0] + 0.7, 1.45, BER[2] + 4.5], [BER[0] + 0.15, 1.5, BER[2] + 2.4], 36], [[BER[0] + 1.6, 3.0, BER[2] + 9], [BER[0] + 0.1, 5.5, BER[2]], 44], [[BER[0] + 3.5, 5.5, BER[2] + 22], [BER[0], 10.5, BER[2]], 50]], ease5, (tt) => (tt < 1.4 ? jp.clone().add(V(0, 1.5, 0)) : V(BER[0], 6 + 5 * easeIO((tt - 1.4) / 1.5), BER[2])));
  stand(cx, cx.card(0), JAJA, actAt(JU5, t), jp, both(refEx(JAJA), soakEx(JAJA, t)), "storm"); crowdUnder(cx, k, t, "storm"); k.fill.position.copy(jp).add(V(1.0, 2.0, 3.0)); k.fill.intensity = 5; k.fill.distance = 9; k.fill.color.set("#b8c8e8");
  k.rain(cx.cam, t, t < 2.6 ? 1 : 1 - 0.7 * easeIO((t - 2.6) / 0.35)); const f = Math.max(0.3 * strikeK(t, 0.9, 0.25), 0.7 * strikeK(t, 2.45, 0.35)); k.flash(0.5 * f, f); });
// U6 79.0 - 80.55 "Bang Jaja pingsan,": the strike, readable (v1 note 10): two white frames, then ONE held shot under the
// tree lit by the flicker: Bang Jaja stiffens, crumples down the trunk and lies slumped, out cold; the people round him
// jump in shock but stay on their feet. The scar on the trunk sparks and smokes.
const U6 = sc(79.0, 80.55, STORM, field({ look: "storm", shadowAt: [BER[0], 0, BER[2] + 3], shadowSize: 16, struck: false }), (cx, k, t) => {
  const hit = 2 / 30, jp = V(BER[0] + 0.15, 0, BER[2] + 2.4); const a = t - hit;
  k.tree.struck(t > hit, t > hit ? 0.3 - 0.18 * clamp01(a / 1.0) : 0, clamp01((a - 0.3) / 0.4));
  if (t < hit) { setCam(cx, V(BER[0] + 0.15, 1.75, BER[2] + 11.2), jp.clone().add(V(0, 1.0, 0)), 44); k.fx.ov.show(cx.cam, "white", (g, w, h) => wash(g, w, h, "255,255,255", 1)); return; }
  const u = easeO(a / 1.45); setCam(cx, V(BER[0] + 0.15, lerp(1.7, 1.5, u), BER[2] + lerp(10.4, 9.4, u)), jp.clone().add(V(0, lerp(1.0, 0.75, u), 0)), 44, jp.clone().add(V(0, 0.9, 0))); jolt(cx.cam, t, hit, 0.02, 6);
  const f = Math.max(strikeK(t, hit, 0.45), 0.5 * strikeK(t, 0.62, 0.3)); k.flash(0.9 * f, f);
  // Jaja: stiff (0..0.25), crumples (0.25..0.7), slumped against the trunk, out cold
  const Pj = actAt(beats(85, [{ t: 0, mood: "shock", arms: ["open", "open"], look: [0, -0.1] }, { t: 0.3, mood: "neutral", arms: ["rest", "rest"], look: [0, 0.3] }]), a);
  if (a < 0.72) { const ck = 2 * easeI(clamp01((a - 0.22) / 0.5)); const P = { ...crouch(Pj, JAJA, ck), head: { ...Pj.head, rot: 0.38 * clamp01((a - 0.3) / 0.4), dy: Pj.head.dy + 10 * clamp01((a - 0.3) / 0.4) } };
    stand(cx, cx.card(0), JAJA, P, jp, both(refEx(JAJA), soakEx(JAJA, t), a < 0.3 ? shockEx(JAJA, 1) : faintEx(JAJA)), "storm"); }
  else { const P = seated(actAt(beats(86, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [0, 0.3] }]), t)); const Pd: Pose = { ...P, head: { ...P.head, rot: 0.38, dy: P.head.dy + 10 }, body: { ...P.body, lean: -0.18 } };
    stand(cx, cx.card(0), JAJA, Pd, V(jp.x, 0.06 - JAJA.legLen * SU, jp.z), both(refEx(JAJA), soakEx(JAJA, t), faintEx(JAJA), dizzyEx(JAJA, t, 0.8)), "storm", false); }
  // the others: a jump back in shock, arms up, staying on their feet
  const L: [CharSpec, number, number][] = [[HOME[0], 1.15, 3.0], [AWAY[0], -0.95, 3.1], [FANS[2], 1.45, 1.9], [FANS[3], -1.25, 1.8], [HOME[2], 0.95, 4.0], [FANS[0], -0.75, 4.1]];
  L.forEach(([S, dx, dz], j) => { const jump = Math.sin(Math.PI * clamp01((a - 0.04 * j) / 0.35)) * 0.12, back = 0.25 * easeO(clamp01(a / 0.4)); const dir = V(dx, 0, dz - 2.4).normalize();
    stand(cx, farCard(cx, k, 80 + j), S, actAt(beats(81 + j, [{ t: 0, mood: "shock", arms: ["up", "up"], look: [0, 0] }, { t: 0.6, mood: "scared", arms: ["chest", "chest"], look: [-0.3, 0.05] }]), a), V(BER[0] + dx, jump, BER[2] + dz).addScaledVector(dir, back), both(S.cloth.top === "#d0262c" ? jerseyEx(S, HOME_N[0]) : undefined, soakEx(S, t), shockEx(S, 1)), "storm", jump < 0.03); });
  // sparks and smoke at the scar
  const tp = k.tree.trunk(3.2); for (const [p, life] of burst(a, 0, 0.5, 30, tp, V(0, 0.3, 1), 1.0, 9, 4, 7)) k.fx.spark.add(p, 0.2, 1 - life, 0);
  for (let i = 0; i < 8; i++) { const ph = (t * 0.7 + i / 8) % 1; k.fx.smoke.add(k.tree.trunk(2.2 + 2.5 * hash(i)).add(V(0.1 * Math.sin(i), ph * 1.6, 0.2)), 0.6 + ph, 0.4 * (1 - ph) * clamp01(a / 0.4), i); }
  k.fill.position.copy(jp).add(V(0.3, 2.4, 3.6)); k.fill.intensity = 80; k.fill.distance = 18; k.fill.color.set("#c8d4ec"); k.rain(cx.cam, t, 0.9); });
// U7 80.55 - 82.6 "langsung digotong ke puskesmas.": two men carry him, limp, across the wet pitch to Pak Udin's angkot (its
// door open), the others running for the angkot too (v1 note 11); the camera tracks alongside. They stop short of the door.
const U7 = sc(80.55, 82.6, STORM, field({ look: "storm", shadowAt: aw0(-5, 0), shadowSize: 16, struck: true }), (cx, k, t) => {
  k.A.setWin(0); k.A.setDoor(1); k.A.wet(t, 1, 0.1); const fw = aw(k, [1, 0, 0]).sub(aw(k, [0, 0, 0])).setY(0).normalize(), side = V(-fw.z, 0, fw.x);
  const u = easeIO(t / 2.05), mid = lv(aw(k, [-10.5, 0, -0.6]), aw(k, [-4.2, 0, -0.5]), u);
  setCam(cx, mid.clone().addScaledVector(side, 7.2).add(V(0, 1.7, 0)).addScaledVector(fw, -1.8), mid.clone().add(V(0, 1.0, 0)).addScaledVector(fw, 1.4), 42, mid.clone().add(V(0, 1.0, 0)));
  const head = mid.clone().addScaledVector(fw, 0.55).add(V(0, 0.95, 0)), feet = mid.clone().addScaledVector(fw, -0.75).add(V(0, 0.92, 0));
  const cJ = cx.card(0); lit(cJ, "storm"); const PJ = actAt(beats(86, [{ t: 0, mood: "neutral", arms: ["rest", "rest"] }]), t); cJ.update(JAJA, tame(PJ), mid.x, mid.z, cx.cam, cx.set.sunDir, 1, 0, both(refEx(JAJA), soakEx(JAJA, t), faintEx(JAJA)));
  cJ.billboard(mid.x, 0.95, mid.z, cx.cam, 1, fw.clone(), 560); cJ.shadow.visible = false;
  const carriers: [CharSpec, THREE.Vector3, number][] = [[FANS[0], head.clone().addScaledVector(fw, 0.35), 1], [HOME[1], feet.clone().addScaledVector(fw, -0.35), 2]];
  carriers.forEach(([S, p, i], j) => { const P = walk(actAt(beats(87 + j, [{ t: 0, mood: "nervous", arms: ["rest", "rest"], look: [0.3, 0] }]), t), t * 1.8 + j * 0.5, 0.8); const g = V(p.x, 0, p.z); const c = cx.card(i);
    stand(cx, c, S, P, g, both(S === HOME[1] ? jerseyEx(S, HOME_N[1]) : undefined, soakEx(S, t)), "storm"); const hp = (j ? feet : head).clone(); reach(c, S, tame(P), 0, hp.clone().addScaledVector(side, 0.1), g.x, g.z, cx, 0); reach(c, S, tame(P), 1, hp.clone().addScaledVector(side, -0.1), g.x, g.z, cx, 0); });
  // the others running for the angkot, behind the carriers (further from the lens)
  const R: [CharSpec, number, number, number][] = [[HOME[0], -13, -2.6, 0], [AWAY[0], -15, -3.4, 1], [FANS[2], -12, -4.2, 2], [HOME[2], -16.5, -1.8, 3], [FANS[3], -14, -5.0, 4]];
  R.forEach(([S, x0, z0, j]) => { const x = x0 + 5.2 * t; const p = aw(k, [Math.min(x, -3.2 - 0.5 * j), 0, z0]); stand(cx, farCard(cx, k, 90 + j), S, walk(actAt(beats(92 + j, [{ t: 0, mood: "scared", arms: j % 2 ? ["up", "rest"] : ["rest", "rest"] }]), t), t * 2.8 + j * 0.4, 1.3), p, both(S.cloth.top === "#d0262c" ? jerseyEx(S, HOME_N[0]) : undefined, soakEx(S, t)), "storm"); });
  // Udin inside at the wheel, flat; Dodi at the door holding it
  inAng(cx, 3, k.A, UDIN, actAt(beats(98, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.6, 0] }]), t), [0.4, -1.42], UX(), "storm");
  k.rain(cx.cam, t, 0.9); });
// U8 82.6 - 84.05 "Semua selamat.": at the angkot: the last of them duck in through the door, it slides shut; soaked but
// whole faces at the windows, Bang Jaja slumped on the bench coming round; the rain eases; the camera rises gently
const U8 = sc(82.6, 84.05, STORM, field({ look: "storm", shadowAt: ANG, shadowSize: 12, struck: true }), (cx, k, t) => {
  k.A.setWin(0); const shut = 0.95; k.A.setDoor(1 - easeIO((t - shut) / 0.3)); k.A.wet(t, 0.8, 0.1); k.A.cabLight.intensity = 0.9;
  glide(cx, t, 0, 1.45, [[v3(aw(k, [-4.6, 1.1, 1.6])), v3(aw(k, [-0.6, 1.4, 0.4])), 40], [v3(aw(k, [-4.9, 2.1, 2.2])), v3(aw(k, [-0.6, 1.45, 0.5])), 40]], easeIO);
  // the last two: door step -> sill -> aisle, ducking (gone from view once inside)
  ([[FANS[3], 0], [HOME[2], 0.32]] as [CharSpec, number][]).forEach(([S, d], j) => { const a = t - d, door = aw(k, [-1.3, 0, -0.5]), sill = aw(k, [-0.55, 0, -0.5]), ais = aw(k, [0.1, 0, -0.3]);
    const p = lv(lv(aw(k, [-2.4, 0, -0.2 - 0.4 * j]), door, easeIO(a / 0.25)), lv(sill, ais, easeIO((a - 0.45) / 0.2)), easeIO((a - 0.25) / 0.2)), y = (FLOOR_Y - 0.02) * easeIO((a - 0.28) / 0.18);
    const c = farCard(cx, k, 90 + j); stand(cx, c, S, crouch(walk(actAt(beats(92 + j, [{ t: 0, mood: "scared", arms: ["rest", "rest"] }]), t), t * 2.4, 1), S, easeIO((a - 0.22) / 0.15)), V(p.x, y, p.z), both(S.cloth.top === "#d0262c" ? jerseyEx(S, HOME_N[2]) : undefined, soakEx(S, t)), "storm", y < 0.05); c.setVisible(a < 0.68); });
  // faces at the windows: Jaja slumped (coming round), soaked people, Udin flat, Dodi
  const seats: [CharSpec, [number, number], Ex | undefined, Beat["mood"]][] = [[JAJA, [SEAT_L.x, 0.45], both(refEx(JAJA), soakEx(JAJA, t), dizzyEx(JAJA, t, 0.6)), "neutral"], [FANS[0], [SEAT_L.x, 1.05], soakEx(FANS[0], t), "worried"], [AWAY[0], [SEAT_L.x, 1.65], soakEx(AWAY[0], t), "nervous"],
    [UDIN, U_SEAT, UX(), "neutral"], [DODI, [SEAT_R.x, 0.8], DX(), "worried"], [HOME[0], [SEAT_R.x, 1.45], both(jerseyEx(HOME[0], HOME_N[0]), soakEx(HOME[0], t)), "worried"]];
  seats.forEach(([S, xz, ex, mood], j) => { const P = lap(actAt(beats(100 + j, [{ t: 0, mood, arms: ["rest", "rest"], look: [-0.5, 0.05] }]), t + j * 0.3)); inAng(cx, j, k.A, S, S === JAJA ? { ...P, head: { ...P.head, rot: 0.2 } } : P, xz, ex, "storm"); });
  k.rain(cx.cam, t, 0.6 - 0.3 * t / 1.45); });
// U9 84.05 - 86.45 "Angkot Pak Udin? Nggak tergores.": the angkot alone in the thinning rain, shining and untouched; orbit to the
// window: Udin's face flat as ever, Dodi beside him wide-eyed. Hold.
const U9 = sc(84.05, 86.45, STORM, field({ look: "storm", shadowAt: ANG, shadowSize: 12, struck: true }), (cx, k, t) => {
  k.A.setWin(0); k.A.setDoor(0); k.A.wet(t, 0.6, 0); k.A.cabLight.intensity = 0.9;
  glide(cx, t, 0, 1.6, [[v3(aw(k, [-6.5, 2.2, -5])), v3(aw(k, [0, 1.1, 0])), 40], [v3(aw(k, [-4.4, 1.6, -0.4])), v3(aw(k, [0.3, 1.45, 0.5])), 34], [v3(aw(k, [-3.4, 1.6, 0.55])), v3(aw(k, [0.4, 1.47, 0.55])), 36]], easeIO, aw(k, [0.4, 1.5, 0.55]));
  inAng(cx, 0, k.A, UDIN, lap(actAt(beats(96, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.5, 0.02] }]), t)), [SEAT_R.x, 0.33], UX(), "storm");
  inAng(cx, 1, k.A, DODI, lap(actAt(beats(97, [{ t: 0, mood: "shock", arms: ["rest", "rest"], look: [-0.6, 0.05] }]), t)), [SEAT_R.x, 0.8], DX(), "storm");
  k.rain(cx.cam, t, 0.45); });

// ======================================================================================
// ACT 7 (navy studio): the mechanism
// ======================================================================================
type SK = Studio & { far?: Map<number, ToonCard> };
const st = (from: number, to: number, act: (cx: Ctx, k: SK, t: number) => void, o: Partial<SceneDef> = {}) => ({ from, to, ...STUDIO, mk: () => new Studio() as unknown as SetLike, keys: PH, focus: () => FOC.toArray() as V3,
  act: (cx: Ctx) => { const k = cx.set as unknown as SK; pfxBegin(k.fx); act(cx, k, cx.t); pfxEnd(k.fx); }, ...o }) as SceneDef;
/** the two figures in the diorama (scaled cards): one leaning on the trunk, one standing a step away */
const mini = (cx: Ctx, k: SK, t: number, shock = 0) => { const s = 0.42; const a = MINI_A, b = MINI_B;
  const ca = cx.card(0); lit(ca, "studio"); ca.update(FANS[0], tame(actAt(beats(100, [{ t: 0, mood: shock > 0.5 ? "shock" : "story", arms: ["chest", "chest"], lean: -0.1 }]), t)), a.x, a.z, cx.cam, cx.set.sunDir, s, 0, shock > 0.5 ? shockEx(FANS[0], 1) : undefined);
  const cb = cx.card(1); lit(cb, "studio"); cb.update(FANS[3], tame(actAt(beats(101, [{ t: 0, mood: shock > 1.5 ? "shock" : "neutral", arms: ["rest", "rest"] }]), t)), b.x, b.z, cx.cam, cx.set.sunDir, s, 0, shock > 1.5 ? shockEx(FANS[3], 1) : undefined); };
// V1 86.45 - 89.0 "Petir nggak milih besi atau kayu.": orbit over the diorama; BESI over the angkot, KAYU over the tree, both struck out
const V1 = st(86.45, 89.0, (cx, k, t) => { const a = lerp(0.42, 0.08, easeIO(t / 2.55)); setCam(cx, V(Math.sin(a) * 16, lerp(5.5, 4.2, easeIO(t / 2.55)), Math.cos(a) * 16), V(0, 2.3, 0), 44); k.cloud.visible = true;
  k.tags.besi.show(ANG_P.clone().add(V(0, 2.0, 0)), 0.9, easeO((t - 0.3) / 0.3), easeIO((t - 1.75) / 0.35)); k.tags.kayu.show(TREE_P.clone().add(V(0, 5.0, 0)), 0.9, easeO((t - 0.6) / 0.3), easeIO((t - 1.95) / 0.35));
  mini(cx, k, t); const f = 0.6 * strikeK(t, 1.0, 0.25); k.cloudGlow.intensity = 40 * f; });
// V2 89.0 - 92.25 "Dia paling sering menyambar yang paling menjulang.": crane up the side; height bars grow beside each object (the
// tree's towers over the angkot's); the leader feels its way down from the cloud toward the tallest point
const V2 = st(89.0, 92.25, (cx, k, t) => { glide(cx, t, 0, 3.25, [[[5, 1.5, 13], [0, 1.8, 0], 42], [[4.5, 4, 13], [0.4, 3.2, -1], 42], [[3.5, 6.5, 11], [0.6, 4.6, -2], 44]], easeIO);
  const hb = easeO((t - 1.0) / 0.8), ha = easeO((t - 0.7) / 0.6); const [b0, b1] = k.bars; b0.visible = ha > 0.01; b0.scale.y = Math.max(0.01, 2.3 * S_ANG * ha); b0.position.y = b0.scale.y / 2; b1.visible = hb > 0.01; b1.scale.y = Math.max(0.01, CROWN * S_TREE * hb); b1.position.y = b1.scale.y / 2;
  k.leaderTo(easeIO((t - 1.6) / 1.4), 1); const top = treeTop(); if (t > 2.4) { for (let i = 0; i < 3; i++) k.fx.spark.add(top.clone().add(V(0, 0.2 + 0.3 * ((t * 3 + i / 3) % 1), 0)), 0.3, 0.8, i); }
  k.tags.besi.show(ANG_P.clone().add(V(0, 2.0, 0)), 0.8, 1 - easeIO(t / 0.4), 1); k.tags.kayu.show(TREE_P.clone().add(V(0, 5.0, 0)), 0.8, 1 - easeIO(t / 0.4), 1); mini(cx, k, t); k.cloudGlow.intensity = 6 + 6 * Math.sin(t * 9); });
// V3 92.25 - 94.35 "Di lapangan itu, pohon.": the return stroke into the crown: white flash; push in on the tree
const V3S = st(92.25, 94.35, (cx, k, t) => { glide(cx, t, 0, 2.1, [[[4.2, 6.5, 10.5], [0.8, 4.2, -3], 42], [[3.6, 5.2, 7.5], [0.9, 3.8, -3], 40]], easeO);
  const f = strikeK(t, 0.94, 0.5); showBolt(k.strike, f); k.leaderTo(1, t < 0.94 ? 1 : 0); k.cloudGlow.intensity = 60 * f; k.fill.position.copy(treeTop()); k.fill.intensity = 30 * f;
  const [b0, b1] = k.bars; b0.visible = b1.visible = t < 0.9; b0.scale.y = 2.3 * S_ANG; b0.position.y = b0.scale.y / 2; b1.scale.y = CROWN * S_TREE; b1.position.y = b1.scale.y / 2;
  if (f > 0.7) k.fx.ov.show(cx.cam, `v3${Math.round(t * 30)}`, (g, w, h) => wash(g, w, h, "230,240,255", 0.6 * f)); jolt(cx.cam, t, 0.94, 0.02); k.tree.struck(t > 0.94, t > 0.94 ? 0.8 : 0, 0); mini(cx, k, t, t > 1.0 ? 0.2 : 0); });
// V4 94.35 - 96.65 "Arusnya melompat ke orang di dekatnya,": close on the trunk and the man leaning on it: a side flash jumps across
const V4 = st(94.35, 96.65, (cx, k, t) => { const c = MINI_A.clone().add(V(-0.2, 0.5, 0)); glide(cx, t, 0, 2.3, [[v3(c.clone().add(V(-1.5, 0.4, 2.8))), v3(c), 36], [v3(c.clone().add(V(-1.1, 0.25, 2.1))), v3(c), 32]], easeIO);
  const f = Math.max(strikeK(t, 0.7, 0.35), 0.8 * strikeK(t, 1.0, 0.25)); showBolt(k.arc, f); k.tree.struck(true, 0.6, 0); k.fill.position.copy(c); k.fill.intensity = 14 * f; mini(cx, k, t, t > 0.7 ? 1 : 0);
  for (let i = 0; i < 6; i++) if (f > 0.3) k.fx.spark.add(MINI_A.clone().add(V(0, 0.72, 0)).add(V(0.2 * Math.sin(i * 7), 0.2 * Math.cos(i * 5), 0)), 0.25, f, i); });
// V5 96.65 - 98.6 "dan menjalar lewat tanah.": top-down, the view spinning slowly: rings of current spread over the ground from the
// roots, through the feet of the man standing near; they fade long before the angkot
const V5 = st(96.65, 98.6, (cx, k, t) => { const sp = lerp(0, 0.7, easeIO(t / 1.95)), h = lerp(17, 15, easeIO(t / 1.95)); const c = TREE_P.clone().lerp(ANG_P, 0.45); k.cloud.visible = false; const cam = c.clone().add(V(0, h, 0.01)); cx.cam.up.set(Math.sin(sp), 0, -Math.cos(sp));
  cx.cam.position.copy(cam); cx.cam.lookAt(c); cx.cam.fov = 50; cx.cam.updateProjectionMatrix(); cx.cam.updateMatrixWorld(); FOC.copy(c);
  k.current(clamp01((t - 0.2) / 1.6), 1); k.tree.struck(true, 0.4, 0); mini(cx, k, t, t > 0.9 ? 2 : 1); });

// ======================================================================================
// back on the field after the storm; ACT 8 (next August): the ending
// ======================================================================================
// V6 98.6 - 101.0 "Yang bahaya bukan besi.": after the rain: a low pass over the angkot's beaded roof, the two inside, dry
const V6 = sc(98.6, 101.0, AFTER, field({ look: "after", shadowAt: ANG, shadowSize: 12, struck: true }), (cx, k, t) => {
  k.A.setWin(0); k.A.setDoor(0); k.A.wet(t, 0.25, 0);
  glide(cx, t, 0, 2.4, [[v3(aw(k, [-2.0, 6.5, 3.0])), v3(aw(k, [0, 1.6, 0])), 44], [v3(aw(k, [-3.2, 3.4, 1.4])), v3(aw(k, [0, 1.5, 0.3])), 40], [v3(aw(k, [-3.4, 1.6, 0.6])), v3(aw(k, [0.4, 1.47, 0.55])), 34]], easeIO, aw(k, [0.4, 1.5, 0.55]));
  inAng(cx, 0, k.A, UDIN, lap(actAt(beats(110, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.4, 0] }]), t)), [SEAT_R.x, 0.33], UX(), "after");
  inAng(cx, 1, k.A, DODI, lap(actAt(beats(111, [{ t: 0, mood: "worried", arms: ["rest", "rest"], look: [-0.5, 0.05] }]), t)), [SEAT_R.x, 0.8], DX(), "after");
  for (let i = 0; i < 30; i++) k.fx.ripple.add(aw(k, [(hash(i) - 0.5) * 1.4, 2.32, (hash(i * 3) - 0.5) * 4]), 0.05 + 0.1 * ((t * 2 + hash(i * 7)) % 1), 0.5, 0); });
// V7 101.0 - 103.3 "Tapi pohon tempat semua orang neduh.": the beringin, its trunk split by a charred scar, still smoking, a limb on
// the ground; people keep their distance; low push up toward the scar
const V7 = sc(101.0, 103.3, AFTER, field({ look: "after", shadowAt: [BER[0], 0, BER[2] + 4], shadowSize: 16, struck: true }), (cx, k, t) => {
  glide(cx, t, 0, 2.3, [[[BER[0] + 2.5, 0.6, BER[2] + 14], [BER[0], 2.6, BER[2]], 40], [[BER[0] + 1.2, 1.2, BER[2] + 8.0], [BER[0] + 0.15, 3.4, BER[2] + 1], 40]], easeIO, k.tree.trunk(3)); k.fill.position.set(BER[0] + 0.8, 3.0, BER[2] + 4.0); k.fill.intensity = 16; k.fill.distance = 10; k.fill.color.set("#fff0dc"); k.tree.struck(true, 0.35 + 0.15 * Math.sin(t * 7), 1);
  for (let i = 0; i < 6; i++) { const ph = (t * 0.5 + i / 6) % 1; k.fx.smoke.add(k.tree.trunk(2.4 + 2.6 * hash(i)).add(V(0, ph * 2, 0.2)), 0.7 + ph * 1.2, 0.3 * (1 - ph), i); }
  [[FANS[1], 6, 13], [FANS[4], 7.2, 13.6], [HOME[0], -6, 14]].forEach(([S, dx, dz], j) => stand(cx, farCard(cx, k, 100 + j), S as CharSpec, actAt(beats(112 + j, [{ t: 0, mood: "worried", arms: ["chest", "rest"], look: [-0.3, -0.1] }]), t), V(BER[0] + (dx as number), 0, BER[2] + (dz as number)), mudEx(S as CharSpec, 0.6, j), "after")); });
// W1 103.3 - 106.5 "Agustusan tahun depan, guntur pertama terdengar.": golden August: new banner (KE-82), a match on; crane down
// from the banner; at the rumble every head turns up
const W1 = sc(103.3, 106.5, NEXTL, field({ look: "next", year: 82, shadowAt: [0, 0, 10], shadowSize: 26, struck: true }), (cx, k, t) => {
  glide(cx, t, 0, 3.2, [[[1.6, 3.2, 29.5], [-3, 2.8, 21.5], 40], [[1.6, 2.4, 25.5], [-1, 2.0, 14], 42], [[1.2, 1.7, 19.5], [-1, 1.5, 6], 44]], easeIO);
  const g = 1.45; const L = MATCH(t < g ? t : g, [0, 6]).map((q, j) => ({ ...q, v: t > g ? [0, 0] as [number, number] : q.v, look: (t > g + 0.1 ? [0.1 * (j % 3 - 1), -0.7] : [0.3, 0]) as [number, number], mood: (t > g + 0.1 ? "surprised" : "excited") as Beat["mood"] })); players(cx, k, t, L, "morn", 20);
  stand(cx, farCard(cx, k, 40), DODI, actAt(beats(120, [{ t: 0, mood: "excited", arms: ["rest", "rest"] }, { t: g + 0.1, mood: "surprised", look: [0, -0.7] }]), t), V(-3, 0, 9.5), DX(), "morn");
  const f = 0.5 * strikeK(t, g, 0.3); k.flash(0.1 * f, f); jolt(cx.cam, t, g, 0.006); rollBall(k, t, 0, g, [-1, 0, 6], [2, 0, 6.4]); });
// W2 106.5 - 110.15 "Satu tim langsung lari ke angkot Pak Udin. Desak-desakan.": the whole red team sprints for the angkot, low
// and fast beside them; they bunch into a shoving queue at the open door and duck in ONE BY ONE through the doorway (v1 note
// 12: nobody through the body); the door slides shut, the angkot rocking, faces squashed on the glass
const W2 = sc(106.5, 110.15, NEXTL, field({ look: "next", year: 82, shadowAt: aw0(-4, 0), shadowSize: 20, struck: true }), (cx, k, t) => {
  const shut = 3.3; k.A.setDoor(t < shut ? 1 : 1 - easeIO((t - shut) / 0.3));
  const team = [HOME[0], HOME[1], HOME[2], HOME[3], HOME[4], DODI], te = (j: number) => 1.75 + 0.25 * j;
  const door = aw(k, [-1.28, 0, -0.5]), sill = aw(k, [-0.55, 0, -0.5]), ais = aw(k, [0.1, 0, -0.3]);
  if (t < 1.75) glide(cx, t, 0, 1.75, [[[2, 0.6, 7], [2, 1.0, 12], 44], [[6, 0.8, 16], [10, 1.0, 22], 44], [[10.5, 1.3, 22.5], v3(aw(k, [-1.6, 1.0, -0.5])), 42]], easeIO);
  else { const u = easeIO((t - 1.75) / 1.9); setCam(cx, lv(V(10.5, 1.3, 22.5), aw(k, [-4.6, 1.35, -2.6]), u), lv(aw(k, [-1.6, 1.0, -0.5]), aw(k, [-0.9, 1.15, -0.4]), u), 42); }
  team.forEach((S, j) => { let ahead = 0; for (let i = 0; i < j; i++) ahead += easeIO(clamp01((t - te(i)) / 0.2));
    const slot = aw(k, [-1.28 - 0.5 * Math.max(0, j - ahead), 0, -0.5 + 0.12 * Math.sin(j * 2.1) * Math.min(1, j - ahead)]);
    const st0 = V(4 - j * 1.2, 0, 10 + (j % 2) * 1.5), u = clamp01((t / 1.75) * (1.12 - j * 0.04)); let p = lv(st0, slot, easeIO(u));
    const a = t - te(j); if (a > 0) p = lv(lv(slot, door, easeIO(a / 0.08)), lv(sill, ais, easeIO((a - 0.26) / 0.12)), easeIO((a - 0.08) / 0.18));
    const y = (FLOOR_Y - 0.02) * easeIO((a - 0.1) / 0.14), moving = u < 0.99 || a > 0;
    const P0 = moving ? walk(actAt(beats(121 + j, [{ t: 0, mood: "scared", arms: j % 2 ? ["up", "rest"] : ["rest", "up"] }]), t), t * 2.8 + j * 0.4, a > 0 ? 0.8 : 1.4) : actAt(beats(121 + j, [{ t: 0, mood: "nervous", arms: ["up", "up"], look: [0.4, 0] }]), t + j * 0.3);
    const c = cx.card(j); c.depthPull = 0; stand(cx, c, S, crouch(P0, S, easeIO((a - 0.04) / 0.12)), V(p.x, y, p.z), jerseyEx(S, S === DODI ? 9 : HOME_N[j]), "morn", y < 0.05); c.setVisible(a < 0.36); });
  const rockK = clamp01((t - 2.0) / 0.4); k.A.rock(0.04 * rockK * Math.sin(t * 13), 0.015 * rockK * Math.sin(t * 9));
  // squashed faces at the windows once inside (the seat by the door only after it shuts)
  ([[-0.62, 0.4, 2.2], [-0.6, 1.3, 2.4], [0.6, 1.0, 2.6], [0.6, 0.1, 2.8], [-0.62, -0.6, shut + 0.25]] as [number, number, number][]).forEach(([x, z, from], j) => { if (t < from) return;
    inAng(cx, 7 + j, k.A, HOME[j], actAt(beats(130 + j, [{ t: 0, mood: "nervous", arms: ["up", "rest"] }]), t), [x, z], jerseyEx(HOME[j], HOME_N[j]), "morn"); });
  for (const [p, life] of burst(t, 0.3, 1.2, 20, V(2, 0.05, 12), V(0.3, 1, 0.6), 0.6, 2, 1, 4)) k.fx.dust.add(p, 0.6, 0.5 * (1 - life), life * 6); });
// W3 110.15 - 115.4 "Yang paling duluan nyampe, peluit masih di mulut... Bang Jaja.": inside the packed cabin, from up front the
// camera pushes down the aisle past squashed shoulders to the best seat: Bang Jaja, bolt upright, hands in his lap, whistle
// still in his mouth, Udin flat beside him; a last slide across to Dodi grinning. Hold, then black.
const W3 = sc(110.15, 115.4, CAB(NEXTL, 0.25), field({ look: "next", year: 82, shadowAt: ANG, shadowSize: 10, struck: true }), (cx, k, t) => {
  k.A.setWin(0); k.A.setDoor(0); k.A.rock(0.01 * Math.sin(t * 6), 0); const u = ease5(t / 3.0), s2 = easeIO((t - 3.7) / 0.8);
  const camP = lv(aw(k, [0.05, 1.52, -1.1]), aw(k, [-0.3, 1.47, -0.55]), u), lookJ = lv(aw(k, [0.2, 1.35, 0.6]), aw(k, [0.56, 1.45, 0.55]), u), lookD = aw(k, [-0.56, 1.42, 0.95]);
  setCam(cx, camP.clone().add(aw(k, [0.08 * s2, 0, 0]).sub(aw(k, [0, 0, 0]))), lv(lookJ, lookD, s2), lerp(56, 46, u), lv(lookJ, lookD, s2)); drift(cx.cam, t, 0.3);
  cabFill(k, aw(k, [0, 1.75, 0.2]), 1.3);
  inAng(cx, 0, k.A, JAJA, lap(actAt(beats(140, [{ t: 0, mood: "nervous", arms: ["rest", "rest"], look: [-0.3, 0.02] }, { t: 2.9, mood: "nervous", look: [-0.6, 0.02] }]), t)), [SEAT_R.x, 0.55], both(refEx(JAJA, 1), sweatEx(JAJA, t, 0.55)), "cab");
  inAng(cx, 1, k.A, UDIN, lap(actAt(beats(141, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [-0.5, 0.02] }]), t)), [SEAT_R.x, 1.15], UX(), "cab");
  inAng(cx, 2, k.A, DODI, lap(actAt(beats(142, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [0.5, 0] }, { t: 3.7, mood: "laugh", look: [0.6, 0] }]), t)), [SEAT_L.x, 0.95], DX(), "cab");
  ([[SEAT_L.x, 0.3, 0], [SEAT_L.x, 1.6, 1], [SEAT_R.x, 1.75, 2], [SEAT_L.x, 2.05, 3]] as [number, number, number][]).forEach(([x, z, j]) => inAng(cx, 3 + j, k.A, HOME[j], lap(actAt(beats(143 + j, [{ t: 0, mood: "nervous", arms: ["rest", "rest"], look: [x > 0 ? -0.4 : 0.4, 0] }]), t)), [x, z], jerseyEx(HOME[j], HOME_N[j]), "cab"));
  const fade = easeIO((t - 4.85) / 0.4); if (fade > 0) k.fx.ov.show(cx.cam, `f${Math.round(fade * 30)}`, (g, w, h) => wash(g, w, h, "0,0,0", fade)); });

// ---------------- the reel (built up act by act; the later acts are added below) ----------------
export const PETIR_SCENES_1: SceneDef[] = [P1, P2, P3, P4, Q1, Q2, Q3, Q4];
void kick; void hash; void easeI; void ease5; void wash; void vignette; void speedLines; void cardPt; void BER; void ANG; void ANG_YAW; void CROWN; void makeBolt; void showBolt; void SEAT_L; void HOME_N; void AWAY_N; void FANS; void IBU_KOPI; void REMAJA; void refEx; void shockEx; void ringEx; void mudEx; void soakEx; void faintEx; void dizzyEx; void fanEx; void flushEx; void headAt; void hideCards; void mdl; void JAJA; void STORM; void GATH; void AFTER; void NEXTL; void STUDIO; void OVEN; void Studio;
export type { Bolt };
export const PETIR_SCENES: SceneDef[] = [...PETIR_SCENES_1, R1, R2, R3, R4, R5, R6, R7, R8, S1, S2, S3, S4, S5, T1, T2, T3, U1, U2, U3, U4, U5, U6, U7, U8, U9, V1, V2, V3S, V4, V5, V6, V7, W1, W2, W3];
export const PETIR_FRAMES = Math.round(115.4 * FPS);
export const PetirFilm: React.FC = () => {
  const [ok, setOk] = React.useState(hasModels()), [h] = React.useState(() => (hasModels() ? null : delayRender("petir models", { timeoutInMilliseconds: 240000 })));
  React.useEffect(() => { if (!ok) loadModels().then(() => { setOk(true); if (h !== null) continueRender(h); }); }, [ok, h]);
  return ok ? <Reel scenes={PETIR_SCENES} /> : null;
};
/** motion-blurred render: 4 samples per frame over a 180 degree shutter (120 fps; average with scripts/motion_blur.mjs) */
export const PetirFilmBlur = withBlur(PetirFilm, 4);

// "Kenapa Dokter Bedah Nggak Pakai Baju Putih?" (Baju Operasi Hijau, history version, 90.5 s). The user's narration
// (ElevenLabs, sped to 1.10x: public/hijau/voice/voice_1.10x.wav) drives every cut; word times in words.json
// (audio/align_words.py). Look and staging follow the hospital reference (docs/style-references/
// frame-by-frame-ly8IwD1fj-M.md): teal/cold white operating room vs warm corridor, windows as the key light, big bloom,
// soft shadows, dust in the air, low dutch angles in the OR, one long camera move per shot, top-down + spin, a
// painting montage that reveals the colour stroke by stroke, relaxed faces in the painted room, "?" and "!" marks.
// The screen-space graphics (hook text, name plate, the red-sensitivity meter, the green afterimage blob, the "try it"
// red screen, the year counter, one-frame flashes) and the captions are drawn by Final.tsx over this film.
// Shots (seconds, cut on the word that starts them):
//   0.00 inside the EMPTY white room: cobweb, dust, through the open door the queue outside   2.23 corridor: a surgeon
//   peeks into the white room, shakes his head, joins the queue; the green door opens        6.60 1914 white OR crane
//  11.61 wall / sheet / gown pan   15.29 tile wiped, sparkles   17.64 Sherman intro (low dutch)   21.08 staring at the
//  wound -> glare -> tired eyes   26.90 top-down: black cloths   29.87 spinach against the tiles "!"   32.78 the paint
//  can (HIJAU BAYAM), the roller, the floor   37.00 tilt up: the upper wall stays light   38.96 into the other, white
//  room   41.60 the green room: Sherman content   43.32 the schedule board (tally for room 2) -> the empty white door
//  47.88 "Kenapa hijau?"   48.99 staring at red   53.10 POV: red -> white wall (blob drawn by Final.tsx)   59.53 glare
//  63.36 the same POV in green -> relaxed   68.17 try it (red screen in Final.tsx, then a white wall)   72.47 today's OR
//  80.72 team in green and blue   84.42 "not just calming" (soft)   86.99 the surgeon's eyes, sharp -> loop to frame 0
import React from "react";
import * as THREE from "three";
import { continueRender, delayRender } from "remotion";
import { actAt, FPS, hash, sm } from "../../lib/acting";
import { CharSpec, Pose } from "../../lib/toon2";
import { SU, ToonCard } from "../../lib/toonCard";
import { Reel, SceneDef, SetLike, Ctx, withBlur } from "../../lib/scene";
import { SpritePool, TEX } from "../kopi/fx";
import { canvasTex } from "../ketindihan2/sets";
import { V, at, lerp, actor, put, reach, move, hold1, headW, P3, walk, shake, nod, path, goTo, crouch } from "../ladakh/rig";
import { NOINK } from "../bridge/ink";
import { gest, ARMS } from "../wayan/life";
import { loadHijau, hijauReady, toolMdl, ToolName } from "./models";
import { Ruang, Lorong, Modern, RuangOpts, LorongOpts, FIELD, OR, STROKES, CORR, DOOR_W, DOOR_G, BOARD_X, M_TOP, V3 } from "./rs";
import { SHERMAN, DOKTER, PERAWAT, TUKANG, TIM, kit1914, kitNow, roundGlassesEx, nurseEx, overallEx, tiredEx, reliefEx, both, headAt, Ex } from "./cast";

const cut = (t: number) => Math.round(t * FPS) / FPS;
export const T = { a1: 0, a2: cut(2.23), b1: cut(6.6), b2: cut(11.61), b3: cut(15.29), c1: cut(17.64), c2: cut(21.08), c3: cut(26.9), c4: cut(29.87), d1: cut(32.78), d2: cut(37.0), d3: cut(38.96),
  e1: cut(41.6), e2: cut(43.32), f1: cut(47.88), f2: cut(48.99), f3: cut(53.1), g1: cut(59.53), g2: cut(63.36), h1: cut(68.17), i1: cut(72.47), i2: cut(80.72), i3: cut(84.42), i4: cut(86.99), end: 90.5 };
export const HIJAU_FRAMES = Math.round(T.end * FPS);

// ---------------- looks ----------------
type G3 = [V3, V3, number];
type Look = Pick<SceneDef, "fog" | "dens" | "bg" | "cInf" | "env" | "exposure" | "bloom" | "sat" | "contrast" | "grade" | "near" | "far" | "ao" | "cardPull">;
const WHITE: Look = { cardPull: 0.18, fog: "#e8eef0", dens: 0.003, bg: "#e8eef0", env: 0.5, exposure: 0.02, bloom: 0.85, sat: 0.06, contrast: 0.14, cInf: 2.5, near: 0.03, far: 900, grade: [[0.42, 0.52, 0.56], [0.56, 0.56, 0.53], 0.26] as G3 };
const GREEN: Look = { ...WHITE, fog: "#e6ead8", bg: "#e6ead8", bloom: 0.6, sat: 0.16, exposure: 0.03, grade: [[0.42, 0.52, 0.46], [0.62, 0.57, 0.46], 0.22] as G3 };
const CORRL: Look = { ...WHITE, fog: "#f0dcc0", bg: "#f0dcc0", dens: 0.005, env: 0.4, bloom: 0.75, sat: 0.2, exposure: 0.02, grade: [[0.46, 0.42, 0.52], [0.68, 0.56, 0.42], 0.3] as G3 };
const MODL: Look = { ...WHITE, fog: "#e4f0f0", bg: "#e4f0f0", bloom: 0.8, sat: 0.12, grade: [[0.38, 0.52, 0.56], [0.56, 0.58, 0.56], 0.25] as G3 };

// ---------------- effects carried by every set: hands, sleeves, glints, "?" "!" marks, a sheet, a rag ----------------
const markT = (ch: string, col: string) => canvasTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.font = "bold 210px Arial Black, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 26; g.strokeStyle = "#1a1418"; g.strokeText(ch, 128, 140); g.fillStyle = col; g.fillText(ch, 128, 140); });
const MARKS = { q1: markT("?", "#ffd63a"), q2: markT("?", "#ff7ab0"), q3: markT("?", "#5ad8ff"), ex: markT("!", "#ffd63a") };
type FX = { hands: THREE.Mesh[]; sleeves: THREE.Mesh[]; stars: SpritePool; marks: Record<keyof typeof MARKS, SpritePool>; sheet: THREE.Mesh; rag: THREE.Mesh; tools: THREE.Object3D[] };
/** the instrument each hand slot holds while operating: surgeon (forceps, scalpel), assistant (clamp, scissors), nurse (clamp) */
const TOOL_OF: ToolName[] = ["forceps", "scalpel", "clamp", "scissors", "clamp"];
/** held instruments are drawn 1.5x real size: the toon heads are ~0.5 m, so real 17 cm tools read as specks */
const TOOL_K = 1.5;
const UNIT = new THREE.CylinderGeometry(1, 1, 1, 14);
const addFx = (R: THREE.Object3D): FX => {
  const hand = () => { const h = new THREE.Mesh(new THREE.SphereGeometry(17 * SU, 20, 14), new THREE.MeshBasicMaterial({ color: "#191514" })); h.visible = false; h.renderOrder = 10; h.layers.set(NOINK); R.add(h); return h; };
  const sleeve = (c: string) => { const m = new THREE.Mesh(UNIT, new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })); m.visible = false; m.castShadow = true; R.add(m); return m; };
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.75, 16, 12).translate(0, -0.375, 0), new THREE.MeshStandardMaterial({ color: "#f8f8f4", roughness: 0.9, side: THREE.DoubleSide })); sheet.castShadow = true; sheet.visible = false; R.add(sheet);
  const rag = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.02), new THREE.MeshStandardMaterial({ color: "#fbfbf6", roughness: 1 })); rag.visible = false; R.add(rag);
  const pool = (t: THREE.Texture) => new SpritePool(R, t, 6, false, "#ffffff");
  const tools = TOOL_OF.map((n) => { const o = toolMdl(n); o.scale.multiplyScalar(TOOL_K); o.visible = false; R.add(o); return o; });
  return { tools, hands: Array.from({ length: 8 }, hand), sleeves: [sleeve("#efe8d8"), sleeve("#efe8d8")], stars: new SpritePool(R, TEX.star, 40, true, "#ffffff"), marks: { q1: pool(MARKS.q1), q2: pool(MARKS.q2), q3: pool(MARKS.q3), ex: pool(MARKS.ex) }, sheet, rag };
};
const fxBegin = (F: FX) => { F.hands.forEach((h) => (h.visible = false)); F.tools.forEach((o) => (o.visible = false)); F.sleeves.forEach((s) => (s.visible = false)); F.stars.begin(); Object.values(F.marks).forEach((p) => p.begin()); F.sheet.visible = F.rag.visible = false; };
const fxEnd = (F: FX) => { F.stars.end(); Object.values(F.marks).forEach((p) => p.end()); };
const hold = (F: FX, i: number, p: THREE.Vector3, cam: THREE.Camera, sc = 1) => { const h = F.hands[i]; h.position.copy(p).addScaledVector(cam.position.clone().sub(p).normalize(), 0.012 * sc); h.scale.setScalar(sc); h.visible = true; };
/** an instrument in hand slot k: gripped at the hand, pointing along d (tip first), its flat side turned to the camera */
const inHand = (F: FX, k: number, hand: THREE.Vector3, d: THREE.Vector3, cam: THREE.Camera, grip = 0.055 * TOOL_K) => { const o = F.tools[k]; if (!o) return;
  const y = d.clone().normalize(), toCam = cam.position.clone().sub(hand).normalize(), z = toCam.addScaledVector(y, -toCam.dot(y)).normalize(), x = y.clone().cross(z);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); o.position.copy(hand).addScaledVector(y, -grip); o.visible = true; };
/** a 3D sleeve from a shoulder (off screen) to the hand + the black hand (close-ups without the card) */
const arm3d = (F: FX, i: number, sh: THREE.Vector3, hand: THREE.Vector3, cam: THREE.Camera, r = 0.045) => { const m = F.sleeves[i], d = hand.clone().sub(sh), L = d.length(); m.position.copy(sh).addScaledVector(d, 0.5 - 0.04 / L); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); m.scale.set(r, L - 0.08, r); m.visible = true; hold(F, 6 + i, hand, cam, 1.4); };
/** "?" / "!" marks popping around a head: k 0..1 appear (overshoot), they bob */
const marks = (F: FX, cx: Ctx, head: THREE.Vector3, k: number, t: number, kinds: (keyof typeof MARKS)[], size = 0.3) => { if (k <= 0.01) return; const right = V(1, 0, 0).applyQuaternion(cx.cam.quaternion), up = V(0, 1, 0).applyQuaternion(cx.cam.quaternion);
  kinds.forEach((kd, i) => { const u = Math.max(0, Math.min(1, k * 1.6 - i * 0.25)); if (u <= 0) return; const pop = u < 0.6 ? sm(u / 0.6) * 1.18 : 1.18 - 0.18 * sm((u - 0.6) / 0.4), a = (i - (kinds.length - 1) / 2) * 0.9;
    F.marks[kd].add(head.clone().addScaledVector(right, Math.sin(a) * 0.36).addScaledVector(up, 0.32 + Math.cos(a) * 0.12 + 0.02 * Math.sin(t * 5 + i)), size * pop, 1, 0.15 * Math.sin(t * 3 + i * 2)); }); };
/** star glints on bright surfaces (pure function of t: each star lives 0.5 s) */
const glints = (F: FX, pts: THREE.Vector3[], t: number, k: number, size = 0.16, rate = 3) => { if (k <= 0.01) return; pts.forEach((p, i) => { const ph = ((t * rate + hash(i * 3.7) * 7) % 1.6) / 1.6; if (ph > 0.35) return; const u = ph / 0.35; F.stars.add(p, size * Math.sin(Math.PI * u) * (0.7 + 0.6 * hash(i)), k, u * 1.5); }); };

// ---------------- sets ----------------
type RS = Ruang & { fx: FX }; type LS = Lorong & { fx: FX }; type MS = Modern & { fx: FX };
const ruang = (o: RuangOpts) => () => { const s = new Ruang(o) as RS; s.fx = addFx(s.root); return s as unknown as SetLike; };
const lorong = (o: LorongOpts = {}) => () => { const s = new Lorong(o) as LS; s.fx = addFx(s.root); return s as unknown as SetLike; };
const modern = () => () => { const s = new Modern() as MS; s.fx = addFx(s.root); return s as unknown as SetLike; };
const RX = (cx: Ctx) => cx.set as unknown as RS, LX = (cx: Ctx) => cx.set as unknown as LS, MX = (cx: Ctx) => cx.set as unknown as MS;

type Lit = "w" | "g" | "c" | "m" | "red";
const lit = (c: ToonCard, w: Lit) => { const L: Record<Lit, [number, string, string]> = { w: [0.34, "255,250,240", "70,100,120"], g: [0.34, "255,240,210", "50,90,70"], c: [0.4, "255,222,176", "90,66,100"], m: [0.32, "240,250,255", "50,100,110"], red: [0.5, "255,150,140", "70,40,70"] };
  [c.shade, c.liftCol, c.shadeCol] = L[w]; };
const stand = (cx: Ctx, i: number, S: CharSpec, P: Pose, x: number, z: number, l: Lit, ex?: Ex) => { const c = cx.card(i); lit(c, l); put(c, S, P, x, z, cx, 0, ex); return c; };
const roll = (cx: Ctx, a: number) => { if (Math.abs(a) < 1e-4) return; cx.cam.rotateZ(a); cx.cam.updateMatrixWorld(); };
const topDown = (cx: Ctx, p: THREE.Vector3, h: number, r: number, fov = 46) => { const c = cx.cam; c.position.set(p.x, p.y + h, p.z + 0.004); c.up.set(0, 0, -1); c.lookAt(p); c.rotateZ(r); c.fov = fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); };
const camRight = (cx: Ctx) => V(1, 0, 0).applyQuaternion(cx.cam.quaternion);
/** both hands working at the field (small moves); the screen-left hand takes the screen-left spot */
const operate = (cx: Ctx, F: FX, ci: number, hi: number, S: CharSpec, P: Pose, x: number, z: number, l: Lit, ex: Ex | undefined, t: number, seed: number, w = 1, fieldP: V3 = FIELD, lean?: THREE.Vector3) => {
  const c = cx.card(ci); lit(c, l); const f = V(...fieldP), r = camRight(cx);
  const a = f.clone().add(V(-0.06 + 0.012 * Math.sin(t * 3.1 + seed), 0.035 + 0.012 * Math.sin(t * 4.3 + seed), 0.0)), b = f.clone().add(V(0.06 + 0.012 * Math.sin(t * 2.7 + seed * 2), 0.04 + 0.01 * Math.sin(t * 3.7 + seed), 0.0));
  const [L, R] = a.dot(r) < b.dot(r) ? [a, b] : [b, a]; let Q = reach(c, S, P, 0, L, x, z, cx, 0, ex, w); Q = reach(c, S, Q, 1, R, x, z, cx, 0, ex, w);
  if (w > 0.5) { hold(F, hi, L, cx.cam, 0.8); hold(F, hi + 1, R, cx.cam, 0.8);
    // the instruments: tips down in the field, handles out to each side and up (never straight up: in the close-ups that
    // pointed them at the face), a slow working tilt
    const back = V(x - f.x, 0, z - f.z).normalize();
    [L, R].forEach((h, j) => { const side = lean ?? h.clone().sub(f).setY(0).normalize(), d = back.clone().multiplyScalar(0.45).add(V(0, 0.55, 0)).addScaledVector(side, 0.8 + 0.1 * Math.sin(t * 2.3 + seed + j)).normalize(); inHand(F, hi + j, h, d, cx.cam); }); }
  return Q;
};

/** a scrub nurse holding an instrument ready to pass (hand slot 4: a clamp, tip up, in the screen-right hand) */
const nurseTool = (cx: Ctx, F: FX, ci: number, S: CharSpec, P: Pose, x: number, z: number, l: Lit, ex?: Ex) => {
  const c = cx.card(ci); lit(c, l); const r = camRight(cx), toCam = cx.cam.position.clone().sub(V(x, 0, z)).setY(0).normalize();
  const p = V(x, 1.1, z).addScaledVector(r, 0.2).addScaledVector(toCam, 0.24); reach(c, S, P, 1, p, x, z, cx, 0, ex);
  hold(F, 4, p, cx.cam, 0.8); inHand(F, 4, p, V(0, -1, 0).addScaledVector(r, 0.3).addScaledVector(toCam, -0.15), cx.cam, 0.05 * TOOL_K); return c;
};

// ---------------- the cast's kits ----------------
const DOK5: CharSpec = { R: 96, bodyW: 228, bodyH: 258, legLen: 314, skin: "#fbf9f6", hair: { color: "#5a3a22", style: "short" }, moustache: "thin", moustacheColor: "#5a3a22", hat: "none", head: { bTop: 0.97, bBot: 0.94, nTop: 2.4, nBot: 2.6, drift: -0.03 }, cloth: { top: "#f6f6f2", bottom: "#f6f6f2", bottomFrom: 0.99, collar: "round" } };
const shEx = (mask: "on" | "down" | "none" = "down", extra?: Ex) => both(kit1914(SHERMAN, mask), roundGlassesEx(SHERMAN), extra);
const dEx = (i: number, mask: "on" | "down" = "on") => kit1914(DOKTER[i], mask);
const nEx = (i: number) => nurseEx(PERAWAT[i]);
const tEx = (i: number, k = 1) => overallEx(TUKANG[i], i ? "#4a6a7a" : "#3a5a8a", "#3f6e4a", k);
const MOD_CAPS: [string, string | undefined][] = [["#2a3a6a", "#f4f4f0"], ["#f4a8c8", "#e8508a"], ["#3f8a72", undefined], ["#3a6aa8", "#f4f4f0"]];
const mEx = (i: number, mask = true) => kitNow(TIM[i], MOD_CAPS[i][0], MOD_CAPS[i][1], mask);

// ---------------- the 1914 OR team (positions in the Ruang set: table along x, patient's head at -x) ----------------
/** the assistant works the left edge of the wound, both handles leaning to his own side: leaning toward Sherman they stood up across his face */
const AS_FIELD: V3 = [FIELD[0] - 0.1, FIELD[1], FIELD[2] - 0.03], AS_LEAN = V(-1, -0.52, 0); // nearly flat: in the low shots raised ring handles covered his own mask
const SH: [number, number] = [0.25, -0.7], AS: [number, number] = [-0.42, -0.7], NU: [number, number] = [1.78, 0.32], AN: [number, number] = [-1.2, 0.32];
const A_AS = gest(201, [{ t: 0, mood: "neutral", look: [0.1, 0.6] }], 0, 30, 2.2, [["rest", "rest"]]), A_NU = gest(202, [{ t: 0, mood: "neutral", look: [-0.4, 0.4] }, { t: 2.6, mood: "story", look: [-0.5, 0.2] }], 0, 30, 1.8, ARMS.calm);
const A_AN = gest(203, [{ t: 0, mood: "neutral", look: [0.5, 0.4] }, { t: 3, mood: "neutral", look: [0.2, 0.6] }], 0, 30, 2.5, [["rest", "rest"], ["clasp", "clasp"]]);
/** the surrounding team at work (assistant, nurse, anaesthetist); `l` lighting; from = first card index */
const team1914 = (cx: Ctx, F: FX, t: number, l: Lit, from = 1, o: { as?: boolean; nu?: boolean; an?: boolean } = {}) => {
  if (o.as !== false) operate(cx, F, from, 2, DOKTER[1], actAt(A_AS, t), AS[0], AS[1], l, dEx(1), t, 3, 1, AS_FIELD, AS_LEAN);
  if (o.nu !== false) nurseTool(cx, F, from + 1, PERAWAT[0], actAt(A_NU, t), NU[0], NU[1], l, nEx(0));
  if (o.an !== false) stand(cx, from + 2, DOKTER[2], actAt(A_AN, t), AN[0], AN[1], l, dEx(2));
};

// =============================== A1: THE EMPTY WHITE ROOM (hook) ===============================
// the queue in the corridor (Lorong set): facing the green door (+x); the newcomer joins at the end (in front of the white door)
const Q: [number, number][] = [[1.0, -0.85], [0.3, -0.85], [-0.4, -0.85], [-1.1, -0.85], [-1.8, -0.85]];
const QS = [DOKTER[2], DOKTER[1], DOKTER[4], DOKTER[0], DOKTER[3]], QI = [2, 1, 4, 0, 3];
const QA = [
  actor(301, [{ t: 0, mood: "neutral", look: [0.7, 0.45], arms: ["rest", "chest"] }, { t: 2.2, mood: "worried", look: [0.7, 0.4] }, { t: 4.6, mood: "excited", look: [0.8, 0], arms: ["rest", "rest"] }]),
  gest(302, [{ t: 0, mood: "neutral", look: [0.8, 0] }, { t: 3.4, mood: "smug", look: [0.8, 0] }], 0, 30, 2.4, [["clasp", "clasp"], ["chest", "rest"]]),
  gest(303, [{ t: 0, mood: "suspicious", look: [0.8, -0.1] }, { t: 1.8, mood: "neutral", look: [-0.6, 0] }, { t: 3.2, mood: "neutral", look: [0.8, 0] }], 0, 30, 2.0, [["hip", "hip"], ["clasp", "clasp"]]),
  gest(304, [{ t: 0, mood: "neutral", look: [0.85, 0] }, { t: 2.6, mood: "story", look: [-0.6, 0] }, { t: 3.6, mood: "laugh", look: [-0.6, 0] }, { t: 5, mood: "neutral", look: [0.85, 0] }], 0, 30, 1.6, ARMS.talk),
  gest(305, [{ t: 0, mood: "neutral", look: [0.85, 0.05] }, { t: 2.2, mood: "smug", look: [0.85, 0] }], 0, 30, 2.2, [["hip", "rest"], ["clasp", "clasp"], ["chest", "rest"]]),
];
/** the queue at film time T0+t (k = which members to show); the first one (old surgeon) checks his pocket watch */
const queue = (cx: Ctx, F: FX, t: number, from: number, show = [0, 1, 2, 3, 4], step = 0) => {
  const L = LX(cx); show.forEach((k) => { const [x, z] = Q[k], P = actAt(QA[k], t), c = cx.card(from + k); lit(c, "c");
    const xx = x + step * 0.35, ex = dEx(QI[k], "down");
    if (k === 0) { const wp = headW(c, QS[0], P).add(V(0, -0.55, 0)).addScaledVector(camRight(cx), 0.08); put(c, QS[0], P, xx, z, cx, 0, ex); const W = headW(c, QS[0], P).add(V(0, -0.58, 0)).addScaledVector(camRight(cx), 0.1).addScaledVector(cx.cam.position.clone().sub(V(xx, 1, z)).setY(0).normalize(), 0.12);
      void wp; L.watch.visible = true; L.watch.position.copy(W); L.watch.lookAt(cx.cam.position); reach(c, QS[0], P, 1, W, xx, z, cx, 0, ex); hold(F, 0, W, cx.cam, 0.7); }
    else put(c, QS[k], P, xx, z, cx, 0, ex); });
};
const S_A1: SceneDef = {
  from: T.a1, to: T.a2, ...WHITE, exposure: -0.02, bloom: 0.9, mk: lorong({ doors: () => [1, 1, 0, 0] }),
  keys: move(0, T.a2 - T.a1, [{ pos: [-2.75, 1.38, -6.1], look: [-1.75, 1.55, -1.8], fov: 60 }, { pos: [-2.6, 1.42, -5.65], look: [-1.75, 1.5, -1.8], fov: 58 }], (x) => x),
  focus: () => [-1.75, 1.4, -1.6],
  act: (cx) => { const { t } = cx, F = LX(cx).fx; fxBegin(F); queue(cx, F, t, 1, [2, 3, 4]); glints(F, [V(-2.6, 1.6, -6.35), V(-3.2, 1.1, -6.35), V(-0.12, 1.5, -4.0), V(-1.0, 0.94, -4.7)], t, 1, 0.14); fxEnd(F); },
};

// =============================== A2: THE CORRIDOR (the peek) ===============================
const NA = actor(320, [{ t: 0, mood: "neutral", look: [0.6, 0] }, { t: 1.25, mood: "suspicious", look: [-0.8, 0.05], turn: -0.5 }, { t: 2.2, mood: "smug", look: [-0.7, 0], turn: -0.3, arms: ["rest", "open"] }, { t: 3.0, mood: "neutral", look: [0.85, 0], turn: 0.3, arms: ["rest", "rest"] }, { t: 3.6, mood: "laugh", look: [0.85, 0], arms: ["clasp", "clasp"] }]);
const GR = actor(321, [{ t: 0, mood: "laugh", look: [0.2, 0], arms: ["open", "rest"] }]);
const S_A2_A: P3 = { pos: [-4.8, 1.58, 1.25], look: [-1.6, 1.28, -1.4], fov: 52 }, S_A2_B: P3 = { pos: [-3.6, 1.62, 1.35], look: [0.9, 1.32, -1.5], fov: 50 };
const S_A2: SceneDef = {
  from: T.a2, to: T.b1, ...CORRL, mk: lorong({ doors: (t) => [1, 1, 0.6 * at(t, 2.4, 3.0), 0.6 * at(t, 2.4, 3.0)] }),
  keys: [...hold1(0, 1.65, S_A2_A, [0.15, 0, 0]), ...move(1.65, 3.1, [{ ...S_A2_A, pos: [-4.65, 1.58, 1.25] }, S_A2_B]), ...hold1(3.1, T.b1 - T.a2, S_A2_B, [0.12, 0, -0.05])],
  focus: (t) => (t < 2.2 ? [-1.7, 1.4, -0.4] : [0.6, 1.4, -0.9]),
  act: (cx) => { const { t } = cx, F = LX(cx).fx; fxBegin(F); const tq = t + T.a2;
    queue(cx, F, tq, 1, [0, 1, 2, 3, 4], at(t, 3.4, 4.0) * 0);
    // the newcomer: walks in, stops at the white door, peeks, shakes his head, steps back into the queue's end
    const w1 = path(t, 0, 1.25, [-3.4, -0.7], [-1.75, -0.25]), w2 = path(t, 2.95, 3.6, [-1.75, -0.25], [-2.5, -0.85]); const w = t < 2.95 ? w1 : w2;
    let P = actAt(NA, t); P = shake(P, t, 1.5, 2.3, 0.2); const c = cx.card(10); lit(c, "c"); put(c, DOK5, goTo(P, w), w.x, w.z, cx, 0, kit1914(DOK5, "down"));
    // inside the green room: a surgeon waves the first one in when the door opens
    if (t > 2.4) stand(cx, 11, DOKTER[4], actAt(GR, t), DOOR_G + 0.2, -3.3, "g", dEx(4, "down"));
    fxEnd(F); },
};

// =============================== B: THE WHITE OPERATING ROOM, EARLY 1900s ===============================
const A_D0 = gest(210, [{ t: 0, mood: "neutral", look: [-0.1, 0.65] }], 0, 30, 2.5, [["rest", "rest"]]);
const S_B1: SceneDef = {
  from: T.b1, to: T.b2, ...WHITE, mk: ruang({ mode: "white" }),
  keys: [...move(0, 4.0, [{ pos: [1.0, 3.05, 1.25], look: [0.1, 1.0, -0.1], fov: 50 }, { pos: [1.2, 2.2, 2.6], look: [0.05, 1.25, -0.6], fov: 48 }, { pos: [1.0, 1.55, 3.3], look: [0.0, 1.45, -1.0], fov: 46 }]), ...hold1(4.0, T.b2 - T.b1, { pos: [1.0, 1.55, 3.3], look: [0.0, 1.45, -1.0], fov: 46 }, [-0.05, 0, -0.06])],
  focus: (t) => (t < 2 ? [0.1, 1.1, 0] : [0.1, 1.45, -0.7]),
  act: (cx) => { const { t } = cx, F = RX(cx).fx; fxBegin(F); operate(cx, F, 0, 0, DOKTER[0], actAt(A_D0, t), 0.32, -0.7, "w", dEx(0), t, 1); operate(cx, F, 1, 2, DOKTER[1], actAt(A_AS, t), -0.4, -0.72, "w", dEx(1), t, 3, 1, AS_FIELD, AS_LEAN);
    stand(cx, 2, PERAWAT[0], actAt(A_NU, t), NU[0], NU[1], "w", nEx(0)); stand(cx, 3, DOKTER[2], actAt(A_AN, t), AN[0], AN[1], "w", dEx(2)); fxEnd(F); },
};
// wall -> the nurse snapping a white sheet -> a surgeon fixing his white cap (one pan from a fixed spot)
const B2C = cut(13.67) - T.b2; // the cut to the surgeon on "baju"
const PIV: V3 = [0.4, 1.5, 3.3], NB: [number, number] = [2.35, 1.75], DB: [number, number] = [-0.75, 1.75];
const A_NB = actor(220, [{ t: 0, mood: "neutral", look: [0.2, 0.2], arms: ["open", "open"] }, { t: 1.05, mood: "laugh", look: [0.3, 0.1] }]);
const A_DB = actor(221, [{ t: 0, mood: "neutral", look: [0.5, 0], arms: ["rest", "rest"] }, { t: 2.05, mood: "smug", look: [0.4, -0.1], arms: ["fixhat", "rest"] }, { t: 3.0, mood: "laugh", look: [0.5, 0], arms: ["hip", "hip"] }]);
const S_B2: SceneDef = {
  cuts: [B2C], from: T.b2, to: T.b3, ...WHITE, mk: ruang({ mode: "white" }),
  keys: [...hold1(0, 0.7, { pos: PIV, look: [3.9, 1.75, 1.2], fov: 44 }, [0.04, 0, 0]), ...move(0.7, 1.15, [{ pos: [PIV[0] + 0.04, PIV[1], PIV[2]], look: [3.9, 1.75, 1.2], fov: 44 }, { pos: PIV, look: [NB[0], 1.3, NB[1]], fov: 44 }]),
    ...hold1(1.15, B2C, { pos: PIV, look: [NB[0], 1.3, NB[1]], fov: 44 }, [0.03, 0, 0]), ...move(B2C, T.b3 - T.b2, [{ pos: [0.45, 1.45, 0.45], look: [DB[0], 1.3, DB[1]], fov: 50 }, { pos: [0.35, 1.45, 0.6], look: [DB[0], 1.32, DB[1]], fov: 48 }], (x) => x)],
  act: (cx) => { const { t } = cx, F = RX(cx).fx; fxBegin(F); team1914(cx, F, t + 5, "w", 3, { as: false });
    // the nurse with the sheet: hands at its top corners, a snap at 1.05 s ripples down the cloth
    const c = cx.card(0); lit(c, "w"); const P = actAt(A_NB, t), r = camRight(cx), hy = 1.1 + 0.08 * Math.sin(Math.min(1, Math.max(0, (t - 0.95) / 0.3)) * Math.PI);
    const ctr = V(NB[0], hy, NB[1]).addScaledVector(cx.cam.position.clone().sub(V(NB[0], hy, NB[1])).setY(0).normalize(), 0.22), hl = ctr.clone().addScaledVector(r, -0.42), hr = ctr.clone().addScaledVector(r, 0.42);
    let Q = reach(c, PERAWAT[1], P, 0, hl, NB[0], NB[1], cx, 0, nEx(1)); Q = reach(c, PERAWAT[1], Q, 1, hr, NB[0], NB[1], cx, 0, nEx(1)); hold(F, 0, hl, cx.cam, 0.8); hold(F, 1, hr, cx.cam, 0.8);
    flap(F, ctr, cx, t, 0.95);
    stand(cx, 1, DOKTER[4], actAt(A_DB, t), DB[0], DB[1], "w", dEx(4, "down")); fxEnd(F); },
};
/** the sheet hanging from two hands at `top` (centre), facing the camera; snapped at t0: a wave runs down it */
const flap = (F: FX, top: THREE.Vector3, cx: Ctx, t: number, t0: number) => { const s = F.sheet; s.visible = true; s.position.copy(top); s.lookAt(cx.cam.position.x, top.y, cx.cam.position.z);
  const pos = s.geometry.attributes.position as THREE.BufferAttribute, u = t - t0; for (let i = 0; i < pos.count; i++) { const x = ((i % 17) / 16 - 0.5) * 1.0, y = -(Math.floor(i / 17) / 12) * 0.75, d = -y / 0.75;
    const wave = u > 0 ? 0.14 * Math.sin(10 * (u * 1.6 - d)) * Math.exp(-2.5 * u) * d * (u * 1.6 > d ? 1 : 0) : 0; pos.setXYZ(i, x * (1 - 0.06 * d), y + 0.04 * Math.sin(x * 4 + t) * d, wave + 0.03 * Math.sin(x * 3 + t * 1.3) * d); } pos.needsUpdate = true; s.geometry.computeVertexNormals(); };
// "Putih artinya bersih": a nurse wipes a tile, sparkles
const WIPE: V3 = [3.97, 1.45, 0.05];
const A_NW = actor(230, [{ t: 0, mood: "neutral", look: [0.7, -0.05] }, { t: 1.0, mood: "laugh", look: [0.6, -0.1] }]);
const S_B3: SceneDef = {
  from: T.b3, to: T.c1, ...WHITE, exposure: 0.04, mk: ruang({ mode: "white" }),
  keys: move(0, T.c1 - T.b3, [{ pos: [2.2, 1.5, 1.8], look: [3.75, 1.42, -0.15], fov: 46 }, { pos: [2.45, 1.5, 1.5], look: [3.78, 1.43, -0.12], fov: 44 }], (x) => x),
  focus: () => [3.9, 1.45, 0.05],
  act: (cx) => { const { t } = cx, F = RX(cx).fx; fxBegin(F); const c = cx.card(0); lit(c, "w"); const P = actAt(A_NW, t), w = Math.min(1, t / 0.3) * (1 - at(t, 1.9, 2.3));
    const hp = V(WIPE[0] - 0.05, WIPE[1] + 0.07 * Math.sin(t * 9), WIPE[2] + 0.1 * Math.cos(t * 9)); reach(c, PERAWAT[0], P, 1, hp, 3.5, -0.32, cx, 0, nEx(0), w);
    if (w > 0.5) { hold(F, 0, hp, cx.cam, 0.8); F.rag.visible = true; F.rag.position.copy(hp).add(V(0.02, 0, 0)); F.rag.rotation.set(0, Math.PI / 2, 0.3 * Math.sin(t * 9)); }
    glints(F, [V(3.95, 1.52, -0.12), V(3.95, 1.3, 0.2), V(3.95, 1.62, 0.18), V(3.95, 1.36, -0.08)], t, at(t, 0.5, 0.8), 0.2, 2.2); fxEnd(F); },
};

// =============================== C: DR. HARRY SHERMAN ===============================
const A_SH1 = actor(240, [{ t: 0, mood: "neutral", look: [0.05, 0.65], arms: ["rest", "rest"] }, { t: 1.7, mood: "neutral", look: [0.1, 0.1] }, { t: 2.4, mood: "worried", look: [0.2, 0.0], arms: ["shrug", "shrug"] }, { t: 3.0, mood: "worried", look: [0.1, 0.05], arms: ["rest", "rest"] }]);
const S_C1: SceneDef = {
  from: T.c1, to: T.c2, ...WHITE, mk: ruang({ mode: "white" }),
  keys: move(0, T.c2 - T.c1, [{ pos: [-0.35, 1.12, 1.65], look: [0.22, 1.5, -0.7], fov: 42 }, { pos: [-0.2, 1.18, 1.2], look: [0.23, 1.5, -0.7], fov: 40 }]),
  focus: () => [SH[0], 1.6, SH[1]],
  act: (cx) => { const { t } = cx, F = RX(cx).fx; roll(cx, 0.09); fxBegin(F); const P = actAt(A_SH1, t), w = 1 - at(t, 1.6, 2.1);
    if (w > 0.01) operate(cx, F, 0, 0, SHERMAN, P, SH[0], SH[1], "w", shEx("down"), t, 7, w); else stand(cx, 0, SHERMAN, P, SH[0], SH[1], "w", shEx("down"));
    team1914(cx, F, t, "w"); fxEnd(F); },
};
// staring at the wound -> glare off the white room -> tired eyes
const C2_GL = (t: number) => at(t, 2.0, 3.4) * (1 - 0.35 * at(t, 4.4, 5.6));
const A_SH2 = actor(241, [{ t: 0, mood: "neutral", look: [0.02, 0.75] }, { t: 1.84, mood: "suspicious", look: [-0.2, -0.55], turn: -0.15 }, { t: 2.6, mood: "nervous", look: [0.3, -0.6], turn: 0.2 }, { t: 3.5, mood: "worried", look: [-0.3, -0.4] }, { t: 4.1, mood: "worried", look: [0.0, 0.2], sweat: true }]);
const C2_A: P3 = { pos: [0.3, 1.36, 0.78], look: [0.24, 1.38, -0.7], fov: 36 }, C2_B: P3 = { pos: [-0.2, 0.95, 2.1], look: [0.25, 1.95, -1.0], fov: 52 }, C2_C: P3 = { pos: [-0.12, 1.55, 0.55], look: [0.24, 1.62, -0.7], fov: 28 };
const S_C2: SceneDef = {
  from: T.c2, to: T.c3, ...WHITE, mk: ruang({ mode: "white", glare: C2_GL }),
  keys: [...hold1(0, 1.7, C2_A, [0, 0.01, -0.06]), ...move(1.7, 3.9, [{ ...C2_A, pos: [0.3, 1.37, 0.72] }, C2_B]), ...move(3.9, 5.2, [C2_B, C2_C]), ...hold1(5.2, T.c3 - T.c2, C2_C, [0.02, 0, -0.04])],
  focus: () => [SH[0], 1.6, SH[1]],
  act: (cx) => { const { t } = cx, F = RX(cx).fx; fxBegin(F); const tired = at(t, 4.0, 4.6), P = actAt(A_SH2, t), red = t < 1.9;
    const ex = shEx("down", both(tiredEx(SHERMAN, tired), undefined));
    if (t < 1.9) operate(cx, F, 0, 0, SHERMAN, P, SH[0], SH[1], red ? "red" : "w", ex, t, 7);
    else { const c = cx.card(0); lit(c, "w"); const rub = at(t, 4.4, 4.8) * (1 - at(t, 5.6, 5.8)); if (rub > 0.01) { put(c, SHERMAN, P, SH[0], SH[1], cx, 0, ex); const h = headW(c, SHERMAN, P), e = h.clone().add(V(0, -0.02, 0)).addScaledVector(camRight(cx), -0.1 + 0.03 * Math.sin(t * 14)).addScaledVector(cx.cam.position.clone().sub(h).normalize(), 0.12);
        reach(c, SHERMAN, P, 0, e, SH[0], SH[1], cx, 0, ex, rub); if (rub > 0.5) hold(F, 0, e, cx.cam, 0.8); } else put(c, SHERMAN, P, SH[0], SH[1], cx, 0, ex); }
    team1914(cx, F, t + 3, "w");
    const gl = C2_GL(t); glints(F, [V(-1.0, 1.6, -3.95), V(0.8, 1.2, -3.95), V(-3.95, 1.5, -0.5), V(-3.95, 1.0, 1.2), V(2.4, 1.7, -3.95), V(0.1, 2.45, 0.2)], t, gl, 0.3, 2.6); fxEnd(F); },
};
// the black cloths (top-down, a slow spin)
const S_C3: SceneDef = {
  from: T.c3, to: T.c4, ...WHITE, exposure: -0.02, bloom: 0.6, mk: ruang({ mode: "white", black: (t) => (t - 0.3) / 0.42 }),
  keys: [{ t: 0, pos: [FIELD[0], FIELD[1] + 1, FIELD[2] + 0.01], look: FIELD, fov: 46 }], focus: () => FIELD,
  act: (cx) => { const { t } = cx, F = RX(cx).fx; topDown(cx, V(...FIELD), 0.7 - 0.08 * sm(t / 2.97), -0.35 + 0.5 * (t / 2.97), 50); fxBegin(F); fxEnd(F); },
};
// spinach against the tiles: "!"
const SP_AT: [number, number] = [3.0, 0.55];
const A_SH4 = actor(242, [{ t: 0, mood: "suspicious", look: [0.5, -0.25], turn: 0.2 }, { t: 0.9, mood: "suspicious", look: [0.8, -0.1], turn: 0.35 }, { t: 1.45, mood: "surprised", look: [0.1, 0], event: "shockSmall" }, { t: 1.75, mood: "excited", look: [0.05, 0], arms: ["rest", "up"] }]);
const S_C4: SceneDef = {
  from: T.c4, to: T.d1, ...WHITE, mk: ruang({ mode: "white" }),
  keys: move(0, T.d1 - T.c4, [{ pos: [0.75, 1.5, 1.3], look: [3.3, 1.5, 0.35], fov: 48 }, { pos: [1.0, 1.52, 1.05], look: [3.3, 1.52, 0.4], fov: 46 }]),
  focus: () => [SP_AT[0], 1.6, SP_AT[1]],
  act: (cx) => { const { t } = cx, F = RX(cx).fx, R = RX(cx); fxBegin(F); const c = cx.card(0); lit(c, "w"); const P = actAt(A_SH4, t); put(c, SHERMAN, P, SP_AT[0], SP_AT[1], cx, 0, shEx("down")); const h = headW(c, SHERMAN, P);
    const lift = at(t, 0.2, 0.9), bp = h.clone().add(V(0, -0.35 + 0.37 * lift + 0.02 * Math.sin(t * 2), 0)).addScaledVector(camRight(cx), 0.3).addScaledVector(cx.cam.position.clone().sub(h).setY(0).normalize(), 0.25); R.bayam.visible = true; R.bayam.scale.setScalar(1.3); R.bayam.position.copy(bp).add(V(0, -0.08, 0)); R.bayam.lookAt(cx.cam.position.x, bp.y, cx.cam.position.z); R.bayam.rotateZ(-0.25);
    reach(c, SHERMAN, P, 1, bp.clone().add(V(0, -0.05, 0)), SP_AT[0], SP_AT[1], cx, 0, shEx("down")); hold(F, 0, bp.clone().add(V(0, -0.05, 0)), cx.cam, 0.8);
    marks(F, cx, headW(c, SHERMAN, P), at(t, 1.45, 1.75), t, ["ex"], 0.34); fxEnd(F); },
};

// =============================== D: PAINTING THE ROOM SPINACH GREEN ===============================
/** wall strokes done (film time): 14 strokes before the roller shot, one every 0.5 s while we watch */
const WALL_N = (tf: number) => { const s = Math.max(0, (tf - 34.3) / 0.5); const i = Math.floor(s), f = s - i; return Math.min(20, 14 + i + Math.min(1, f / 0.7)); };
const FLOOR_P = (tf: number) => 0.06 + 0.22 * at(tf, 33.0, 37.0);
const paintOpts = (from: number): RuangOpts => ({ mode: "paint", patient: false, paint: (t) => ({ wall: WALL_N(from + t) / STROKES.length, floor: FLOOR_P(from + t) }) });
const CAN: V3 = [0.9, 0, -3.15];
const A_T0 = gest(250, [{ t: 0, mood: "story", look: [-0.6, -0.2] }, { t: 2, mood: "laugh", look: [-0.5, -0.3] }], 0, 0), A_T1 = gest(251, [{ t: 0, mood: "neutral", look: [0.2, 0.6] }, { t: 1.5, mood: "laugh", look: [0.3, 0.5] }], 0, 0);
const D1B = 46 / 30, D1C = cut(35.6) - T.d1; // roller close-up from D1B, the wide room from D1C
const S_D1: SceneDef = {
  cuts: [D1B, D1C], from: T.d1, to: T.d2, ...GREEN, mk: ruang(paintOpts(T.d1)),
  keys: [...hold1(0, D1B, { pos: [CAN[0] + 0.42, 0.68, CAN[2] + 0.52], look: [CAN[0], 0.13, CAN[2]], fov: 40 }, [-0.03, -0.04, -0.03]),
    ...move(D1B, D1C, [{ pos: [-0.55, 1.2, -0.75], look: [0.0, 0.9, -4.0], fov: 52 }, { pos: [-0.05, 1.2, -0.75], look: [0.5, 0.9, -4.0], fov: 52 }], (x) => x),
    ...move(D1C, T.d2 - T.d1, [{ pos: [-2.2, 2.4, 3.1], look: [0.6, 0.5, -2.4], fov: 60 }, { pos: [-1.95, 2.3, 2.7], look: [0.6, 0.5, -2.4], fov: 60 }], (x) => x)],
  focus: (t) => (t < D1B ? [CAN[0], 0.15, CAN[2]] : t < D1C ? [0.3, 0.8, -3.6] : [-0.6, 0.8, -1.4]),
  act: (cx) => { const { t } = cx, F = RX(cx).fx, R = RX(cx), tf = T.d1 + t; fxBegin(F);
    R.can.visible = true; R.can.position.set(...CAN); const dx = cx.cam.position.x - CAN[0], dz = cx.cam.position.z - CAN[2]; R.can.rotation.y = Math.atan2(-dz, dx);
    if (t < D1B) { // the lid comes off, then the stick stirs (the swirl turns)
      const lu = at(t, 0.05, 0.45); R.canLid.visible = true; R.canLid.position.set(CAN[0] - 0.12 * lu, 0.245 + 0.16 * Math.sin(Math.PI * lu) - 0.235 * sm(Math.max(0, (lu - 0.6) / 0.4)), CAN[2] - 0.3 * lu); R.canLid.rotation.x = -0.6 * Math.sin(Math.PI * lu);
      if (lu < 0.98) arm3d(F, 0, R.canLid.position.clone().add(V(-0.25, 0.4, -0.55)), R.canLid.position.clone().add(V(0.0, 0.03, -0.06)), cx.cam, 0.04);
      const sk = at(t, 0.55, 0.75); if (sk > 0.01) { const a = t * 6, sp = V(CAN[0] + 0.045 * Math.cos(a), 0.06, CAN[2] + 0.045 * Math.sin(a)); R.stick.visible = true; R.stick.position.copy(sp); R.stick.rotation.set(0.25 * Math.sin(a), 0, 0.25 * Math.cos(a));
        const top = sp.clone().add(V(0.12 * Math.cos(a), 0.46, 0.12 * Math.sin(a))); arm3d(F, 1, top.clone().add(V(-0.2, 0.35, -0.5)), top, cx.cam, 0.04); R.swirl.draw("s" + Math.round(a * 10), (c, w) => R.drawSwirl(c, w, a)); }
      fxEnd(F); return; }
    R.canLid.visible = true; R.canLid.position.set(CAN[0] - 0.12, 0.008, CAN[2] - 0.3); R.canLid.rotation.set(0, 0, 0);
    // the wall roller: up (painting) 70 % of each 0.5 s, then down to the next stroke
    const s = Math.max(0, (tf - 34.3) / 0.5), i = Math.min(19, 14 + Math.floor(s)), f = s - Math.floor(s), x0 = STROKES[i], x1 = STROKES[Math.min(29, i + 1)];
    const head = f < 0.7 ? V(x0, 0.14 + 1.28 * (f / 0.7), OR.z0 + 0.07) : V(lerp(x0, x1, (f - 0.7) / 0.3), 1.42 - 1.28 * sm((f - 0.7) / 0.3), OR.z0 + 0.07);
    const px = x0 + 0.52, pz = OR.z0 + 0.55, base = V(px - 0.24, 0.95, pz + 0.36), d = base.clone().sub(head).normalize(), Lb = base.distanceTo(head);
    R.roller.visible = true; R.roller.position.copy(head); R.roller.quaternion.setFromUnitVectors(V(0, -1, 0), d); const h1 = head.clone().addScaledVector(d, Lb * 0.7), h2 = base.clone();
    const c = cx.card(0); lit(c, "g"); let P = actAt(A_T0, t); P = { ...P, body: { ...P.body, lean: P.body.lean - 0.06 } }; let Q = reach(c, TUKANG[0], P, 0, h1, px, pz, cx, 0, tEx(0)); Q = reach(c, TUKANG[0], Q, 1, h2, px, pz, cx, 0, tEx(0)); hold(F, 0, h1, cx.cam, 0.8); hold(F, 1, h2, cx.cam, 0.8);
    // the floor painter walks backwards, rolling the green towards the door
    if (t >= D1C) { const fz = OR.z0 + 8 * FLOOR_P(tf), fx = -0.9 + 0.12 * Math.sin(tf * 5), fh = V(fx, 0.045, fz + 0.03), fb = V(fx + 0.22, 0.95, fz + 0.7), fd = fb.clone().sub(fh).normalize(), Lf = fb.distanceTo(fh);
      R.floorRoller.visible = true; R.floorRoller.position.copy(fh); R.floorRoller.quaternion.setFromUnitVectors(V(0, -1, 0), fd); const g1 = fh.clone().addScaledVector(fd, Lf * 0.7), g2 = fb.clone();
      const c2 = cx.card(1); lit(c2, "g"); let Q2 = reach(c2, TUKANG[1], actAt(A_T1, t), 0, g1, fx + 0.55, fz + 0.5, cx, 0, tEx(1)); Q2 = reach(c2, TUKANG[1], Q2, 1, g2, fx + 0.55, fz + 0.5, cx, 0, tEx(1)); hold(F, 2, g1, cx.cam, 0.8); hold(F, 3, g2, cx.cam, 0.8); }
    fxEnd(F); },
};
// "Bagian atasnya tetap terang": from the green wainscot up to the bright cream wall and the window
const A_T0b = actor(252, [{ t: 0, mood: "laugh", look: [0.6, -0.4], arms: ["hip", "chin"] }, { t: 1.0, mood: "smug", look: [0.5, -0.6], arms: ["hip", "hip"] }]);
const S_D2: SceneDef = {
  from: T.d2, to: T.d3, ...GREEN, mk: ruang({ mode: "green" }),
  keys: move(0, T.d3 - T.d2, [{ pos: [0.75, 0.62, -1.15], look: [-0.1, 0.72, -4.0], fov: 52 }, { pos: [0.7, 1.15, -1.05], look: [-0.15, 1.9, -4.0], fov: 52 }, { pos: [0.65, 1.6, -0.95], look: [-0.25, 3.1, -4.0], fov: 54 }]),
  act: (cx) => { const { t } = cx, F = RX(cx).fx; fxBegin(F); stand(cx, 0, TUKANG[0], actAt(A_T0b, t), -0.95, -2.75, "g", both(tEx(0), reliefEx(TUKANG[0], 1))); fxEnd(F); },
};

// =============================== D3 + E: THE OTHER ROOM STAYS WHITE; THE RESULT ===============================
const S_D3: SceneDef = {
  from: T.d3, to: T.e1, ...CORRL, bloom: 0.8, exposure: -0.12, mk: lorong({ doors: () => [1, 1, 0, 0] }),
  keys: move(0, T.e1 - T.d3, [{ pos: [-0.35, 1.55, 1.35], look: [-1.7, 1.38, -1.8], fov: 50 }, { pos: [-1.45, 1.5, 0.1], look: [-1.75, 1.4, -3.0], fov: 52 }, { pos: [-1.75, 1.46, -1.35], look: [-1.95, 1.35, -5.6], fov: 54 }, { pos: [-1.8, 1.45, -2.55], look: [-2.05, 1.3, -6.4], fov: 56 }], (x) => sm(x * 0.92 + 0.04)),
  focus: (t) => (t < 1.2 ? [-1.7, 1.4, -1.8] : [-2.0, 1.3, -4.7]),
  act: (cx) => { const { t } = cx, F = LX(cx).fx; fxBegin(F); queue(cx, F, t + 20, 1, [0, 1]); glints(F, [V(-2.6, 1.6, -6.35), V(-3.4, 1.0, -6.35), V(-1.0, 0.95, -4.7), V(-0.12, 1.4, -3.4)], t, 1, 0.16); fxEnd(F); },
};
const A_SH5 = actor(260, [{ t: 0, mood: "neutral", look: [0.05, 0.6] }, { t: 0.7, mood: "laugh", look: [0.15, 0.1] }, { t: 1.2, mood: "smug", look: [0.2, 0.05] }]);
const S_E1: SceneDef = {
  from: T.e1, to: T.e2, ...GREEN, mk: ruang({ mode: "green" }),
  keys: move(0, T.e2 - T.e1, [{ pos: [0.95, 1.15, 2.0], look: [0.2, 1.55, -0.7], fov: 44 }, { pos: [0.65, 1.22, 1.45], look: [0.22, 1.58, -0.7], fov: 42 }], (x) => x),
  focus: () => [SH[0], 1.6, SH[1]],
  act: (cx) => { const { t } = cx, F = RX(cx).fx; roll(cx, -0.06); fxBegin(F); let P = actAt(A_SH5, t); P = nod(P, t, 0.95, 2, 12);
    operate(cx, F, 0, 0, SHERMAN, P, SH[0], SH[1], "g", shEx("down", reliefEx(SHERMAN, at(t, 0.6, 1.0))), t, 7, 1 - at(t, 0.5, 0.9)); team1914(cx, F, t, "g"); fxEnd(F); },
};
// the schedule board: one more tally for room 2, then a glide left past the green door to the empty white door
const TALLY = (tf: number) => 17 + at(tf, 44.0, 44.75);
const A_D3 = actor(270, [{ t: 0, mood: "story", look: [0.6, -0.2], arms: ["rest", "rest"] }, { t: 1.45, mood: "laugh", look: [-0.7, 0] }, { t: 2.3, mood: "smug", look: [-0.8, 0] }]);
const E2_A: P3 = { pos: [BOARD_X - 0.2, 1.5, 1.15], look: [BOARD_X + 0.2, 1.48, -1.8], fov: 50 }, E2_B: P3 = { pos: [-0.75, 1.5, 1.1], look: [DOOR_W + 0.3, 1.3, -1.8], fov: 48 }, E2C = cut(46.55) - T.e2; // the cut to the white door on "milih ruang putih"
const S_E2: SceneDef = {
  cuts: [E2C], from: T.e2, to: T.f1, ...CORRL, mk: lorong({ doors: () => [0, 0, 0, 0], tally: (t) => TALLY(T.e2 + t) }),
  keys: [...hold1(0, 1.7, E2_A, [0.04, 0, -0.05]), ...move(1.7, E2C, [{ ...E2_A, pos: [BOARD_X - 0.16, 1.5, 1.1] }, { pos: [2.7, 1.55, 1.3], look: [1.0, 1.35, -1.4], fov: 52 }]),
    ...move(E2C, T.f1 - T.e2, [E2_B, { pos: [-0.95, 1.48, 0.7], look: [DOOR_W + 0.3, 1.3, -1.8], fov: 46 }], (x) => x)],
  focus: (t) => (t < 1.9 ? [BOARD_X, 1.5, -1.6] : t < E2C ? [1.4, 1.4, -1.2] : [DOOR_W, 1.3, -1.8]),
  act: (cx) => { const { t } = cx, F = LX(cx).fx, L = LX(cx), tf = T.e2 + t; fxBegin(F); queue(cx, F, tf, 1, [0, 1, 2]);
    const c = cx.card(8); lit(c, "c"); const P = actAt(A_D3, t), x = BOARD_X + 0.55, z = -1.15; const n = TALLY(tf), u = n - 17;
    const pt = V(BOARD_X - 0.68 + 1.36 * (622 / 1024), 1.55 + 0.48 - 0.96 * ((420 + 90 * u) / 768), CORR.z0 + 0.07); const w = at(t, 0.25, 0.6) * (1 - at(t, 1.5, 1.9));
    const Q = reach(c, DOKTER[3], P, 0, pt, x, z, cx, 0, dEx(3, "down"), w); void Q; if (w > 0.5) { hold(F, 0, pt, cx.cam, 0.8); L.chalk.visible = true; L.chalk.position.copy(pt).add(V(0, 0, 0.02)); }
    fxEnd(F); },
};

// =============================== F: WHY GREEN? ===============================
const A_SH6 = actor(280, [{ t: 0, mood: "suspicious", look: [0, 0], arms: ["shrug", "shrug"], event: "shockSmall" }, { t: 0.5, mood: "worried", look: [0.1, -0.1] }]);
const S_F1: SceneDef = {
  from: T.f1, to: T.f2, ...GREEN, mk: ruang({ mode: "green" }),
  keys: move(0, T.f2 - T.f1, [{ pos: [0.6, 1.45, 2.4], look: [0.25, 1.55, -0.7], fov: 44 }, { pos: [0.4, 1.55, 1.35], look: [0.25, 1.6, -0.7], fov: 40 }]),
  focus: () => [SH[0], 1.6, SH[1]],
  act: (cx) => { const { t } = cx, F = RX(cx).fx; fxBegin(F); const c = stand(cx, 0, SHERMAN, actAt(A_SH6, t), SH[0], SH[1], "g", shEx("down")); team1914(cx, F, t, "g");
    marks(F, cx, headW(c, SHERMAN, actAt(A_SH6, t)), at(t, 0.0, 0.5), t, ["q1", "q2", "q3"], 0.3); fxEnd(F); },
};
const A_SH7 = actor(281, [{ t: 0, mood: "neutral", look: [0.02, 0.75] }, { t: 2.0, mood: "suspicious", look: [0.02, 0.78] }]);
const S_F2: SceneDef = {
  from: T.f2, to: T.f3, ...WHITE, exposure: 0.0, mk: ruang({ mode: "white" }),
  keys: move(0, T.f3 - T.f2, [{ pos: [0.32, 1.34, 0.9], look: [0.24, 1.42, -0.7], fov: 38 }, { pos: [0.3, 1.4, 0.55], look: [0.24, 1.5, -0.7], fov: 34 }], (x) => x),
  focus: () => [SH[0], 1.6, SH[1]],
  act: (cx) => { const { t } = cx, F = RX(cx).fx; fxBegin(F); operate(cx, F, 0, 0, SHERMAN, actAt(A_SH7, t), SH[0], SH[1], "red", shEx("down"), t, 7); team1914(cx, F, t, "w", 1, { nu: false, an: false }); fxEnd(F); },
};
/** POV: Sherman's eyes look down at the field, then up at the wall in front (+z); `wallY` where the eyes land */
const POV0: V3 = [0.25, 1.6, -0.62];
const povKeys = (len: number, wallY: number): SceneDef["keys"] => [...hold1(0, 0.45, { pos: POV0, look: FIELD, fov: 46 }, [0, -0.005, 0.01]), ...move(0.45, 1.15, [{ pos: POV0, look: FIELD, fov: 46 }, { pos: POV0, look: [1.9, wallY, 4.0], fov: 46 }]),
  ...hold1(1.15, Math.min(4.3, len), { pos: POV0, look: [1.9, wallY, 4.0], fov: 46 }, [0, 0, 0.02]),
  ...(len > 4.4 ? move(4.3, len, [{ pos: POV0, look: [1.9, wallY, 4.0], fov: 46 }, { pos: POV0, look: [0.9, wallY + 0.05, 4.0], fov: 46 }, { pos: POV0, look: [-1.4, wallY, 4.0], fov: 46 }], (x) => x) : [])];
const S_F3: SceneDef = {
  from: T.f3, to: T.g1, ...WHITE, exposure: 0.14, mk: ruang({ mode: "white", glare: (t) => 0.35 * at(t, 0.8, 1.4) }),
  keys: povKeys(T.g1 - T.f3, 1.8), focus: (t) => (t < 0.8 ? FIELD : [1.0, 1.5, 4.0]),
  act: (cx) => { const { t } = cx, F = RX(cx).fx; fxBegin(F); team1914(cx, F, t, "w", 1, { as: false }); fxEnd(F); },
};
const A_SH8 = actor(282, [{ t: 0, mood: "nervous", look: [0.2, -0.6] }, { t: 1.3, mood: "worried", look: [-0.3, -0.5] }, { t: 2.35, mood: "worried", look: [0, 0.2], sweat: true }]);
const S_G1: SceneDef = {
  from: T.g1, to: T.g2, ...WHITE, mk: ruang({ mode: "white", glare: (t) => 0.25 + 0.75 * at(t, 0.1, 1.2) }),
  keys: move(0, T.g2 - T.g1, [{ pos: [0.55, 1.0, 1.75], look: [0.2, 1.75, -0.8], fov: 46 }, { pos: [0.45, 1.08, 1.3], look: [0.22, 1.72, -0.75], fov: 44 }], (x) => x),
  focus: () => [SH[0], 1.6, SH[1]],
  act: (cx) => { const { t } = cx, F = RX(cx).fx; roll(cx, -0.1); fxBegin(F); const c = cx.card(0); lit(c, "w"); const P = actAt(A_SH8, t), ex = shEx("down", tiredEx(SHERMAN, at(t, 2.3, 2.7)));
    const rub = at(t, 2.6, 2.9) * (1 - at(t, 3.55, 3.8)); if (rub > 0.01) { put(c, SHERMAN, P, SH[0], SH[1], cx, 0, ex); const h = headW(c, SHERMAN, P), e = h.clone().add(V(0, -0.02, 0)).addScaledVector(camRight(cx), 0.1 + 0.03 * Math.sin(t * 14)).addScaledVector(cx.cam.position.clone().sub(h).normalize(), 0.12); reach(c, SHERMAN, P, 1, e, SH[0], SH[1], cx, 0, ex, rub); if (rub > 0.5) hold(F, 0, e, cx.cam, 0.8); }
    else put(c, SHERMAN, P, SH[0], SH[1], cx, 0, ex); team1914(cx, F, t + 2, "w");
    glints(F, [V(-1.0, 1.6, -3.95), V(0.8, 1.2, -3.95), V(-3.95, 1.5, -0.5), V(2.4, 1.7, -3.95), V(0.1, 2.45, 0.2), V(-1.7, 1.0, -3.95)], t, at(t, 0.3, 1.0), 0.34, 2.8); fxEnd(F); },
};
const G2B = cut(66.33) - T.g2;
const A_SH9 = actor(283, [{ t: 0, mood: "neutral", look: [0.1, 0.1] }, { t: 0.4, mood: "laugh", look: [0.15, 0.05] }, { t: 1.1, mood: "smug", look: [0.2, 0] }]);
const S_G2: SceneDef = {
  cuts: [G2B], from: T.g2, to: T.h1, ...GREEN, mk: ruang({ mode: "green", glare: () => 0 }),
  keys: [...povKeys(G2B, 1.0), ...move(G2B, T.h1 - T.g2, [{ pos: [0.65, 1.38, 1.95], look: [0.25, 1.55, -0.7], fov: 44 }, { pos: [0.55, 1.42, 1.55], look: [0.25, 1.58, -0.7], fov: 42 }], (x) => x)],
  focus: (t) => (t < G2B ? (t < 0.8 ? FIELD : [1.0, 1.0, 4.0]) : [SH[0], 1.6, SH[1]]),
  act: (cx) => { const { t } = cx, F = RX(cx).fx; fxBegin(F); if (t >= G2B) { const u = t - G2B; stand(cx, 0, SHERMAN, actAt(A_SH9, u), SH[0], SH[1], "g", shEx("down", reliefEx(SHERMAN, at(u, 0.3, 0.8)))); team1914(cx, F, t, "g"); } else team1914(cx, F, t, "g", 1, { as: false }); fxEnd(F); },
};
// "Coba sendiri": the red screen is drawn by Final.tsx; after it a plain white tile wall
const S_H1: SceneDef = {
  from: T.h1, to: T.i1, ...WHITE, exposure: 0.32, bloom: 0.5, mk: ruang({ mode: "white" }),
  keys: hold1(0, T.i1 - T.h1, { pos: [2.0, 1.5, 2.35], look: [2.0, 1.5, 4.0], fov: 34 }, [0, 0, 0.04]), focus: () => [2.0, 1.5, 4.0],
  act: (cx) => { const F = RX(cx).fx; fxBegin(F); fxEnd(F); },
};

// =============================== I: TODAY ===============================
const TP: [number, number][] = [[0.3, -0.62], [-0.45, -0.64], [-1.38, 0.28], [1.6, 0.42]];
const TA = [gest(400, [{ t: 0, mood: "neutral", look: [0, 0.65] }], 0, 0), gest(401, [{ t: 0, mood: "neutral", look: [0.15, 0.6] }], 0, 0),
  gest(402, [{ t: 0, mood: "neutral", look: [0.6, 0.3] }, { t: 3, mood: "neutral", look: [-0.5, -0.2] }], 0, 30, 2.4, [["clasp", "clasp"], ["rest", "rest"]]), gest(403, [{ t: 0, mood: "neutral", look: [-0.5, 0.4] }], 0, 30, 1.8, ARMS.calm)];
const MFIELD: V3 = [0.18, M_TOP + 0.215, 0];
const teamNow = (cx: Ctx, F: FX, t: number, mood?: "laugh") => { TP.forEach(([x, z], i) => { const P0 = actAt(TA[i], t), P = mood ? { ...actAt(gest(410 + i, [{ t: 0, mood, look: [0, 0.3] }], 0, 0), t), arms: P0.arms } : P0;
  if (i < 2) operate(cx, F, i, i * 2, TIM[i], P, x, z, "m", mEx(i), t, i * 3, 1, MFIELD); else if (i === 3) nurseTool(cx, F, i, TIM[i], P, x, z, "m", mEx(i)); else stand(cx, i, TIM[i], P, x, z, "m", mEx(i)); }); };
const S_I1: SceneDef = {
  from: T.i1, to: T.i2, ...MODL, mk: modern(),
  keys: [...move(0, 1.6, [{ pos: [2.9, 2.55, 3.0], look: [0.1, 1.0, 0], fov: 50 }, { pos: [2.6, 2.1, 2.6], look: [0.0, 1.1, -0.1], fov: 50 }]), ...move(1.6, 4.3, [{ pos: [2.6, 2.1, 2.6], look: [0.0, 1.1, -0.1], fov: 50 }, { pos: [2.6, 1.55, 1.3], look: [-2.2, 1.35, 0.2], fov: 50 }]),
    ...hold1(4.3, 4.4, { pos: [2.6, 1.55, 1.3], look: [-2.2, 1.35, 0.2], fov: 50 }, [0, 0, 0]), ...move(4.4, 6.6, [{ pos: [2.6, 1.55, 1.3], look: [-2.2, 1.35, 0.2], fov: 50 }, { pos: [2.4, 2.4, 2.4], look: [-0.6, 0.6, -3.4], fov: 56 }]), ...hold1(6.6, T.i2 - T.i1, { pos: [2.4, 2.4, 2.4], look: [-0.6, 0.6, -3.4], fov: 56 }, [-0.08, 0, -0.06])],
  act: (cx) => { const { t } = cx, F = MX(cx).fx; fxBegin(F); teamNow(cx, F, t); fxEnd(F); },
};
const S_I2: SceneDef = {
  from: T.i2, to: T.i3, ...MODL, mk: modern(),
  keys: move(0, T.i3 - T.i2, [{ pos: [1.45, 1.75, 2.1], look: [0.0, 1.2, -0.4], fov: 46 }, { pos: [0.3, 1.8, 2.45], look: [0.0, 1.22, -0.4], fov: 46 }, { pos: [-0.4, 1.75, 2.3], look: [0.0, 1.2, -0.4], fov: 46 }]),
  focus: () => [0, 1.4, -0.5],
  act: (cx) => { const { t } = cx, F = MX(cx).fx; fxBegin(F); teamNow(cx, F, t + 8); fxEnd(F); },
};
const S_I3: SceneDef = {
  from: T.i3, to: T.i4, ...MODL, exposure: 0.08, bloom: 1.1, sat: 0.02, cInf: 5, grade: [[0.5, 0.48, 0.5], [0.66, 0.6, 0.52], 0.3] as G3, mk: modern(),
  keys: move(0, T.i4 - T.i3, [{ pos: [0.9, 1.55, 1.9], look: [-0.1, 1.4, -0.6], fov: 46 }, { pos: [0.75, 1.56, 1.6], look: [-0.1, 1.42, -0.6], fov: 44 }], (x) => x),
  focus: () => [2.0, 1.6, 0.7],
  act: (cx) => { const { t } = cx, F = MX(cx).fx; fxBegin(F); teamNow(cx, F, t + 12, "laugh"); fxEnd(F); },
};
const A_TI4 = actor(420, [{ t: 0, mood: "neutral", look: [0.02, 0.7] }, { t: 1.3, mood: "suspicious", look: [0.0, 0.72] }, { t: 1.9, mood: "neutral", look: [0.05, 0.1] }]);
const S_I4: SceneDef = {
  from: T.i4, to: T.end, ...MODL, cInf: 3.5, mk: modern(),
  keys: move(0, T.end - T.i4, [{ pos: [0.34, 1.6, 0.3], look: [0.3, 1.66, -0.62], fov: 28 }, { pos: [0.33, 1.63, 0.05], look: [0.3, 1.68, -0.62], fov: 24 }], (x) => x),
  focus: () => [0.3, 1.7, -0.62],
  act: (cx) => { const { t } = cx, F = MX(cx).fx; fxBegin(F); const c = cx.card(0); lit(c, "m"); const P = actAt(A_TI4, t); put(c, TIM[0], P, TP[0][0], TP[0][1], cx, 0, mEx(0));
    { const h0 = headW(c, TIM[0], P), dist = 2.0 - 0.4 * sm(Math.min(1, t / (T.end - T.i4))), cm = cx.cam; cm.position.set(h0.x + 0.03, h0.y + 0.04, h0.z + dist); cm.up.set(0, 1, 0); cm.lookAt(h0.x, h0.y + 0.03, h0.z); cm.fov = 26; cm.updateProjectionMatrix(); cm.updateMatrixWorld(); }
    operate(cx, F, 0, 0, TIM[0], P, TP[0][0], TP[0][1], "m", mEx(0), t, 0, 1, MFIELD);
    const h = headW(c, TIM[0], P), k = at(t, 1.35, 1.6) * (1 - at(t, 2.2, 2.6)); if (k > 0.01) F.stars.add(h.clone().add(V(0.05, 0.0, 0.0)).addScaledVector(camRight(cx), 0.09).addScaledVector(cx.cam.position.clone().sub(h).normalize(), 0.15), 0.12 * k, k, t);
    fxEnd(F); },
};

export const HIJAU_SCENES: SceneDef[] = [S_A1, S_A2, S_B1, S_B2, S_B3, S_C1, S_C2, S_C3, S_C4, S_D1, S_D2, S_D3, S_E1, S_E2, S_F1, S_F2, S_F3, S_G1, S_G2, S_H1, S_I1, S_I2, S_I3, S_I4];
export const HijauFilm: React.FC = () => {
  const [ok, setOk] = React.useState(hijauReady()), [h] = React.useState(() => (hijauReady() ? null : delayRender("hijau models", { timeoutInMilliseconds: 240000 })));
  React.useEffect(() => { if (!ok) loadHijau().then(() => { setOk(true); if (h !== null) continueRender(h); }); }, [ok, h]);
  return ok ? <Reel scenes={HIJAU_SCENES} /> : null;
};
export const HijauFilmBlur = withBlur(HijauFilm, 4);
void crouch; void walk; void headAt; void DOOR_G; void CORR; void TUKANG; void DOK5; void PERAWAT;

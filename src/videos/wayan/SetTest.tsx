// Stills check for the sets of "Telepon Pak Wayan" (one second per view). COMP=WayanSetTest node scripts/stills.mjs ...
import React from "react";
import { continueRender, delayRender } from "remotion";
import { Reel, SceneDef, SetLike } from "../../lib/scene";
import { actAt } from "../../lib/acting";
import { SU } from "../../lib/toonCard";
import { actor, put } from "../ladakh/rig";
import { loadWayan, wayanReady } from "./models";
import { Bali, SEAT_W, SEAT_I, SEAT_H } from "./bali";
import { WAYAN, ISTRI, WAYAN_MALAM, ISTRI_MALAM, glassesEx } from "./cast";
import { Pose } from "../../lib/toon2";
import { Jalan, REAR_L, REAR_R, DRIVER, SEAT_Y } from "./jalan";
import { SOPIR, WAYAN_MUDA, tieEx, KOMITE } from "./cast";
import { Kantor, WAYAN_SEAT } from "./kantor";
import { Vila, BED_W, BED_I, BED_SEAT, LOUNGE, LOUNGE_SEAT } from "./vila";
import { sit } from "./life";
import { Resto, R_SEAT_W, R_SEAT_I, R_SEAT_H, R_TABLES } from "./resto";
import { STAFF as ST2 } from "./cast";
import { PasarBali, FRUIT_Z } from "./pasarbali";

const seated = (P: Pose): Pose => ({ ...P, legs: [{ a: [-16, 22], b: [-10, -150] }, { a: [16, 22], b: [10, -150] }] });
const A = actor(1, [{ t: 0, mood: "neutral", arms: ["rest", "rest"], look: [0.6, 0] }]), B = actor(2, [{ t: 0, mood: "story", arms: ["rest", "rest"], look: [-0.6, 0] }]);
const DAY = { fog: "#cfe0ee", dens: 0.0012, bg: "#9cc4ec", env: 0.4, exposure: 0.02, bloom: 0.5, sat: 0.16, contrast: 0.16, cInf: 3, near: 0.04, far: 2000, grade: [[0.44, 0.48, 0.58], [0.64, 0.56, 0.44], 0.24] as [[number, number, number], [number, number, number], number] };
const NIGHT = { ...DAY, fog: "#0c1428", dens: 0.0016, bg: "#0a1224", env: 0.12, bloom: 0.9, sat: 0.1, night: false, grade: [[0.36, 0.42, 0.62], [0.7, 0.55, 0.4], 0.3] as [[number, number, number], [number, number, number], number] };
const couple = (night: boolean) => (cx: Parameters<SceneDef["act"]>[0]) => {
  const W = night ? WAYAN_MALAM : WAYAN, I = night ? ISTRI_MALAM : ISTRI, y = (S: typeof WAYAN) => SEAT_H + 0.05 - S.legLen * SU;
  for (const c of [cx.card(0), cx.card(1)]) { c.shade = night ? 0.5 : 0.4; c.liftCol = night ? "255,210,160" : "255,236,206"; c.shadeCol = night ? "30,40,90" : "60,80,150"; }
  put(cx.card(0), W, seated(actAt(A, cx.t)), SEAT_W[0], SEAT_W[1], cx, y(W), glassesEx(W)); put(cx.card(1), I, seated(actAt(B, cx.t)), SEAT_I[0], SEAT_I[1], cx, y(I));
};
const sc = (from: number, night: boolean, pos: [number, number, number], look: [number, number, number], fov: number): SceneDef => ({
  from, to: from + 1, ...(night ? NIGHT : DAY), mk: () => new Bali({ night }) as unknown as SetLike, keys: [{ t: 0, pos, look, fov }], focus: () => look, act: couple(night) });
const DUSK = { ...NIGHT, fog: "#3a3450", dens: 0.006, bg: "#2a2a48", env: 0.2, bloom: 0.8 };
const taxi = (cx: Parameters<SceneDef["act"]>[0]) => { const y = (S: typeof WAYAN) => SEAT_Y + 0.03 - S.legLen * SU;
  for (let i = 0; i < 3; i++) { const c = cx.card(i); c.shade = 0.55; c.liftCol = "255,200,150"; c.shadeCol = "40,40,90"; }
  put(cx.card(0), WAYAN_MALAM, seated(actAt(A, cx.t)), REAR_L[0], REAR_L[1], cx, y(WAYAN_MALAM), glassesEx(WAYAN_MALAM)); put(cx.card(1), ISTRI_MALAM, seated(actAt(B, cx.t)), REAR_R[0], REAR_R[1], cx, y(ISTRI_MALAM)); put(cx.card(2), SOPIR, seated(actAt(A, cx.t)), DRIVER[0], DRIVER[1], cx, y(SOPIR) - 0.04); };
const jl = (from: number, mode: "inside" | "outside", pos: [number, number, number], look: [number, number, number], fov: number): SceneDef => ({
  from, to: from + 1, ...DUSK, mk: () => new Jalan({ mode, carZ: () => 0 }) as unknown as SetLike, keys: [{ t: 0, pos, look, fov }], focus: () => look, act: taxi });
const OFF = { ...DAY, fog: "#dde4ec", dens: 0.002, env: 0.35, cInf: 2.5 };
const kt = (from: number, room: "office" | "komite", pos: [number, number, number], look: [number, number, number], fov: number): SceneDef => ({
  from, to: from + 1, ...OFF, mk: () => new Kantor({ room }) as unknown as SetLike, keys: [{ t: 0, pos, look, fov }], focus: () => look,
  act: (cx) => { const c = cx.card(0); c.shade = 0.38; c.liftCol = "255,240,220"; c.shadeCol = "70,80,130";
    if (room === "office") put(c, WAYAN_MUDA, seated(actAt(A, cx.t)), WAYAN_SEAT[0], WAYAN_SEAT[1], cx, 0.5 - WAYAN_MUDA.legLen * SU, tieEx(WAYAN_MUDA));
    else KOMITE.forEach((S, i) => { const k = cx.card(i); k.shade = 0.38; put(k, S, seated(actAt(A, cx.t)), (i % 2 ? 1 : -1) * 1.0, -2.4 + Math.floor(i / 2) * 1.3, cx, 0.5 - S.legLen * SU); }); } });
const vl = (from: number, night: boolean, pos: [number, number, number], look: [number, number, number], fov: number): SceneDef => ({
  from, to: from + 1, ...(night ? NIGHT : DAY), mk: () => new Vila({ night }) as unknown as SetLike, keys: [{ t: 0, pos, look, fov }], focus: () => look,
  act: (cx) => { const c0 = cx.card(0), c1 = cx.card(1); for (const c of [c0, c1]) { c.shade = night ? 0.5 : 0.4; c.liftCol = "255,226,190"; c.shadeCol = "50,60,130"; }
    if (night) { sit(c0, WAYAN_MALAM, actAt(A, cx.t), LOUNGE[0], LOUNGE[1], cx, LOUNGE_SEAT, Math.PI, glassesEx(WAYAN_MALAM)); c1.setVisible(false); }
    else { sit(c0, WAYAN, actAt(A, cx.t), BED_W[0], BED_W[1], cx, BED_SEAT, -Math.PI / 2, glassesEx(WAYAN)); sit(c1, ISTRI, actAt(B, cx.t), BED_I[0], BED_I[1], cx, BED_SEAT, -Math.PI / 2); } } });
const rs = (from: number, pos: [number, number, number], look: [number, number, number], fov: number): SceneDef => ({
  from, to: from + 1, ...NIGHT, exposure: 0.1, mk: () => new Resto() as unknown as SetLike, keys: [{ t: 0, pos, look, fov }], focus: () => look,
  act: (cx) => { const c0 = cx.card(0), c1 = cx.card(1); for (let i = 0; i < 6; i++) { const c = cx.card(i); c.shade = 0.45; c.liftCol = "255,210,160"; c.shadeCol = "60,30,60"; }
    sit(c0, WAYAN_MALAM, actAt(A, cx.t), R_SEAT_W[0], R_SEAT_W[1], cx, R_SEAT_H, Math.PI / 2, glassesEx(WAYAN_MALAM)); sit(c1, ISTRI_MALAM, actAt(B, cx.t), R_SEAT_I[0], R_SEAT_I[1], cx, R_SEAT_H, -Math.PI / 2);
    R_TABLES.slice(0, 2).forEach(([x, z], i) => { sit(cx.card(2 + i * 2), ST2[i * 2], actAt(A, cx.t), x - 0.68, z, cx, R_SEAT_H, Math.PI / 2); sit(cx.card(3 + i * 2), ST2[i * 2 + 1], actAt(B, cx.t), x + 0.68, z, cx, R_SEAT_H, -Math.PI / 2); }); } });
const pb = (from: number, pos: [number, number, number], look: [number, number, number], fov: number): SceneDef => ({
  from, to: from + 1, ...DAY, cardPull: 0.3, mk: () => new PasarBali() as unknown as SetLike, keys: [{ t: 0, pos, look, fov }], focus: () => look,
  act: (cx) => { const c0 = cx.card(0), c1 = cx.card(1); for (const c of [c0, c1]) { c.shade = 0.4; c.liftCol = "255,236,206"; c.shadeCol = "60,80,150"; }
    put(c0, WAYAN, actAt(A, cx.t), -0.35, FRUIT_Z, cx, 0, glassesEx(WAYAN)); put(c1, ISTRI, actAt(B, cx.t), 0.35, FRUIT_Z, cx); } });
const SCENES: SceneDef[] = [
  pb(23, [0, 1.5, 9], [0, 1.0, 0], 50), pb(24, [0, 6, 12], [0, 0.5, -6], 55), pb(25, [-1.0, 1.3, 6.2], [1.2, 1.0, 3.6], 50), pb(26, [0.4, 1.6, -4], [0, 1.0, 8], 55),
  rs(20, [0.4, 1.5, -3.2], [0, 1.0, 0.5], 55), rs(21, [-1.6, 1.25, -1.6], [0, 1.05, 0.1], 50), rs(22, [0, 2.6, 4.8], [0, 1.0, -3], 60),
  vl(14, false, [-3, 3.5, -1], [3, 0.5, -4.5], 55), vl(15, false, [0.5, 1.3, -4.6], [3.6, 0.9, -4.6], 50), vl(16, false, [-6, 4, 6], [0, 0, -8], 60), vl(17, true, [0.6, 1.3, -1.6], [0.9, 1.0, 2.6], 50), vl(18, true, [-4, 3, -4], [0, 1, 4], 60), vl(19, false, [2.0, 1.1, -2.2], [3.6, 0.9, -4.6], 50),
  kt(10, "office", [0.1, 1.25, -1.6], [0, 1.0, 0.5], 45), kt(11, "office", [6.5, 2.2, -5], [0, 0.8, 1.5], 55), kt(12, "office", [9.4, 1.6, -4.5], [9.6, 1.4, 6], 55), kt(13, "komite", [0, 2.2, -4.6], [0, 1.0, 1], 55),
  jl(7, "outside", [-3.2, 1.2, -6.5], [0, 0.9, 0], 40), jl(8, "inside", [-0.32, 1.15, -0.55], [-0.1, 0.95, 0.7], 62), jl(9, "inside", [0.0, 1.22, 1.3], [0.0, 1.0, -3], 58),
  sc(0, false, [0.2, 1.5, 3.4], [0, 0.95, -1], 40), sc(1, false, [0.05, 1.05, 1.1], [0, 0.85, 0], 36), sc(2, false, [2.4, 2.6, 5.5], [0, 0.6, -6], 50), sc(3, false, [-1.6, 1.2, -2.6], [0.2, 1.0, 1.0], 40),
  sc(4, true, [0.2, 1.5, 3.4], [0, 0.95, -1], 40), sc(5, true, [0.05, 1.05, 1.1], [0, 0.85, 0], 36), sc(6, true, [2.4, 2.6, 5.5], [0, 0.6, -6], 50),
];
export const WAYAN_SET_FRAMES = 27 * 30;
export const WayanSetTest: React.FC = () => {
  const [ok, setOk] = React.useState(wayanReady()), [h] = React.useState(() => (wayanReady() ? null : delayRender("wayan models", { timeoutInMilliseconds: 240000 })));
  React.useEffect(() => { if (!ok) loadWayan().then(() => { setOk(true); if (h !== null) continueRender(h); }); }, [ok, h]);
  return ok ? <Reel scenes={SCENES} /> : null;
};

// Cast of "Telepon Pak Wayan" in the toon2 card style (plain white faces, men and women mixed, no idle sway).
//   WAYAN       Pak Wayan now: about 50, short dark hair greying at the sides, thin moustache, glasses
//   WAYAN_MUDA  the same man years earlier (flashback): black hair, no grey, no glasses, office shirt + tie
//   ISTRI       his wife: hair in a bun
//   SOPIR       the taxi driver (cap)
//   REKAN       the colleague in the corridor who tells young Wayan the news
//   STAFF[]     office extras; KOMITE[] the global committee (an international firm: mixed hair colours)
import { CharSpec, OUTLINE, Pose } from "../../lib/toon2";
import { headAt, Ex, both } from "../pilot/cast";
export { both, headAt };
export type { Ex };

const SKIN = "#fbf9f6";
const ink = (g: CanvasRenderingContext2D, w: number) => { g.lineWidth = w; g.strokeStyle = OUTLINE; g.lineJoin = "round"; g.lineCap = "round"; g.stroke(); };
/** draw in the body's frame (the lean applied): f gets the body centre x, top y, height and width */
const inBody = (S: CharSpec, P: Pose, g: CanvasRenderingContext2D, f: (cx: number, top: number, H: number, bw: number) => void) => {
  const hipY = 975 - S.legLen + P.bob, H = S.bodyH * P.body.sy, bw = (S.bodyW * P.body.sx) / Math.sqrt(P.body.sy);
  g.save(); g.translate(P.x, hipY); g.rotate(P.body.lean); g.translate(-P.x, -hipY); f(P.x, hipY - H, H, bw); g.restore();
};

/** like inBody, but nothing drawn over the face: the head (and its outline) is clipped out, so straps, chains and ties
 *  start at the shoulders and run behind the chin (user note 2026-11-27: "lanyard and necklace at the shoulders") */
const underHead = (S: CharSpec, P: Pose, g: CanvasRenderingContext2D, f: (cx: number, top: number, H: number, bw: number) => void) => {
  const [hx, hy] = headAt(S, P), R = S.R; g.save(); g.beginPath(); g.rect(-50, -50, 700, 1100); g.ellipse(hx, hy, R * 1.06 * P.head.sx, R * 1.04 * P.head.sy, P.head.rot, 0, Math.PI * 2); g.clip("evenodd");
  inBody(S, P, g, f); g.restore();
};

/** Pak Wayan on holiday, day 1: a cream linen shirt */
export const WAYAN: CharSpec = {
  R: 97, bodyW: 226, bodyH: 262, legLen: 318, skin: SKIN, hair: { color: "#3c3632", style: "short" }, moustache: "thin", moustacheColor: "#3a3430", hat: "none",
  head: { bTop: 0.98, bBot: 0.93, nTop: 2.4, nBot: 2.5, drift: 0.04 },
  cloth: { top: "#ece2cc", bottom: "#6a5a48", bottomFrom: 0.86, collar: "v", buttons: 3 },
};
/** day 2, the evening taxi + dinner: a navy batik shirt */
export const WAYAN_MALAM: CharSpec = { ...WAYAN, cloth: { top: "#24345a", pattern: "batik", patternCol: "#c8a868", bottom: "#2a2a30", bottomFrom: 0.86, collar: "v", buttons: 3 } };
/** years earlier: black hair, slimmer, white office shirt (tie drawn by tieEx) */
export const WAYAN_MUDA: CharSpec = {
  R: 95, bodyW: 204, bodyH: 256, legLen: 330, skin: SKIN, hair: { color: "#141010", style: "short" }, hat: "none",
  head: { bTop: 0.98, bBot: 0.93, nTop: 2.4, nBot: 2.5, drift: 0.04 },
  cloth: { top: "#f4f6f8", bottom: "#2a3044", bottomFrom: 0.84, collar: "v", buttons: 3 },
};
export const ISTRI: CharSpec = {
  R: 93, bodyW: 196, bodyH: 248, legLen: 318, skin: SKIN, hair: { color: "#2a1c16", style: "long" }, hat: "none", lashes: true,
  head: { bTop: 0.9, bBot: 0.98, nTop: 2.0, nBot: 2.0, drift: -0.06 },
  cloth: { top: "#e8785e", bottom: "#e8785e", bottomFrom: 0.99, collar: "round" },
};
export const ISTRI_MALAM: CharSpec = { ...ISTRI, cloth: { top: "#1f6a5a", bottom: "#1f6a5a", bottomFrom: 0.99, collar: "v" } };
export const SOPIR: CharSpec = {
  R: 94, bodyW: 210, bodyH: 250, legLen: 320, skin: SKIN, hair: { color: "#1a1410", style: "short" }, hat: "cap", hatColor: "#1e3a6a", head: { bTop: 0.96, bBot: 0.94, nTop: 2.3, nBot: 2.3, drift: 0.02 },
  cloth: { top: "#8ab8e0", bottom: "#28304a", bottomFrom: 0.86, collar: "v", buttons: 3 },
};
export const REKAN: CharSpec = {
  R: 92, bodyW: 192, bodyH: 246, legLen: 330, skin: SKIN, hair: { color: "#3a2418", style: "long" }, hat: "none", lashes: true,
  head: { bTop: 0.9, bBot: 0.98, nTop: 2.0, nBot: 2.1, drift: -0.04 },
  cloth: { top: "#5a6a8a", bottom: "#2a2e3a", bottomFrom: 0.86, collar: "v", buttons: 2 },
};
export const STAFF: CharSpec[] = [
  { R: 95, bodyW: 214, bodyH: 252, legLen: 322, skin: SKIN, hair: { color: "#1a1410", style: "short" }, hat: "none", head: { bTop: 1.0, bBot: 0.92, nTop: 2.6, nBot: 2.5, drift: 0.05 }, cloth: { top: "#d8e4ee", bottom: "#2e3240", bottomFrom: 0.85, collar: "v", buttons: 3 } },
  { R: 93, bodyW: 198, bodyH: 248, legLen: 322, skin: SKIN, hair: { color: "#2a1a14", style: "long" }, hat: "none", lashes: true, head: { bTop: 0.92, bBot: 0.98, nTop: 2.1, nBot: 1.95, drift: -0.08 }, cloth: { top: "#c87a5a", bottom: "#3a2e2a", bottomFrom: 0.86, collar: "round" } },
  { R: 96, bodyW: 230, bodyH: 258, legLen: 310, skin: SKIN, hair: { color: "#4a4440", style: "short" }, moustache: "thin", moustacheColor: "#3a3430", hat: "none", head: { bTop: 0.96, bBot: 0.92, nTop: 2.3, nBot: 2.0, drift: 0.05 }, cloth: { top: "#9aa47a", bottom: "#3a3a34", bottomFrom: 0.86, collar: "v", buttons: 3 } },
  { R: 92, bodyW: 190, bodyH: 244, legLen: 334, skin: SKIN, hair: { color: "#1c1410", style: "fringe" }, hat: "none", lashes: true, head: { bTop: 0.9, bBot: 0.98, nTop: 2.0, nBot: 2.1, drift: -0.04 }, cloth: { top: "#e8d070", bottom: "#2a3a5a", bottomFrom: 0.8, collar: "round" } },
  { R: 94, bodyW: 206, bodyH: 250, legLen: 326, skin: SKIN, hair: { color: "#0e0a08", style: "short" }, hat: "none", head: { bTop: 0.95, bBot: 0.95, nTop: 2.4, nBot: 2.2, drift: 0.02 }, cloth: { top: "#5a7aa8", bottom: "#2a2a30", bottomFrom: 0.85, collar: "v", buttons: 3 } },
  { R: 92, bodyW: 194, bodyH: 246, legLen: 328, skin: SKIN, hair: { color: "#5a3420", style: "long" }, hat: "none", lashes: true, head: { bTop: 0.9, bBot: 0.97, nTop: 2.0, nBot: 2.0, drift: 0.05 }, cloth: { top: "#f2f0ea", bottom: "#4a3a5a", bottomFrom: 0.82, collar: "v", buttons: 2 } },
  { R: 97, bodyW: 236, bodyH: 262, legLen: 306, skin: SKIN, hair: { color: "#2a2422", style: "short" }, hat: "none", head: { bTop: 1.0, bBot: 0.9, nTop: 2.6, nBot: 2.4, drift: -0.03 }, cloth: { top: "#c8b8a0", pattern: "stripe", patternCol: "#8a7a64", bottom: "#3a3430", bottomFrom: 0.86, collar: "v", buttons: 3 } },
  { R: 93, bodyW: 196, bodyH: 248, legLen: 324, skin: SKIN, hair: { color: "#1a1210", style: "bun" }, hat: "none", lashes: true, head: { bTop: 0.92, bBot: 0.98, nTop: 2.1, nBot: 1.95, drift: -0.02 }, cloth: { top: "#7a4a6a", bottom: "#2a2a34", bottomFrom: 0.86, collar: "round" } },
];
const suit = (top: string): CharSpec["cloth"] => ({ top, bottom: top, bottomFrom: 0.86, collar: "v", buttons: 2 });
export const KOMITE: CharSpec[] = [
  { R: 96, bodyW: 220, bodyH: 258, legLen: 316, skin: SKIN, hair: { color: "#c8c2b8", style: "short" }, hat: "none", head: { bTop: 1.0, bBot: 0.9, nTop: 2.6, nBot: 2.6, drift: 0.05 }, cloth: suit("#2a2e3a") },
  { R: 93, bodyW: 196, bodyH: 248, legLen: 322, skin: SKIN, hair: { color: "#c89a58", style: "long" }, hat: "none", lashes: true, head: { bTop: 0.92, bBot: 0.98, nTop: 2.1, nBot: 1.95, drift: -0.08 }, cloth: suit("#3a2a3a") },
  { R: 95, bodyW: 214, bodyH: 254, legLen: 318, skin: SKIN, hair: { color: "#6a4028", style: "short" }, hat: "none", head: { bTop: 0.94, bBot: 0.96, nTop: 2.2, nBot: 2.3, drift: 0.03 }, cloth: suit("#22283a") },
  { R: 92, bodyW: 190, bodyH: 246, legLen: 330, skin: SKIN, hair: { color: "#141010", style: "fringe" }, hat: "none", lashes: true, head: { bTop: 0.9, bBot: 0.98, nTop: 2.0, nBot: 2.1, drift: -0.04 }, cloth: suit("#2e3440") },
  { R: 97, bodyW: 232, bodyH: 260, legLen: 310, skin: SKIN, hair: { color: "#2a2422", style: "short" }, moustache: "handlebar", moustacheColor: "#3a3230", hat: "none", head: { bTop: 1.0, bBot: 0.92, nTop: 2.5, nBot: 2.6, drift: 0.06 }, cloth: suit("#343434") },
];

// ---------------- card extras ----------------
/** glasses: two thin round frames over the eyes, a bridge and the temples, turning with the head */
export const glassesEx = (S: CharSpec): Ex => (g, P) => {
  const [x, y] = headAt(S, P), R = S.R; g.save(); g.translate(x, y); g.rotate(P.head.rot * 0.9); g.scale(P.head.sx, P.head.sy);
  const fx = P.head.turn * 0.16 * R, ey = -0.02 * R, r = 0.19 * R, ex = [-1, 1].map((s) => fx + s * 0.3 * R * (1 - Math.abs(P.head.turn) * 0.12));
  for (const e of ex) { g.beginPath(); g.roundRect(e - r, ey - r * 0.82, 2 * r, 1.64 * r, r * 0.5); g.fillStyle = "rgba(200,225,245,0.12)"; g.fill(); ink(g, 0.045 * R); }
  g.beginPath(); g.moveTo(ex[0] + r, ey - r * 0.2); g.quadraticCurveTo(fx, ey - r * 0.55, ex[1] - r, ey - r * 0.2); ink(g, 0.04 * R);
  g.beginPath(); g.moveTo(ex[0] - r, ey - r * 0.3); g.lineTo(-0.98 * R + fx * 0.3, ey - r * 0.1); g.moveTo(ex[1] + r, ey - r * 0.3); g.lineTo(0.98 * R + fx * 0.3, ey - r * 0.1); ink(g, 0.035 * R);
  g.restore();
};
/** a tie down the shirt front */
export const tieEx = (S: CharSpec, col = "#8a2430"): Ex => (g, P) => underHead(S, P, g, (cx, top, H) => {
  const R = S.R; g.beginPath(); g.moveTo(cx - 0.07 * R, top + 4); g.lineTo(cx + 0.07 * R, top + 4); g.lineTo(cx + 0.05 * R, top + 0.1 * H); g.lineTo(cx + 0.1 * R, top + 0.62 * H); g.lineTo(cx, top + 0.72 * H); g.lineTo(cx - 0.1 * R, top + 0.62 * H); g.lineTo(cx - 0.05 * R, top + 0.1 * H); g.closePath();
  g.fillStyle = col; g.fill(); ink(g, 0.03 * R); g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = 0.02 * R; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(cx - 0.06 * R, top + 0.12 * H * k + 0.05 * H); g.lineTo(cx + 0.06 * R, top + 0.12 * H * k + 0.09 * H); g.stroke(); } });
/** a lanyard + ID card (office) */
export const idEx = (S: CharSpec, col = "#2a5aa8"): Ex => (g, P) => underHead(S, P, g, (cx, top, H, bw) => { // the strap comes round the neck from the shoulders
  const R = S.R, w = bw * 0.84; g.beginPath(); g.moveTo(cx - w * 0.3, top + 0.02 * H); g.quadraticCurveTo(cx - w * 0.22, top + 0.3 * H, cx + 0.12 * R, top + 0.46 * H); g.quadraticCurveTo(cx + w * 0.26, top + 0.28 * H, cx + w * 0.3, top + 0.02 * H); g.strokeStyle = col; g.lineWidth = 0.05 * R; g.stroke();
  g.beginPath(); g.roundRect(cx + 0.02 * R, top + 0.46 * H, 0.22 * R, 0.3 * R, 0.03 * R); g.fillStyle = "#f8f8f6"; g.fill(); ink(g, 0.025 * R); g.fillStyle = col; g.fillRect(cx + 0.04 * R, top + 0.46 * H + 0.03 * R, 0.18 * R, 0.07 * R); });
/** a frangipani (kamboja) flower tucked behind the ear: five cream petals with a yellow heart */
export const kambojaEx = (S: CharSpec, side = 1): Ex => (g, P) => {
  const [x, y] = headAt(S, P), R = S.R; g.save(); g.translate(x + side * 0.86 * R + P.head.turn * 0.1 * R, y - 0.32 * R); g.rotate(P.head.rot * 0.9 + 0.3);
  for (let i = 0; i < 5; i++) { g.save(); g.rotate((i * Math.PI * 2) / 5); g.beginPath(); g.ellipse(0, -0.13 * R, 0.08 * R, 0.14 * R, 0.35, 0, Math.PI * 2); g.fillStyle = "#fbf6ea"; g.fill(); ink(g, 0.02 * R); g.restore(); }
  g.beginPath(); g.arc(0, 0, 0.07 * R, 0, Math.PI * 2); g.fillStyle = "#f4c43a"; g.fill(); g.restore();
};
/** a necklace (dinner) */
export const necklaceEx = (S: CharSpec): Ex => (g, P) => underHead(S, P, g, (cx, top) => { const R = S.R; g.beginPath(); g.ellipse(cx, top + 0.06 * R, 0.5 * R, 0.4 * R, 0, 0.08, Math.PI - 0.08); g.strokeStyle = "#e8d8a0"; g.lineWidth = 0.035 * R; g.stroke(); g.beginPath(); g.arc(cx, top + 0.5 * R, 0.06 * R, 0, Math.PI * 2); g.fillStyle = "#f4f0e8"; g.fill(); g.lineWidth = 0.02 * R; g.strokeStyle = "#a89868"; g.stroke(); });

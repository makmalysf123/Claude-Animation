// Cast of "Gigi Rendah di KM 100" in the toon2 card style: plain white faces, men and women mixed, nobody sways while
// idle. Pak Darto's face stays flat the whole film (no knowing smile). Extras (Ex) are drawn into the card on top.
import { OUTLINE, CharSpec, Pose } from "../../lib/toon2";
import { headAt, both, Ex } from "../pilot/cast";
import { drawShockLines, drawFlyingSweat } from "../kopi/fx";
export { headAt, both }; export type { Ex };

const SKIN = "#fbf9f6";
const inkL = (g: CanvasRenderingContext2D, w: number) => { g.lineWidth = w; g.strokeStyle = OUTLINE; g.lineJoin = "round"; g.stroke(); };
/** draw in the body's frame (lean applied): f gets the body centre x, top y, height and width */
const inBody = (S: CharSpec, P: Pose, g: CanvasRenderingContext2D, f: (cx: number, top: number, H: number, bw: number) => void) => {
  const hipY = 975 - S.legLen + P.bob, H = S.bodyH * P.body.sy, bw = (S.bodyW * P.body.sx) / Math.sqrt(P.body.sy);
  g.save(); g.translate(P.x, hipY); g.rotate(P.body.lean); g.translate(-P.x, -hipY); f(P.x, hipY - H, H, bw); g.restore();
};

/** Pak Darto: fifties, stocky, short greying hair, a moustache, a faded olive work shirt; face flat all film */
export const DARTO: CharSpec = {
  R: 99, bodyW: 236, bodyH: 262, legLen: 300, skin: SKIN, hair: { color: "#5a5450", style: "short" }, moustache: "thin", moustacheColor: "#3a3430", hat: "none",
  head: { bTop: 1.0, bBot: 0.93, nTop: 2.5, nBot: 2.7, drift: 0.04 },
  cloth: { top: "#7a7a4a", bottom: "#2e2c2a", bottomFrom: 0.86, collar: "v", buttons: 3 },
};
/** Bang Rudi: thirties, slim, black fringe, an open red flannel over a black tee; cocky */
export const RUDI: CharSpec = {
  R: 94, bodyW: 200, bodyH: 250, legLen: 330, skin: SKIN, hair: { color: "#14100e", style: "fringe" }, hat: "none",
  head: { bTop: 0.92, bBot: 0.97, nTop: 2.1, nBot: 2.3, drift: -0.03 },
  cloth: { top: "#b82a26", plaid: ["#b82a26", "#2a1a1a", "#e8d8c8"], bottom: "#2a3448", bottomFrom: 0.84, collar: "v", buttons: 0 },
};
/** the pickup driver who mocks Darto: skinny, a cap, a thin moustache, a white vest */
export const MOCK: CharSpec = {
  R: 92, bodyW: 188, bodyH: 240, legLen: 330, skin: SKIN, hair: { color: "#1a1410", style: "short" }, moustache: "thin", moustacheColor: "#1a1410", hat: "cap", hatColor: "#d83a2a",
  head: { bTop: 0.9, bBot: 0.98, nTop: 2.1, nBot: 2.0, drift: 0.06 },
  cloth: { top: "#f0eee8", bottom: "#3a3a40", bottomFrom: 0.84, collar: "round" },
};
/** Bu Lina: owner of the haulage firm (the boss); hair in a bun, a batik blouse */
export const BOS: CharSpec = {
  R: 95, bodyW: 214, bodyH: 254, legLen: 316, skin: SKIN, hair: { color: "#2a201c", style: "bun" }, hat: "none", lashes: true,
  head: { bTop: 0.94, bBot: 0.96, nTop: 2.2, nBot: 2.1, drift: -0.05 },
  cloth: { top: "#8a2a3a", pattern: "batik", patternCol: "#e8b860", bottom: "#2a2430", bottomFrom: 0.86, collar: "round" },
};
/** Mbak Sari: the dock checker in an orange safety vest */
export const SARI: CharSpec = {
  R: 93, bodyW: 196, bodyH: 248, legLen: 326, skin: SKIN, hair: { color: "#241a14", style: "bun" }, hat: "none", lashes: true,
  head: { bTop: 0.9, bBot: 0.98, nTop: 2.0, nBot: 2.0, drift: -0.07 },
  cloth: { top: "#f4f2ec", bottom: "#2a3a5a", bottomFrom: 0.82, collar: "round" },
};
/** the dock workers (kuli) and the warung lady */
export const KULI: CharSpec[] = [
  { R: 95, bodyW: 220, bodyH: 250, legLen: 320, skin: SKIN, hair: { color: "#1a1410", style: "short" }, hat: "none", head: { bTop: 0.96, bBot: 0.94, nTop: 2.3, nBot: 2.4, drift: 0.02 }, cloth: { top: "#3a6a9a", bottom: "#3a3632", bottomFrom: 0.84, collar: "round" } },
  { R: 96, bodyW: 230, bodyH: 256, legLen: 312, skin: SKIN, hair: { color: "#2a2220", style: "fringe" }, hat: "none", head: { bTop: 0.94, bBot: 0.95, nTop: 2.2, nBot: 2.2, drift: -0.02 }, cloth: { top: "#c8a040", bottom: "#2e3440", bottomFrom: 0.84, collar: "round" } },
  { R: 94, bodyW: 210, bodyH: 248, legLen: 322, skin: SKIN, hair: { color: "#14100e", style: "short" }, hat: "cap", hatColor: "#2a5a3a", head: { bTop: 0.92, bBot: 0.96, nTop: 2.2, nBot: 2.3, drift: 0.04 }, cloth: { top: "#5a8a4a", bottom: "#3a3a40", bottomFrom: 0.84, collar: "v", buttons: 2 } },
];
export const IBU_WARUNG: CharSpec = { R: 96, bodyW: 226, bodyH: 252, legLen: 300, skin: SKIN, hair: { color: "#2a1c16", style: "bun" }, hat: "none", lashes: true, head: { bTop: 0.94, bBot: 0.96, nTop: 2.2, nBot: 2.0, drift: -0.08 }, cloth: { top: "#3a8a8a", pattern: "knit", bottom: "#4a3a30", bottomFrom: 0.86, collar: "round" } };

// ---------------- extras ----------------
/** a small striped towel over the right shoulder (truck drivers' good-morning towel) */
export const towelEx = (S: CharSpec): Ex => (g, P) => inBody(S, P, g, (cx, top, H, bw) => { const R = S.R, x = cx + bw * 0.3;
  g.beginPath(); g.moveTo(x - 0.22 * R, top + 0.12 * R); g.quadraticCurveTo(x, top - 0.08 * R, x + 0.24 * R, top + 0.14 * R); g.lineTo(x + 0.2 * R, top + H * 0.5); g.lineTo(x + 0.02 * R, top + H * 0.47); g.lineTo(x - 0.02 * R, top + 0.25 * R); g.closePath();
  g.fillStyle = "#f4f2ec"; g.fill(); g.save(); g.clip(); g.fillStyle = "#c83a3a"; for (let k = 0; k < 3; k++) g.fillRect(x - 0.3 * R, top + H * (0.3 + k * 0.06), 0.6 * R, 0.035 * R); g.restore(); inkL(g, 0.035 * R); });
/** sunglasses pushed up on the hair */
export const shadesEx = (S: CharSpec): Ex => (g, P) => { const [x, y] = headAt(S, P), R = S.R; g.save(); g.translate(x + P.head.turn * 0.12 * R, y); g.rotate(P.head.rot);
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.33 * R, -0.66 * R, 0.24 * R, 0.13 * R, s * 0.08, 0, 7); g.fillStyle = "#1a1c24"; g.fill(); inkL(g, 0.035 * R); g.strokeStyle = "rgba(140,200,255,0.6)"; g.lineWidth = 0.03 * R; g.beginPath(); g.moveTo(s * 0.33 * R - 0.1 * R, -0.7 * R); g.lineTo(s * 0.33 * R + 0.02 * R, -0.62 * R); g.stroke(); }
  g.beginPath(); g.moveTo(-0.1 * R, -0.67 * R); g.quadraticCurveTo(0, -0.72 * R, 0.1 * R, -0.67 * R); inkL(g, 0.04 * R); g.restore(); };
/** a toothpick at the corner of the mouth */
export const pickEx = (S: CharSpec): Ex => (g, P) => { const [x, y] = headAt(S, P), R = S.R; g.save(); g.translate(x + P.head.turn * 0.2 * R, y); g.rotate(P.head.rot);
  g.strokeStyle = "#d8b878"; g.lineWidth = 0.035 * R; g.lineCap = "round"; g.beginPath(); g.moveTo(0.18 * R, 0.42 * R); g.lineTo(0.58 * R, 0.3 * R); g.stroke(); g.restore(); };
/** an orange safety vest with silver stripes */
export const vestEx = (S: CharSpec): Ex => (g, P) => inBody(S, P, g, (cx, top, H, bw) => { const R = S.R, tw = bw * 0.86;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 0.1 * R, top + 0.1 * R); g.lineTo(cx + s * tw * 0.46, top + 0.18 * R); g.lineTo(cx + s * tw * 0.5, top + H * 0.82); g.lineTo(cx + s * 0.12 * R, top + H * 0.82); g.closePath(); g.fillStyle = "#f2661a"; g.fill(); inkL(g, 0.035 * R);
    g.fillStyle = "#e8eaf0"; g.fillRect(Math.min(cx + s * 0.12 * R, cx + s * tw * 0.49), top + H * 0.5, Math.abs(tw * 0.49 - 0.12 * R), 0.07 * R); g.fillRect(Math.min(cx + s * 0.12 * R, cx + s * tw * 0.49), top + H * 0.66, Math.abs(tw * 0.49 - 0.12 * R), 0.07 * R); } });
/** shock lines around the head, k 0..1 */
export const shockEx = (S: CharSpec, k: number): Ex => (g, P) => { if (k <= 0.01) return; const [x, y] = headAt(S, P); drawShockLines(g, x, y - S.R * 0.1, S.R, k); };
export const sweatEx = (S: CharSpec, t: number, k = 1): Ex => (g, P) => { if (k <= 0.01) return; const [x, y] = headAt(S, P); drawFlyingSweat(g, x, y, S.R, t, k); };
/** a burnt smell reaching the nose: three wavy brown-grey lines drifting up past the face, k 0..1 */
export const smellEx = (S: CharSpec, t: number, k: number): Ex => (g, P) => { if (k <= 0.01) return; const [x, y] = headAt(S, P), R = S.R; g.save(); g.lineCap = "round";
  for (let i = 0; i < 3; i++) { const ph = (t * 0.9 + i * 0.33) % 1, bx = x - 0.95 * R + i * 0.18 * R, by = y + 1.0 * R - ph * 1.6 * R; g.strokeStyle = `rgba(110,90,70,${0.85 * k * Math.sin(ph * Math.PI)})`; g.lineWidth = 0.07 * R; g.beginPath();
    for (let j = 0; j <= 12; j++) { const u = j / 12, px = bx + Math.sin(u * 6 + t * 5 + i) * 0.07 * R + u * 0.25 * R, py = by - u * 0.55 * R; if (j) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); }
  g.restore(); };
/** the reference's laugh mark: a white brush ring around the head that pops out and fades, k 0..1 of its life */
export const ringEx = (S: CharSpec, u: number): Ex => (g, P) => { if (u <= 0 || u >= 1) return; const [x, y] = headAt(S, P), R = S.R * (1.25 + 0.55 * u); g.save(); g.globalAlpha = 1 - u * u;
  for (let k = 0; k < 3; k++) { g.strokeStyle = "#ffffff"; g.lineWidth = (0.16 - 0.04 * k) * S.R * (1 - 0.5 * u); g.lineCap = "round"; g.beginPath(); g.arc(x, y, R * (1 + 0.05 * k), -0.4 + k * 2.1, -0.4 + k * 2.1 + 1.6); g.stroke(); }
  g.restore(); };
/** hand cupped at the ear ("dengar tuh"): a dark mitten at the side of the head */
export const earHandEx = (S: CharSpec, k: number, side = 1): Ex => (g, P) => { if (k <= 0.01) return; const [x, y] = headAt(S, P), R = S.R; g.save(); g.translate(x + side * 1.02 * R, y - 0.05 * R); g.scale(k, k);
  g.beginPath(); g.ellipse(0, 0, 0.2 * R, 0.3 * R, side * 0.3, 0, 7); g.fillStyle = "#191514"; g.fill(); g.beginPath(); g.ellipse(side * 0.05 * R, 0, 0.09 * R, 0.17 * R, side * 0.3, 0, 7); g.fillStyle = "#3a3230"; g.fill(); g.restore(); };
void both;

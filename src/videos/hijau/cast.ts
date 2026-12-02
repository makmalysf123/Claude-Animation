// Cast of "Baju Operasi Hijau" in the toon2 card style (plain white faces, men and women mixed, no hijab).
// Outfits follow the hospital reference (docs/style-references/frame-by-frame-ly8IwD1fj-M.md, findings 14-17):
//   1914: surgeons in long white gowns + white cloth caps + white gauze masks (down at the neck when not operating);
//         SHERMAN with round glasses and a moustache; nurses in a light grey-blue dress, white apron, folded white cap;
//         two painters in blue overalls with paint splatters and a painter's cap
//   today: green and blue scrubs, caps (navy with pins, green, pink floral, blue), light-blue masks over the mouth
import { CharSpec, OUTLINE, Pose } from "../../lib/toon2";
import { headAt, Ex, both } from "../pilot/cast";
export { both, headAt };
export type { Ex };

const SKIN = "#fbf9f6";
const ink = (g: CanvasRenderingContext2D, w: number, col = OUTLINE) => { g.lineWidth = w; g.strokeStyle = col; g.lineJoin = "round"; g.lineCap = "round"; g.stroke(); };
/** draw in the body's frame (the lean applied): f gets the body centre x, top y, height and width */
const inBody = (S: CharSpec, P: Pose, g: CanvasRenderingContext2D, f: (cx: number, top: number, H: number, bw: number) => void) => {
  const hipY = 975 - S.legLen + P.bob, H = S.bodyH * P.body.sy, bw = (S.bodyW * P.body.sx) / Math.sqrt(P.body.sy);
  g.save(); g.translate(P.x, hipY); g.rotate(P.body.lean); g.translate(-P.x, -hipY); f(P.x, hipY - H, H, bw); g.restore();
};
/** draw in the head's frame (centre 0,0, radius R, turned with the head) */
const inHead = (S: CharSpec, P: Pose, g: CanvasRenderingContext2D, f: (R: number, fx: number) => void) => {
  const [x, y] = headAt(S, P); g.save(); g.translate(x, y); g.rotate(P.head.rot * 0.9); g.scale(P.head.sx, P.head.sy); f(S.R, P.head.turn * 0.16 * S.R); g.restore();
};

const GOWN = "#f6f6f2", head = (bTop: number, bBot: number, nTop: number, nBot: number, drift: number) => ({ bTop, bBot, nTop, nBot, drift });
const gown = (top = GOWN): CharSpec["cloth"] => ({ top, bottom: top, bottomFrom: 0.99, collar: "round" });
const scrub = (top: string): CharSpec["cloth"] => ({ top, bottom: top, bottomFrom: 0.8, collar: "v" });

// ---------------- 1914 ----------------
export const SHERMAN: CharSpec = { R: 97, bodyW: 224, bodyH: 262, legLen: 318, skin: SKIN, hair: { color: "#4a3a30", style: "short" }, moustache: "handlebar", moustacheColor: "#4a3a30", hat: "none", head: head(1.0, 0.92, 2.5, 2.4, 0.04), cloth: gown() };
/** surgeons of 1914 (all in white): 0 man with a beard-less long face, 1 woman (bun), 2 older man (grey), 3 woman (long hair), 4 young man */
export const DOKTER: CharSpec[] = [
  { R: 95, bodyW: 212, bodyH: 256, legLen: 324, skin: SKIN, hair: { color: "#1a1410", style: "short" }, hat: "none", head: head(0.98, 0.93, 2.4, 2.2, 0.03), cloth: gown() },
  { R: 92, bodyW: 194, bodyH: 248, legLen: 326, skin: SKIN, hair: { color: "#3a2418", style: "bun" }, hat: "none", lashes: true, head: head(0.9, 0.98, 2.0, 2.0, -0.05), cloth: gown() },
  { R: 97, bodyW: 232, bodyH: 262, legLen: 306, skin: SKIN, hair: { color: "#b8b2a8", style: "short" }, moustache: "thin", moustacheColor: "#9a948a", hat: "none", head: head(1.0, 0.9, 2.6, 2.5, -0.04), cloth: gown() },
  { R: 92, bodyW: 190, bodyH: 246, legLen: 330, skin: SKIN, hair: { color: "#6a3a22", style: "long" }, hat: "none", lashes: true, head: head(0.92, 0.97, 2.1, 1.95, 0.05), cloth: gown() },
  { R: 94, bodyW: 204, bodyH: 250, legLen: 328, skin: SKIN, hair: { color: "#2a2020", style: "fringe" }, hat: "none", head: head(0.95, 0.95, 2.3, 2.3, 0.02), cloth: gown() },
];
export const PERAWAT: CharSpec[] = [
  { R: 92, bodyW: 196, bodyH: 248, legLen: 322, skin: SKIN, hair: { color: "#2a1c16", style: "bun" }, hat: "none", lashes: true, head: head(0.9, 0.98, 2.0, 2.0, -0.06), cloth: { top: "#b8c8d8", bottom: "#b8c8d8", bottomFrom: 0.99, collar: "round" } },
  { R: 93, bodyW: 200, bodyH: 250, legLen: 320, skin: SKIN, hair: { color: "#7a4a2a", style: "long" }, hat: "none", lashes: true, head: head(0.92, 0.96, 2.1, 2.0, 0.04), cloth: { top: "#c8c4dc", bottom: "#c8c4dc", bottomFrom: 0.99, collar: "round" } },
];
export const TUKANG: CharSpec[] = [
  { R: 95, bodyW: 220, bodyH: 254, legLen: 316, skin: SKIN, hair: { color: "#2a2422", style: "short" }, moustache: "thin", moustacheColor: "#2a2422", hat: "cap", hatColor: "#f2efe6", head: head(0.96, 0.94, 2.4, 2.6, 0.04), cloth: { top: "#efe8d8", bottom: "#3a5a8a", bottomFrom: 0.5, collar: "round" } },
  { R: 92, bodyW: 198, bodyH: 248, legLen: 326, skin: SKIN, hair: { color: "#3a2418", style: "long" }, lashes: true, hat: "cap", hatColor: "#e8d06a", head: head(0.9, 0.98, 2.0, 2.1, -0.04), cloth: { top: "#e8d8c8", bottom: "#4a6a7a", bottomFrom: 0.5, collar: "round" } },
];
// ---------------- today ----------------
export const TIM: CharSpec[] = [
  { R: 95, bodyW: 214, bodyH: 254, legLen: 322, skin: SKIN, hair: { color: "#1a1410", style: "short" }, hat: "none", head: head(1.0, 0.92, 2.6, 2.5, 0.05), cloth: scrub("#3f8a72") },
  { R: 92, bodyW: 194, bodyH: 248, legLen: 326, skin: SKIN, hair: { color: "#2a1a14", style: "long" }, hat: "none", lashes: true, head: head(0.92, 0.98, 2.1, 1.95, -0.08), cloth: scrub("#3a6aa8") },
  { R: 96, bodyW: 226, bodyH: 258, legLen: 312, skin: SKIN, hair: { color: "#4a4440", style: "short" }, hat: "none", head: head(0.96, 0.92, 2.3, 2.0, 0.05), cloth: scrub("#4a9a80") },
  { R: 93, bodyW: 198, bodyH: 248, legLen: 324, skin: SKIN, hair: { color: "#1a1210", style: "bun" }, hat: "none", lashes: true, head: head(0.92, 0.98, 2.1, 1.95, -0.02), cloth: scrub("#4a7ab8") },
];

// ---------------- card extras ----------------
/** a cloth surgical cap over the hair: a soft dome with gathers; `dots` draws a print (pink floral / pins) */
export const capEx = (S: CharSpec, col = "#f4f4f0", dots?: string): Ex => (g, P) => inHead(S, P, g, (R, fx) => {
  const path = () => { g.beginPath(); g.moveTo(-1.04 * R, -0.2 * R); g.bezierCurveTo(-1.16 * R, -0.85 * R, -0.62 * R, -1.24 * R, 0.02 * R, -1.22 * R); g.bezierCurveTo(0.66 * R, -1.22 * R, 1.18 * R, -0.85 * R, 1.04 * R, -0.2 * R);
    g.bezierCurveTo(0.8 * R, -0.36 * R, 0.45 * R + fx, -0.47 * R, fx, -0.48 * R); g.bezierCurveTo(-0.45 * R + fx, -0.47 * R, -0.8 * R, -0.36 * R, -1.04 * R, -0.2 * R); g.closePath(); };
  path(); g.fillStyle = col; g.fill(); g.save(); path(); g.clip();
  if (dots) { for (let i = 0; i < 26; i++) { const a = (i * 2.399) % 6.283, r = 0.25 + 0.75 * ((i * 0.618) % 1); const x = Math.cos(a) * r * 0.95 * R, y = -0.78 * R + Math.sin(a) * r * 0.42 * R; g.beginPath(); g.arc(x, y, 0.055 * R, 0, 7); g.fillStyle = dots; g.fill(); } }
  const sh = g.createLinearGradient(0, -1.2 * R, 0, -0.3 * R); sh.addColorStop(0, "rgba(255,255,255,0.18)"); sh.addColorStop(1, "rgba(40,50,70,0.22)"); g.fillStyle = sh; g.fillRect(-1.3 * R, -1.3 * R, 2.6 * R, 1.2 * R);
  g.strokeStyle = "rgba(40,50,70,0.28)"; g.lineWidth = 0.025 * R; for (const s of [-0.55, -0.2, 0.2, 0.55]) { g.beginPath(); g.moveTo(s * R + fx * 0.5, -0.5 * R); g.quadraticCurveTo(s * 1.2 * R, -0.85 * R, s * 0.7 * R, -1.15 * R); g.stroke(); }
  g.restore(); path(); ink(g, 0.05 * R);
  g.beginPath(); g.moveTo(-0.98 * R, -0.3 * R); g.bezierCurveTo(-0.7 * R, -0.44 * R, -0.4 * R + fx, -0.53 * R, fx, -0.54 * R); g.bezierCurveTo(0.4 * R + fx, -0.53 * R, 0.7 * R, -0.44 * R, 0.98 * R, -0.3 * R); ink(g, 0.03 * R, "rgba(43,26,38,0.5)"); // the hem
});
/** a gauze / paper mask: over the nose and mouth (on) or hanging under the chin (down) */
export const maskEx = (S: CharSpec, col = "#f2f2ee", down = false): Ex => (g, P) => inHead(S, P, g, (R, fx) => {
  const w = 0.66 * R * (1 - Math.abs(P.head.turn) * 0.12), y0 = down ? 0.9 * R : 0.08 * R, y1 = down ? 1.22 * R : 0.8 * R, x0 = fx - w, x1 = fx + w;
  const path = () => { g.beginPath(); g.moveTo(x0, y0 + 0.06 * R); g.quadraticCurveTo(fx, y0 - 0.1 * R, x1, y0 + 0.06 * R); g.lineTo(x1 - 0.04 * R, y1 - 0.12 * R); g.quadraticCurveTo(fx, y1 + 0.06 * R, x0 + 0.04 * R, y1 - 0.12 * R); g.closePath(); };
  // ties to the back of the head
  g.beginPath(); g.moveTo(x0, y0 + 0.1 * R); g.lineTo(-1.0 * R, y0 - (down ? 0.25 : 0.05) * R); g.moveTo(x0 + 0.03 * R, y1 - 0.15 * R); g.lineTo(-0.94 * R, y1 - (down ? 0.2 : 0.02) * R);
  g.moveTo(x1, y0 + 0.1 * R); g.lineTo(1.0 * R, y0 - (down ? 0.25 : 0.05) * R); g.moveTo(x1 - 0.03 * R, y1 - 0.15 * R); g.lineTo(0.94 * R, y1 - (down ? 0.2 : 0.02) * R); ink(g, 0.025 * R, "rgba(60,70,90,0.8)");
  path(); g.fillStyle = col; g.fill(); g.save(); path(); g.clip();
  g.strokeStyle = "rgba(40,60,90,0.25)"; g.lineWidth = 0.022 * R; for (let k = 1; k <= 3; k++) { const y = y0 + (y1 - y0) * (k / 4.2); g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo(fx, y + 0.04 * R, x1, y); g.stroke(); }
  const sh = g.createLinearGradient(0, y0, 0, y1); sh.addColorStop(0, "rgba(255,255,255,0.15)"); sh.addColorStop(1, "rgba(30,40,70,0.22)"); g.fillStyle = sh; g.fillRect(x0, y0 - 0.1 * R, 2 * w, y1 - y0 + 0.2 * R);
  g.restore(); path(); ink(g, 0.04 * R);
});
/** round wire glasses (Sherman) */
export const roundGlassesEx = (S: CharSpec): Ex => (g, P) => inHead(S, P, g, (R, fx) => {
  const ey = -0.02 * R, r = 0.18 * R, ex = [-1, 1].map((s) => fx + s * 0.3 * R * (1 - Math.abs(P.head.turn) * 0.12));
  for (const e of ex) { g.beginPath(); g.arc(e, ey, r, 0, Math.PI * 2); g.fillStyle = "rgba(200,225,245,0.12)"; g.fill(); ink(g, 0.035 * R, "#3a2e22"); g.beginPath(); g.arc(e - 0.06 * R, ey - 0.07 * R, 0.05 * R, 3.6, 4.6); ink(g, 0.02 * R, "rgba(255,255,255,0.8)"); }
  g.beginPath(); g.moveTo(ex[0] + r, ey - 0.02 * R); g.quadraticCurveTo(fx, ey - 0.12 * R, ex[1] - r, ey - 0.02 * R); ink(g, 0.03 * R, "#3a2e22");
  g.beginPath(); g.moveTo(ex[0] - r, ey); g.lineTo(-0.98 * R + fx * 0.3, ey - 0.06 * R); g.moveTo(ex[1] + r, ey); g.lineTo(0.98 * R + fx * 0.3, ey - 0.06 * R); ink(g, 0.028 * R, "#3a2e22");
});
/** a folded white nurse's cap on top of the head + a white apron with a bib over the dress */
export const nurseEx = (S: CharSpec): Ex => (g, P) => {
  inBody(S, P, g, (cx, top, H, bw) => { const R = S.R, w = bw * 0.62;
    const path = () => { g.beginPath(); g.moveTo(cx - w * 0.55, top + 0.08 * H); g.lineTo(cx + w * 0.55, top + 0.08 * H); g.lineTo(cx + w * 0.6, top + 0.42 * H); g.lineTo(cx + w * 1.02, top + 0.46 * H); g.lineTo(cx + w * 1.12, top + H * 0.99); g.lineTo(cx - w * 1.12, top + H * 0.99); g.lineTo(cx - w * 1.02, top + 0.46 * H); g.lineTo(cx - w * 0.6, top + 0.42 * H); g.closePath(); };
    path(); g.fillStyle = "#fbfbf8"; g.fill(); g.save(); path(); g.clip(); const sh = g.createLinearGradient(cx - w, 0, cx + w, 0); sh.addColorStop(0, "rgba(40,50,80,0.18)"); sh.addColorStop(0.5, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(40,50,80,0.18)"); g.fillStyle = sh; g.fillRect(cx - 2 * w, top, 4 * w, H); g.restore();
    path(); ink(g, 0.03 * R); g.beginPath(); g.moveTo(cx - w * 1.02, top + 0.46 * H); g.lineTo(cx + w * 1.02, top + 0.46 * H); ink(g, 0.03 * R, "rgba(43,26,38,0.55)"); });
  inHead(S, P, g, (R) => { g.save(); g.translate(0, -0.86 * R); g.beginPath(); g.moveTo(-0.62 * R, 0.08 * R); g.lineTo(-0.5 * R, -0.3 * R); g.quadraticCurveTo(0, -0.42 * R, 0.5 * R, -0.3 * R); g.lineTo(0.62 * R, 0.08 * R); g.quadraticCurveTo(0, -0.04 * R, -0.62 * R, 0.08 * R); g.closePath();
    g.fillStyle = "#fdfdfb"; g.fill(); ink(g, 0.04 * R); g.beginPath(); g.moveTo(-0.45 * R, -0.08 * R); g.quadraticCurveTo(0, -0.18 * R, 0.45 * R, -0.08 * R); ink(g, 0.022 * R, "rgba(43,26,38,0.4)"); g.restore(); });
};
/** painter's overall straps over the shirt + paint splatters (green) on the overall */
export const overallEx = (S: CharSpec, col: string, splat = "#3f6e4a", k = 1): Ex => (g, P) => inBody(S, P, g, (cx, top, H, bw) => {
  const R = S.R, by = top + H * 0.5, w = bw * 0.5;
  g.beginPath(); g.roundRect(cx - w * 0.55, top + 0.3 * H, w * 1.1, by - top - 0.3 * H + 6, 0.06 * R); g.fillStyle = col; g.fill(); ink(g, 0.03 * R); // the bib
  g.beginPath(); g.roundRect(cx - w * 0.22, top + 0.36 * H, w * 0.44, 0.08 * H, 0.02 * R); ink(g, 0.022 * R, "rgba(255,255,255,0.45)"); // pocket
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * w * 0.42, top + 0.32 * H); g.lineTo(cx + s * w * 0.62, top + 0.02 * H); g.strokeStyle = col; g.lineWidth = 0.1 * R; g.stroke(); g.beginPath(); g.arc(cx + s * w * 0.42, top + 0.33 * H, 0.04 * R, 0, 7); g.fillStyle = "#d8c068"; g.fill(); }
  if (k > 0) for (let i = 0; i < 14; i++) { const x = cx + (((i * 0.618) % 1) - 0.5) * bw * 1.1, y = top + H * (0.4 + 0.58 * ((i * 0.377) % 1)), r = (0.03 + 0.05 * ((i * 0.71) % 1)) * R; g.beginPath(); g.ellipse(x, y, r * 1.3, r, i, 0, 7); g.fillStyle = splat; g.globalAlpha = Math.min(1, k); g.fill(); g.globalAlpha = 1; }
});
/** a soft sweat drop + squint lines at the eyes (tired eyes from the glare) */
export const tiredEx = (S: CharSpec, k: number): Ex => (g, P) => { if (k <= 0.01) return; inHead(S, P, g, (R, fx) => {
  for (const s of [-1, 1]) { const ex = fx + s * 0.3 * R; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(ex + s * (0.2 + 0.02 * i) * R, (-0.12 + i * 0.09) * R); g.lineTo(ex + s * (0.3 + 0.03 * i) * R, (-0.16 + i * 0.12) * R); ink(g, 0.025 * R, `rgba(43,26,38,${0.7 * k})`); } }
  g.beginPath(); g.ellipse(fx - 0.52 * R, 0.22 * R, 0.13 * R, 0.07 * R, 0, 0, 7); g.fillStyle = `rgba(200,120,120,${0.35 * k})`; g.fill(); g.beginPath(); g.ellipse(fx + 0.52 * R, 0.22 * R, 0.13 * R, 0.07 * R, 0, 0, 7); g.fill(); }); };
/** content: cheeks flush a little (relief in the green room) */
export const reliefEx = (S: CharSpec, k: number): Ex => (g, P) => { if (k <= 0.01) return; inHead(S, P, g, (R, fx) => { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(fx + s * 0.46 * R, 0.2 * R, 0.12 * R, 0.06 * R, 0, 0, 7); g.fillStyle = `rgba(240,130,140,${0.4 * k})`; g.fill(); } }); };
/** the 1914 surgeon's full kit: cap + mask (on/down) */
export const kit1914 = (S: CharSpec, mask: "on" | "down" | "none" = "down") => both(capEx(S), mask !== "none" && maskEx(S, "#f4f4f0", mask === "down"));
/** today's kit: coloured cap + light-blue mask */
export const kitNow = (S: CharSpec, cap: string, dots?: string, mask = true) => both(capEx(S, cap, dots), mask && maskEx(S, "#a8d4ec", false));

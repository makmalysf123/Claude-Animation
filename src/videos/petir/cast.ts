// Cast of "Petir di Lapangan" in the toon2 card style: plain white faces, men and women mixed, nobody sways while
// idle. Pak Udin's face stays flat the whole film (never smiles). Dodi may smile only at the very end.
import { OUTLINE, CharSpec, Pose } from "../../lib/toon2";
import { headAt, both, Ex } from "../pilot/cast";
import { towelEx, shockEx, sweatEx, ringEx } from "../cipularang/cast";
import { hash } from "../../lib/acting";
export { headAt, both, towelEx, shockEx, sweatEx, ringEx }; export type { Ex };

const SKIN = "#fbf9f6";
const inkL = (g: CanvasRenderingContext2D, w: number) => { g.lineWidth = w; g.strokeStyle = OUTLINE; g.lineJoin = "round"; g.stroke(); };
const inBody = (S: CharSpec, P: Pose, g: CanvasRenderingContext2D, f: (cx: number, top: number, H: number, bw: number) => void) => {
  const hipY = 975 - S.legLen + P.bob, H = S.bodyH * P.body.sy, bw = (S.bodyW * P.body.sx) / Math.sqrt(P.body.sy);
  g.save(); g.translate(P.x, hipY); g.rotate(P.body.lean); g.translate(-P.x, -hipY); f(P.x, hipY - H, H, bw); g.restore();
};

/** Pak Udin: fifties, stocky, greying short hair, thick moustache, a faded blue work shirt, the driver's towel */
export const UDIN: CharSpec = { R: 98, bodyW: 236, bodyH: 258, legLen: 300, skin: SKIN, hair: { color: "#6a6460", style: "short" }, moustache: "thin", moustacheColor: "#3a3430", hat: "none",
  head: { bTop: 1.0, bBot: 0.92, nTop: 2.5, nBot: 2.7, drift: 0.04 }, cloth: { top: "#4a6a8a", bottom: "#2e2c2a", bottomFrom: 0.86, collar: "v", buttons: 3 } };
/** Dodi: sixteen, slim, black fringe; red home jersey, white shorts, number 9 */
export const DODI: CharSpec = { R: 92, bodyW: 188, bodyH: 236, legLen: 330, skin: SKIN, hair: { color: "#14100e", style: "fringe" }, hat: "none",
  head: { bTop: 0.92, bBot: 0.97, nTop: 2.1, nBot: 2.2, drift: -0.03 }, cloth: { top: "#d0262c", bottom: "#f4f2ec", bottomFrom: 0.8, collar: "round" } };
/** Bang Jaja: the referee; thirties, solid, short hair, yellow referee shirt, black shorts, a whistle on a lanyard */
export const JAJA: CharSpec = { R: 96, bodyW: 222, bodyH: 252, legLen: 320, skin: SKIN, hair: { color: "#1a1410", style: "short" }, moustache: "thin", moustacheColor: "#1a1410", hat: "none",
  head: { bTop: 0.94, bBot: 0.98, nTop: 2.3, nBot: 2.2, drift: 0.05 }, cloth: { top: "#f2d21a", bottom: "#1a1a1e", bottomFrom: 0.8, collar: "v" } };
/** players: home (red, Dodi's team) and away (blue) */
const pl = (top: string, bottom: string, hair: string, style: "short" | "fringe", R: number, w: number, seed: number): CharSpec => ({ R, bodyW: w, bodyH: 240 + 10 * hash(seed), legLen: 322 + 12 * hash(seed * 3), skin: SKIN, hair: { color: hair, style }, hat: "none",
  head: { bTop: 0.92 + 0.06 * hash(seed * 5), bBot: 0.94 + 0.04 * hash(seed * 7), nTop: 2.1 + 0.3 * hash(seed), nBot: 2.2, drift: 0.06 * (hash(seed * 9) - 0.5) }, cloth: { top, bottom, bottomFrom: 0.8, collar: "round" } });
export const HOME: CharSpec[] = [pl("#d0262c", "#f4f2ec", "#1a1410", "short", 93, 200, 1), pl("#d0262c", "#f4f2ec", "#2a2018", "fringe", 94, 206, 2), pl("#d0262c", "#f4f2ec", "#14100e", "short", 95, 214, 3), pl("#d0262c", "#f4f2ec", "#1a1410", "fringe", 92, 196, 4), pl("#d0262c", "#f4f2ec", "#241a14", "short", 94, 210, 5)];
export const AWAY: CharSpec[] = [pl("#2a5ab8", "#1a1a22", "#1a1410", "fringe", 94, 204, 11), pl("#2a5ab8", "#1a1a22", "#14100e", "short", 95, 212, 12), pl("#2a5ab8", "#1a1a22", "#2a2018", "short", 93, 200, 13), pl("#2a5ab8", "#1a1a22", "#1a1410", "fringe", 92, 198, 14)];
export const HOME_N = [7, 4, 10, 2, 11], AWAY_N = [5, 8, 3, 6];
/** spectators: women and men, mixed ages */
export const IBU_KOPI: CharSpec = { R: 96, bodyW: 226, bodyH: 252, legLen: 300, skin: SKIN, hair: { color: "#2a1c16", style: "bun" }, hat: "none", lashes: true, head: { bTop: 0.94, bBot: 0.96, nTop: 2.2, nBot: 2.0, drift: -0.08 }, cloth: { top: "#3a8a8a", pattern: "batik", patternCol: "#e8c070", bottom: "#4a3a30", bottomFrom: 0.86, collar: "round" } };
export const REMAJA: CharSpec = { R: 92, bodyW: 192, bodyH: 238, legLen: 326, skin: SKIN, hair: { color: "#2a1a14", style: "long" }, hat: "none", lashes: true, head: { bTop: 0.9, bBot: 0.98, nTop: 2.0, nBot: 2.0, drift: -0.07 }, cloth: { top: "#f2a8c0", bottom: "#2a3a5a", bottomFrom: 0.82, collar: "round" } };
export const FANS: CharSpec[] = [
  { R: 97, bodyW: 230, bodyH: 256, legLen: 306, skin: SKIN, hair: { color: "#1a1410", style: "short" }, hat: "peci", hatColor: "#1a1a1e", moustache: "thin", moustacheColor: "#1a1410", head: { bTop: 0.98, bBot: 0.94, nTop: 2.4, nBot: 2.4, drift: 0.03 }, cloth: { top: "#f4f2ea", bottom: "#3a3632", bottomFrom: 0.86, collar: "v", buttons: 3 } },
  { R: 95, bodyW: 214, bodyH: 250, legLen: 312, skin: SKIN, hair: { color: "#3a2a24", style: "bun" }, hat: "none", lashes: true, head: { bTop: 0.94, bBot: 0.96, nTop: 2.2, nBot: 2.1, drift: -0.05 }, cloth: { top: "#8a2a3a", pattern: "batik", patternCol: "#e8b860", bottom: "#2a2430", bottomFrom: 0.86, collar: "round" } },
  { R: 94, bodyW: 210, bodyH: 248, legLen: 322, skin: SKIN, hair: { color: "#14100e", style: "short" }, hat: "cap", hatColor: "#2a5a3a", head: { bTop: 0.92, bBot: 0.96, nTop: 2.2, nBot: 2.3, drift: 0.04 }, cloth: { top: "#e8a030", bottom: "#3a3a40", bottomFrom: 0.84, collar: "round" } },
  { R: 93, bodyW: 200, bodyH: 246, legLen: 318, skin: SKIN, hair: { color: "#241a16", style: "long" }, hat: "none", lashes: true, head: { bTop: 0.9, bBot: 0.98, nTop: 2.0, nBot: 2.0, drift: -0.06 }, cloth: { top: "#6a8ac8", pattern: "stripe", patternCol: "#f4f2ea", bottom: "#3a3a48", bottomFrom: 0.84, collar: "round" } },
  { R: 95, bodyW: 206, bodyH: 248, legLen: 316, skin: SKIN, hair: { color: "#b8b4ae", style: "short" }, hat: "none", head: { bTop: 0.96, bBot: 0.94, nTop: 2.3, nBot: 2.3, drift: 0.02 }, cloth: { top: "#7a5a3a", pattern: "knit", bottom: "#2a2a2e", bottomFrom: 0.86, collar: "round" } },
  { R: 94, bodyW: 204, bodyH: 248, legLen: 320, skin: SKIN, hair: { color: "#1a1410", style: "fringe" }, hat: "none", head: { bTop: 0.92, bBot: 0.96, nTop: 2.1, nBot: 2.2, drift: 0.05 }, cloth: { top: "#2a8a5a", bottom: "#2a3448", bottomFrom: 0.84, collar: "v" } },
];

// ---------------- extras ----------------
/** jersey: a big number on the chest, a white collar trim and sleeve stripes */
export const jerseyEx = (S: CharSpec, num: number, trim = "#f4f2ec"): Ex => (g, P) => inBody(S, P, g, (cx, top, H, bw) => { const R = S.R;
  g.save(); g.font = `900 ${Math.round(0.95 * R)}px 'Arial Black', Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 0.09 * R; g.strokeStyle = OUTLINE; g.strokeText(String(num), cx + 0.04 * R, top + H * 0.42); g.fillStyle = trim; g.fillText(String(num), cx + 0.04 * R, top + H * 0.42);
  g.beginPath(); g.ellipse(cx, top + 0.05 * R, 0.36 * R, 0.13 * R, 0, 0, Math.PI); g.lineWidth = 0.08 * R; g.strokeStyle = trim; g.stroke(); g.restore(); void bw; });
/** referee: black collar + pocket, and a whistle on a lanyard (at the chest, or in the mouth: mouth 0..1) */
export const refEx = (S: CharSpec, mouth = 0): Ex => (g, P) => { const R = S.R, [hx, hy] = headAt(S, P); void hx;
  // everything starts BELOW the chin (v1 note: the collar V was painted over the face); the whistle hangs at the chest
  inBody(S, P, g, (cx, top, H, bw) => { const y0 = Math.max(top + 0.04 * R, hy + 0.98 * R * P.head.sy);
    g.fillStyle = "#1a1a1e"; g.beginPath(); g.moveTo(cx - 0.3 * R, y0); g.lineTo(cx, y0 + 0.26 * R); g.lineTo(cx + 0.3 * R, y0); g.lineTo(cx + 0.19 * R, y0); g.lineTo(cx, y0 + 0.13 * R); g.lineTo(cx - 0.19 * R, y0); g.closePath(); g.fill();
    g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(cx - bw * 0.36, top + H * 0.3, bw * 0.22, H * 0.18); g.strokeStyle = "#1a1a1e"; g.lineWidth = 0.03 * R; g.strokeRect(cx - bw * 0.36, top + H * 0.3, bw * 0.22, H * 0.18);
    if (mouth < 0.5) { const wy = Math.min(top + H * 0.62, y0 + 0.62 * R); g.strokeStyle = "#1a1a1e"; g.lineWidth = 0.035 * R; g.beginPath(); g.moveTo(cx - 0.24 * R, y0 + 0.01 * R); g.quadraticCurveTo(cx - 0.05 * R, wy - 0.02 * R, cx + 0.06 * R, wy); g.moveTo(cx + 0.24 * R, y0 + 0.01 * R); g.quadraticCurveTo(cx + 0.12 * R, wy - 0.06 * R, cx + 0.06 * R, wy); g.stroke(); whistle(g, cx + 0.06 * R, wy + 0.08 * R, R, 0.3); } });
  if (mouth >= 0.5) { const [x, y] = headAt(S, P); g.save(); g.translate(x + P.head.turn * 0.2 * R, y); g.rotate(P.head.rot); whistle(g, 0.12 * R, 0.5 * R, R, 0); g.strokeStyle = "#1a1a1e"; g.lineWidth = 0.035 * R; g.beginPath(); g.moveTo(-0.05 * R, 0.55 * R); g.quadraticCurveTo(-0.5 * R, 1.0 * R, -0.3 * R, 1.3 * R); g.stroke(); g.restore(); } };
const whistle = (g: CanvasRenderingContext2D, x: number, y: number, R: number, rot: number) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = "#d8dade"; g.beginPath(); g.roundRect(-0.05 * R, -0.07 * R, 0.34 * R, 0.13 * R, 0.04 * R); g.fill(); g.beginPath(); g.arc(0.24 * R, 0.02 * R, 0.12 * R, 0, 7); g.fill(); g.lineWidth = 0.03 * R; g.strokeStyle = OUTLINE; g.stroke();
  g.fillStyle = "#8a8c90"; g.beginPath(); g.arc(0.24 * R, 0.02 * R, 0.05 * R, 0, 7); g.fill(); g.restore(); };
/** mud splashed on clothes and face after being thrown into the mud (k 0..1) */
export const mudEx = (S: CharSpec, k: number, seed = 0): Ex => (g, P) => { if (k <= 0.01) return; inBody(S, P, g, (cx, top, H, bw) => { const R = S.R; g.fillStyle = `rgba(92,70,48,${0.85 * k})`;
  for (let i = 0; i < 9; i++) { const x = cx + (hash(seed + i * 3.1) - 0.5) * bw * 0.9, y = top + H * (0.35 + 0.65 * hash(seed + i * 5.3)), r = (0.08 + 0.12 * hash(seed + i)) * R; g.beginPath(); g.ellipse(x, y, r * 1.4, r, hash(i) * 3, 0, 7); g.fill(); } });
  const [x, y] = headAt(S, P), R = S.R; g.fillStyle = `rgba(92,70,48,${0.7 * k})`; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x + (hash(seed + i * 9) - 0.5) * 1.1 * R, y + (0.1 + 0.5 * hash(seed + i * 4)) * R, 0.12 * R, 0.07 * R, 0.4, 0, 7); g.fill(); } };
/** soaked by rain: hair flattened shine, drips off the chin (k 0..1) */
export const soakEx = (S: CharSpec, t: number, k = 1): Ex => (g, P) => { if (k <= 0.01) return; const [x, y] = headAt(S, P), R = S.R; g.fillStyle = `rgba(150,195,240,${0.85 * k})`;
  for (let i = 0; i < 4; i++) { const ph = (t * 1.6 + i * 0.25) % 1; g.beginPath(); g.ellipse(x + (i - 1.5) * 0.32 * R, y + (0.9 + ph * 0.9) * R, 0.05 * R, 0.08 * R, 0, 0, 7); g.fill(); }
  g.strokeStyle = `rgba(255,255,255,${0.5 * k})`; g.lineWidth = 0.05 * R; g.beginPath(); g.arc(x - 0.2 * R, y - 0.55 * R, 0.4 * R, 3.6, 4.6); g.stroke(); };
/** eyes shut (fainted): two short curved lines over the eyes, drawn on top */
export const faintEx = (S: CharSpec): Ex => (g, P) => { const [x, y] = headAt(S, P), R = S.R; g.save(); g.translate(x + P.head.turn * 0.16 * R, y); g.rotate(P.head.rot);
  for (const s of [-1, 1]) { g.fillStyle = SKIN; g.beginPath(); g.ellipse(s * 0.33 * R, -0.05 * R, 0.17 * R, 0.2 * R, 0, 0, 7); g.fill(); g.strokeStyle = OUTLINE; g.lineWidth = 0.05 * R; g.lineCap = "round"; g.beginPath(); g.arc(s * 0.33 * R, -0.12 * R, 0.13 * R, 0.3, Math.PI - 0.3); g.stroke(); }
  // swirl stars
  g.restore(); };
/** dizzy stars circling the head (k 0..1) */
export const dizzyEx = (S: CharSpec, t: number, k: number): Ex => (g, P) => { if (k <= 0.01) return; const [x, y] = headAt(S, P), R = S.R; g.save(); g.fillStyle = `rgba(255,220,80,${k})`; g.strokeStyle = OUTLINE; g.lineWidth = 0.025 * R;
  for (let i = 0; i < 3; i++) { const a = t * 4 + (i * Math.PI * 2) / 3, sx = x + Math.cos(a) * 0.9 * R, sy = y - 0.9 * R + Math.sin(a) * 0.22 * R; g.beginPath(); for (let j = 0; j < 10; j++) { const r = (j % 2 ? 0.06 : 0.15) * R, b = (j * Math.PI) / 5; g.lineTo(sx + Math.cos(b) * r, sy + Math.sin(b) * r); } g.closePath(); g.fill(); g.stroke(); } g.restore(); };
/** hand fanning near the face (Dodi in the heat): a dark mitten at the side of the head, swinging */
export const fanEx = (S: CharSpec, t: number, k: number, side = 1): Ex => (g, P) => { if (k <= 0.01) return; const [x, y] = headAt(S, P), R = S.R, a = Math.sin(t * 14) * 0.5; g.save(); g.translate(x + side * 1.15 * R, y + 0.3 * R); g.rotate(side * a); g.scale(k, k);
  g.beginPath(); g.ellipse(0, -0.2 * R, 0.17 * R, 0.3 * R, 0, 0, 7); g.fillStyle = "#191514"; g.fill(); g.restore(); };
/** heat haze: the face flushed red (k 0..1) */
export const flushEx = (S: CharSpec, k: number): Ex => (g, P) => { if (k <= 0.01) return; const [x, y] = headAt(S, P), R = S.R; for (const s of [-1, 1]) { const cx = x + P.head.turn * 0.16 * R + s * 0.45 * R, cy = y + 0.2 * R; const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 0.22 * R); gr.addColorStop(0, `rgba(235,90,90,${0.5 * k})`); gr.addColorStop(1, "rgba(235,90,90,0)"); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 0.22 * R, 0, 7); g.fill(); } };

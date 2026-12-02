// Cast of "Pilot Tukang Banting" in the toon2 card style. All faces are plain white; men and women are mixed; nobody
// sways while idle. Uniform parts (captain cap, tie, epaulettes, wings) and held things drawn into the card (a baby in a
// bundle, a coffee stain) are card "extras" (Ex), drawn on top of the character.
import { headCenter, OUTLINE, CharSpec, Pose } from "../../lib/toon2";

const SKIN = "#fbf9f6";
export type Ex = (g: CanvasRenderingContext2D, P: Pose) => void;
export const both = (...f: (Ex | undefined | false | null)[]): Ex => (g, P) => f.forEach((x) => x && x(g, P));
const inkL = (g: CanvasRenderingContext2D, w: number) => { g.lineWidth = w; g.strokeStyle = OUTLINE; g.lineJoin = "round"; g.stroke(); };
/** head centre on the card, with the body lean applied */
export const headAt = (S: CharSpec, P: Pose): [number, number] => {
  const [x, y] = headCenter(S, P), hipY = 975 - S.legLen + P.bob, c = Math.cos(P.body.lean), s = Math.sin(P.body.lean);
  return [P.x + (x - P.x) * c - (y - hipY) * s, hipY + (x - P.x) * s + (y - hipY) * c];
};
/** draw in the body's frame (the lean applied): f gets the body centre x, top y, height and width */
const inBody = (S: CharSpec, P: Pose, g: CanvasRenderingContext2D, f: (cx: number, top: number, H: number, bw: number) => void) => {
  const hipY = 975 - S.legLen + P.bob, H = S.bodyH * P.body.sy, bw = (S.bodyW * P.body.sx) / Math.sqrt(P.body.sy);
  g.save(); g.translate(P.x, hipY); g.rotate(P.body.lean); g.translate(-P.x, -hipY); f(P.x, hipY - H, H, bw); g.restore();
};

// ---------------- the pilots ----------------
/** Kapten Hartono: the "tukang banting". A veteran with thousands of flight hours: grey hair, a grey handlebar
 *  moustache, a broad belly. His face stays flat all film. */
export const HARTO: CharSpec = {
  R: 98, bodyW: 234, bodyH: 264, legLen: 312, skin: SKIN, hair: { color: "#a19c95", style: "short" }, moustache: "handlebar", moustacheColor: "#8e8880", hat: "none",
  head: { bTop: 1.0, bBot: 0.92, nTop: 2.5, nBot: 2.6, drift: 0.04 },
  cloth: { top: "#f6f6f2", bottom: "#1e2a4a", bottomFrom: 0.84, collar: "v", buttons: 0 },
};
/** Bayu: "landing mentega". A young captain: slim, black fringe, no moustache, a big confident smile. He is the one
 *  who warns Pak Hartono. */
export const BAYU: CharSpec = {
  R: 92, bodyW: 190, bodyH: 248, legLen: 342, skin: SKIN, hair: { color: "#14100e", style: "fringe" }, hat: "none",
  head: { bTop: 0.92, bBot: 0.96, nTop: 2.1, nBot: 2.2, drift: 0.03 },
  cloth: { top: "#f6f6f2", bottom: "#1e2a4a", bottomFrom: 0.84, collar: "v", buttons: 0 },
};
/** Nadia: first officer (co-pilot) beside Pak Hartono; young, nervous. */
export const NADIA: CharSpec = {
  R: 92, bodyW: 192, bodyH: 246, legLen: 330, skin: SKIN, hair: { color: "#1c1410", style: "bun" }, hat: "none", lashes: true,
  head: { bTop: 0.9, bBot: 0.98, nTop: 2.0, nBot: 2.0, drift: -0.05 },
  cloth: { top: "#f6f6f2", bottom: "#1e2a4a", bottomFrom: 0.84, collar: "v", buttons: 0 },
};
/** Bu Ratna: Director of Flight Operations at Pak Hartono's airline (his boss). Short dark hair with grey at the
 *  sides, a charcoal blazer over a white blouse; strict. */
export const BOS: CharSpec = {
  R: 95, bodyW: 214, bodyH: 256, legLen: 318, skin: SKIN, hair: { color: "#3e3834", style: "short" }, hat: "none", lashes: true,
  head: { bTop: 0.94, bBot: 0.96, nTop: 2.2, nBot: 2.1, drift: -0.04 },
  cloth: { top: "#2e323c", bottom: "#262a34", bottomFrom: 0.86, collar: "v", buttons: 2 },
};
/** a white blouse showing in the V of a blazer */
export const blouseEx = (S: CharSpec): Ex => (g, P) => inBody(S, P, g, (cx, top, H, bw) => { const tw = bw * 0.84;
  g.beginPath(); g.moveTo(cx - tw * 0.17, top + 2); g.lineTo(cx, top + H * 0.16); g.lineTo(cx + tw * 0.17, top + 2); g.closePath(); g.fillStyle = "#f4f2ee"; g.fill(); inkL(g, 0.03 * S.R);
  g.beginPath(); g.moveTo(cx - tw * 0.07, top + 2); g.lineTo(cx, top + H * 0.07); g.lineTo(cx + tw * 0.07, top + 2); inkL(g, 0.022 * S.R); });
/** check-in agent: navy uniform, a red-and-white scarf, hair in a bun */
export const STAFF: CharSpec = {
  R: 93, bodyW: 196, bodyH: 250, legLen: 318, skin: SKIN, hair: { color: "#2a1c16", style: "bun" }, hat: "none", lashes: true,
  head: { bTop: 0.9, bBot: 0.98, nTop: 2.1, nBot: 2.0, drift: -0.08 },
  cloth: { top: "#1c3a7a", bottom: "#1a2a5a", bottomFrom: 0.84, collar: "v", buttons: 2 },
};

// ---------------- passengers ----------------
/** Mas Kopi: the man whose coffee jumps; light blue shirt */
export const P_KOPI: CharSpec = { R: 96, bodyW: 212, bodyH: 250, legLen: 330, skin: SKIN, hair: { color: "#1a1410", style: "short" }, hat: "none", head: { bTop: 0.96, bBot: 0.94, nTop: 2.3, nBot: 2.2, drift: 0.02 }, cloth: { top: "#9cc4e8", bottom: "#3a3f4a", bottomFrom: 0.86, collar: "v", buttons: 3 } };
/** Bu Rina: mother with the baby; plum blouse, long hair */
export const P_IBU: CharSpec = { R: 94, bodyW: 206, bodyH: 252, legLen: 312, skin: SKIN, hair: { color: "#241a16", style: "long" }, hat: "none", lashes: true, head: { bTop: 0.92, bBot: 0.98, nTop: 2.1, nBot: 2.0, drift: -0.06 }, cloth: { top: "#8a3a6a", pattern: "knit", bottom: "#4a2a40", bottomFrom: 0.86, collar: "round" } };
/** Pak Darto: the swearing man; batik shirt, moustache */
export const P_BAPAK: CharSpec = { R: 99, bodyW: 240, bodyH: 262, legLen: 306, skin: SKIN, hair: { color: "#2a2422", style: "short" }, moustache: "handlebar", moustacheColor: "#2a2220", hat: "none", head: { bTop: 1.0, bBot: 0.9, nTop: 2.6, nBot: 2.6, drift: 0.06 }, cloth: { top: "#8a5a2a", pattern: "batik", patternCol: "#e0b060", bottom: "#2e2a28", bottomFrom: 0.86, collar: "v", buttons: 3 } };
/** Mbak Tiara: films the butter landing; orange top, fringe */
export const P_CEWEK: CharSpec = { R: 93, bodyW: 194, bodyH: 244, legLen: 330, skin: SKIN, hair: { color: "#2a1a14", style: "fringe" }, hat: "none", lashes: true, head: { bTop: 0.9, bBot: 0.98, nTop: 2.0, nBot: 2.1, drift: -0.04 }, cloth: { top: "#e8783a", pattern: "stripe", patternCol: "#d06a30", bottom: "#2a3a5a", bottomFrom: 0.8, collar: "round" } };
/** Pak Harun: an old man in a grey cardigan */
export const P_KAKEK: CharSpec = { R: 95, bodyW: 206, bodyH: 248, legLen: 316, skin: SKIN, hair: { color: "#b8b4ae", style: "short" }, hat: "none", head: { bTop: 0.96, bBot: 0.92, nTop: 2.2, nBot: 2.0, drift: 0.05 }, cloth: { top: "#7a7e86", pattern: "knit", bottom: "#4a4a4e", bottomFrom: 0.86, collar: "v", buttons: 3 } };
/** Mas Dika: young man in a green hoodie and cap */
export const P_MAS: CharSpec = { R: 95, bodyW: 210, bodyH: 246, legLen: 336, skin: SKIN, hair: { color: "#14100e", style: "fringe" }, hat: "cap", hatColor: "#2a2a30", head: { bTop: 0.94, bBot: 0.96, nTop: 2.2, nBot: 2.3, drift: 0.03 }, cloth: { top: "#3a7a5a", pattern: "knit", bottom: "#2a2e38", bottomFrom: 0.8, collar: "round" } };
/** Bu Wati: a woman with a teal blouse and her hair in a bun */
export const P_TANTE: CharSpec = { R: 95, bodyW: 216, bodyH: 252, legLen: 306, skin: SKIN, hair: { color: "#3a2a24", style: "bun" }, hat: "none", lashes: true, head: { bTop: 0.92, bBot: 0.98, nTop: 2.1, nBot: 1.95, drift: -0.1 }, cloth: { top: "#2a8a8a", pattern: "knit", bottom: "#2a3a4a", bottomFrom: 0.86, collar: "round" } };
/** the extra passengers filling the far rows: plain shirts in many colours */
export const EXTRA: CharSpec[] = [
  ["#c84a4a", "short", "#1a1410", false], ["#e8d070", "bun", "#2a1c16", true], ["#5a6a9a", "fringe", "#14100e", false], ["#e8e4dc", "long", "#3a2a20", true], ["#4a8a4a", "short", "#2a2420", false], ["#d88aa0", "bun", "#1c1410", true],
  ["#8a6a4a", "short", "#a8a4a0", false], ["#3a5a8a", "long", "#1a1410", true],
].map(([top, hair, hc, f], i) => ({ R: 93 + (i % 3) * 2, bodyW: 200 + (i % 4) * 8, bodyH: 246 + (i % 3) * 6, legLen: 310 + (i % 4) * 8, skin: SKIN, hair: { color: hc as string, style: hair as "short" }, hat: "none" as const, lashes: f as boolean,
  head: { bTop: 0.9 + (i % 3) * 0.04, bBot: 0.92 + (i % 2) * 0.05, nTop: 2.1 + (i % 4) * 0.15, nBot: 2.0 + (i % 3) * 0.2, drift: ((i % 5) - 2) * 0.03 }, cloth: { top: top as string, bottom: "#2e3440", bottomFrom: 0.86, collar: (i % 2 ? "round" : "v") as "round" } }));

// ---------------- uniform extras ----------------
/** the captain's cap: white crown, black band with a gold badge, a shiny black visor (follows the head and hat offsets) */
export const capEx = (S: CharSpec, gold = "#e0b040"): Ex => (g, P) => {
  const [x, y] = headAt(S, P), R = S.R; g.save(); g.translate(x + P.hat.dx + P.head.turn * 0.1 * R, y + P.hat.dy); g.rotate(P.head.rot * 0.9 + P.hat.rot); g.scale(1, P.hat.sy);
  const base = -0.5 * R;
  // crown: a wide flattened oval seen a little from the front
  g.beginPath(); g.moveTo(-0.92 * R, base - 0.06 * R); g.bezierCurveTo(-1.18 * R, base - 0.5 * R, -0.6 * R, base - 0.72 * R, 0, base - 0.74 * R); g.bezierCurveTo(0.6 * R, base - 0.72 * R, 1.18 * R, base - 0.5 * R, 0.92 * R, base - 0.06 * R); g.closePath();
  g.fillStyle = "#fbfbf8"; g.fill(); g.save(); g.clip(); const sh = g.createLinearGradient(0, base - 0.74 * R, 0, base); sh.addColorStop(0, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(60,50,80,0.25)"); g.fillStyle = sh; g.fillRect(-1.3 * R, base - 0.8 * R, 2.6 * R, 0.8 * R); g.restore(); inkL(g, 0.06 * R);
  // band
  g.beginPath(); g.moveTo(-0.84 * R, base - 0.2 * R); g.quadraticCurveTo(0, base - 0.12 * R, 0.84 * R, base - 0.2 * R); g.lineTo(0.8 * R, base + 0.06 * R); g.quadraticCurveTo(0, base + 0.14 * R, -0.8 * R, base + 0.06 * R); g.closePath(); g.fillStyle = "#1a1a22"; g.fill(); inkL(g, 0.045 * R);
  g.strokeStyle = gold; g.lineWidth = 0.04 * R; g.beginPath(); g.moveTo(-0.6 * R, base + 0.02 * R); g.quadraticCurveTo(0, base + 0.1 * R, 0.6 * R, base + 0.02 * R); g.stroke(); // gold cord
  // badge: a little gold wing + circle
  g.fillStyle = gold; g.beginPath(); g.arc(0, base - 0.2 * R, 0.13 * R, 0, Math.PI * 2); g.fill(); g.lineWidth = 0.025 * R; g.strokeStyle = "#7a5a10"; g.stroke();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.1 * R, base - 0.22 * R); g.quadraticCurveTo(s * 0.34 * R, base - 0.34 * R, s * 0.42 * R, base - 0.26 * R); g.quadraticCurveTo(s * 0.3 * R, base - 0.18 * R, s * 0.1 * R, base - 0.14 * R); g.closePath(); g.fill(); }
  // visor
  g.beginPath(); g.moveTo(-0.78 * R, base + 0.05 * R); g.quadraticCurveTo(0, base + 0.36 * R, 0.78 * R, base + 0.05 * R); g.quadraticCurveTo(0, base + 0.16 * R, -0.78 * R, base + 0.05 * R); g.closePath();
  const vg = g.createLinearGradient(0, base, 0, base + 0.3 * R); vg.addColorStop(0, "#3a3a44"); vg.addColorStop(1, "#0e0e12"); g.fillStyle = vg; g.fill(); inkL(g, 0.04 * R);
  g.strokeStyle = "rgba(255,255,255,0.45)"; g.lineWidth = 0.03 * R; g.beginPath(); g.moveTo(-0.4 * R, base + 0.13 * R); g.quadraticCurveTo(0, base + 0.22 * R, 0.25 * R, base + 0.16 * R); g.stroke();
  g.restore();
};
/** shirt details of a pilot: a collar and a black tie knotted at the NECK (just under the chin), epaulettes lying on
 *  the SHOULDERS (4 gold stripes = captain, 3 = first officer), gold wings on the chest. The head covers the top of the
 *  body down to about 0.2 R, so everything starts below that line. */
export const uniformEx = (S: CharSpec, stripes = 4, tie = true): Ex => (g, P) => inBody(S, P, g, (cx, top, H, bw) => {
  const tw = bw * 0.84, R = S.R, nx = cx + P.body.bend * 0.02, ny = top + 0.2 * R; // neck: where the chin ends
  // collar: two white points either side of the knot
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(nx + s * 0.02 * R, ny - 0.02 * R); g.lineTo(nx + s * 0.2 * R, ny - 0.05 * R); g.lineTo(nx + s * 0.11 * R, ny + 0.16 * R); g.closePath(); g.fillStyle = "#ffffff"; g.fill(); inkL(g, 0.025 * R); }
  if (tie) { g.beginPath(); g.moveTo(nx - 0.06 * R, ny); g.lineTo(nx + 0.06 * R, ny); g.lineTo(nx + 0.045 * R, ny + 0.1 * R); g.lineTo(nx - 0.045 * R, ny + 0.1 * R); g.closePath(); g.fillStyle = "#1c1e28"; g.fill(); inkL(g, 0.025 * R); // knot
    g.beginPath(); g.moveTo(nx - 0.04 * R, ny + 0.1 * R); g.lineTo(nx + 0.04 * R, ny + 0.1 * R); g.lineTo(nx + 0.1 * R, top + H * 0.58); g.lineTo(nx, top + H * 0.66); g.lineTo(nx - 0.1 * R, top + H * 0.58); g.closePath(); g.fillStyle = "#14161e"; g.fill(); inkL(g, 0.03 * R);
    g.fillStyle = "#c8a040"; g.fillRect(nx - 0.08 * R, top + H * 0.4, 0.16 * R, 0.03 * R); } // tie bar
  // epaulettes: flat straps along the top of each shoulder, from beside the neck out to the shoulder edge
  for (const s of [-1, 1]) { const ex = cx + s * tw * 0.36 + P.body.bend * 0.16, ey = top + H * 0.115; g.save(); g.translate(ex, ey); g.rotate(s * 0.32);
    g.beginPath(); g.roundRect(-0.17 * R, -0.05 * R, 0.34 * R, 0.1 * R, 0.03 * R); g.fillStyle = "#14161e"; g.fill(); inkL(g, 0.02 * R);
    g.fillStyle = "#e0b040"; for (let k = 0; k < stripes; k++) g.fillRect(s * (0.11 * R - k * 0.065 * R) - 0.015 * R, -0.035 * R, 0.03 * R, 0.07 * R);
    g.fillStyle = "#c8c8c8"; g.beginPath(); g.arc(-s * 0.13 * R, 0, 0.018 * R, 0, 7); g.fill(); g.restore(); } // button at the neck end
  const wx = cx - tw * 0.22, wy = top + H * 0.3; g.fillStyle = "#e0b040"; g.beginPath(); g.ellipse(wx, wy, 0.05 * R, 0.04 * R, 0, 0, 7); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(wx + s * 0.04 * R, wy - 0.02 * R); g.lineTo(wx + s * 0.22 * R, wy - 0.045 * R); g.lineTo(wx + s * 0.04 * R, wy + 0.025 * R); g.closePath(); g.fill(); }
  g.beginPath(); g.moveTo(cx - tw * 0.12, top + H * 0.5); g.lineTo(cx - tw * 0.12, top + H * 0.82); g.strokeStyle = "rgba(43,26,38,0.25)"; g.lineWidth = 2; g.stroke(); // shirt placket
});
/** anger rising: the face goes red from the chin up (multiply, so the ink stays dark); k 0..1 */
export const flushEx = (S: CharSpec, k: number): Ex => (g, P) => { if (k <= 0.01) return; const [x, y] = headAt(S, P), R = S.R * Math.max(P.head.sx, 0.6), Ry = S.R * Math.max(P.head.sy, 0.6);
  g.save(); g.beginPath(); g.ellipse(x + P.head.dx * 0, y, R * 1.0, Ry * 1.0, P.head.rot, 0, 7); g.clip(); g.globalCompositeOperation = "multiply";
  const gr = g.createLinearGradient(0, y + Ry, 0, y - Ry); gr.addColorStop(0, `rgba(235,60,50,${0.85 * k})`); gr.addColorStop(Math.min(0.95, 0.25 + 0.55 * k), `rgba(240,90,80,${0.55 * k})`); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(x - 2 * R, y - 2 * Ry, 4 * R, 4 * Ry); g.restore();
  g.save(); g.fillStyle = `rgba(230,40,40,${0.35 * k})`; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 0.5 * R, y + 0.25 * Ry, 0.17 * R, 0.1 * R, 0, 0, 7); g.fill(); } g.restore(); };
/** confusion: one or two question marks bobbing above the head */
export const confusedEx = (S: CharSpec, t: number, k = 1, seed = 0): Ex => (g, P) => { if (k <= 0.01) return; const [x, y] = headAt(S, P), R = S.R;
  g.save(); g.font = `bold ${(0.62 * R) | 0}px Arial, sans-serif`; g.textAlign = "center"; g.lineJoin = "round";
  const n = seed % 2 ? 2 : 1; for (let i = 0; i < n; i++) { const bx = x + (i ? -0.55 : 0.5) * R, by = y - 1.15 * R - 0.06 * R * Math.sin(t * 5 + i * 2 + seed), sc = Math.min(1, k * 1.6) * (i ? 0.75 : 1);
    g.save(); g.translate(bx, by); g.rotate((i ? -0.25 : 0.2) + 0.08 * Math.sin(t * 3 + seed)); g.scale(sc, sc); g.lineWidth = 0.09 * R; g.strokeStyle = OUTLINE; g.strokeText("?", 0, 0); g.fillStyle = "#ffffff"; g.fillText("?", 0, 0); g.restore(); }
  g.restore(); };
/** gold cuff stripes + a pocket square on the boss's blazer, and his reading glasses */
export const bosEx = (S: CharSpec): Ex => (g, P) => { inBody(S, P, g, (cx, top, H, bw) => { const R = S.R, tw = bw * 0.84;
  g.beginPath(); g.moveTo(cx - 0.1 * R, top + 2); g.lineTo(cx, top + H * 0.2); g.lineTo(cx + 0.1 * R, top + 2); g.closePath(); g.fillStyle = "#f4f4f0"; g.fill(); // shirt V
  g.beginPath(); g.moveTo(cx - 0.05 * R, top + 4); g.lineTo(cx + 0.05 * R, top + 4); g.lineTo(cx + 0.06 * R, top + H * 0.19); g.lineTo(cx - 0.06 * R, top + H * 0.19); g.closePath(); g.fillStyle = "#8a1a2a"; g.fill(); // tie
  g.fillStyle = "#f4f4f0"; g.beginPath(); g.moveTo(cx + tw * 0.2, top + H * 0.3); g.lineTo(cx + tw * 0.34, top + H * 0.3); g.lineTo(cx + tw * 0.3, top + H * 0.24); g.closePath(); g.fill();
  g.fillStyle = "#e0b040"; g.fillRect(cx - tw * 0.38, top + H * 0.26, 0.16 * R, 0.03 * R); });
  const [x, y] = headAt(S, P), R = S.R; g.save(); g.translate(x + P.head.turn * 0.2 * R, y + 0.02 * R); g.rotate(P.head.rot); g.strokeStyle = "#2a2226"; g.lineWidth = 0.045 * R;
  for (const s of [-1, 1]) { g.beginPath(); g.roundRect(s * 0.36 * R - 0.2 * R, -0.13 * R, 0.4 * R, 0.26 * R, 0.08 * R); g.stroke(); } g.beginPath(); g.moveTo(-0.16 * R, -0.04 * R); g.lineTo(0.16 * R, -0.04 * R); g.stroke(); g.restore(); };
/** the agent's knotted scarf */
export const scarfEx = (S: CharSpec): Ex => (g, P) => inBody(S, P, g, (cx, top) => { const R = S.R;
  for (const [c, dx] of [["#d82a2a", -1], ["#f4f4f0", 1]] as [string, number][]) { g.beginPath(); g.moveTo(cx, top + 0.05 * R); g.quadraticCurveTo(cx + dx * 0.28 * R, top + 0.1 * R, cx + dx * 0.2 * R, top + 0.48 * R); g.lineTo(cx + dx * 0.04 * R, top + 0.44 * R); g.closePath(); g.fillStyle = c; g.fill(); inkL(g, 0.025 * R); }
  g.beginPath(); g.ellipse(cx, top + 0.08 * R, 0.1 * R, 0.08 * R, 0, 0, 7); g.fillStyle = "#d82a2a"; g.fill(); inkL(g, 0.025 * R); });
/** a brown coffee stain spreading on the chest; k 0..1 */
export const stainEx = (S: CharSpec, k: number): Ex => (g, P) => { if (k <= 0.01) return; inBody(S, P, g, (cx, top, H) => { const R = S.R, sx = cx + 0.12 * R, sy = top + H * 0.32;
  g.save(); g.fillStyle = "rgba(110,60,24,0.82)"; g.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, r = (0.22 + 0.08 * Math.sin(a * 4 + 1) + 0.05 * Math.sin(a * 7)) * R * k; const px = sx + Math.cos(a) * r, py = sy + Math.sin(a) * r * 1.1; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); g.fill();
  for (let d = 0; d < 3; d++) { const dx = sx + (d - 1) * 0.12 * R, l = (0.2 + d * 0.08) * R * k; g.beginPath(); g.moveTo(dx - 0.03 * R, sy); g.lineTo(dx - 0.025 * R, sy + l); g.arc(dx, sy + l, 0.028 * R, Math.PI, 0, true); g.lineTo(dx + 0.03 * R, sy); g.fill(); } g.restore(); }); };
/** a baby in a blanket bundle held at the chest (arms in "hug"); cry 0..1 opens the mouth and squeezes the eyes */
export const babyEx = (S: CharSpec, cry: number, t: number): Ex => (g, P) => inBody(S, P, g, (cx, top, H) => {
  const R = S.R, bx = cx + 0.05 * R, by = top + H * 0.42, r = 0.42 * R, wob = cry > 0.1 ? Math.sin(t * 22) * 0.04 * R : 0;
  g.beginPath(); g.ellipse(bx, by + 0.18 * R, r * 1.3, r * 0.95, -0.2, 0, Math.PI * 2); g.fillStyle = "#f2d8a8"; g.fill(); inkL(g, 0.04 * R); // blanket
  g.strokeStyle = "rgba(160,120,70,0.4)"; g.lineWidth = 0.03 * R; g.beginPath(); g.moveTo(bx - r, by + 0.3 * R); g.quadraticCurveTo(bx, by + 0.05 * R, bx + r * 1.1, by + 0.35 * R); g.stroke();
  const hx = bx - 0.18 * R + wob, hy = by - 0.12 * R; g.beginPath(); g.ellipse(hx, hy, 0.3 * R, 0.27 * R, 0, 0, Math.PI * 2); g.fillStyle = SKIN; g.fill(); inkL(g, 0.04 * R);
  g.beginPath(); g.arc(hx + 0.02 * R, hy - 0.26 * R, 0.07 * R, Math.PI * 1.1, Math.PI * 1.9); inkL(g, 0.03 * R); // curl
  if (cry > 0.1) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(hx + s * 0.16 * R, hy - 0.05 * R); g.lineTo(hx + s * 0.06 * R, hy - 0.02 * R); g.lineTo(hx + s * 0.16 * R, hy + 0.01 * R); inkL(g, 0.03 * R); }
    g.beginPath(); g.ellipse(hx, hy + 0.12 * R, 0.1 * R, 0.08 * R * (0.7 + 0.3 * Math.abs(Math.sin(t * 9))), 0, 0, Math.PI * 2); g.fillStyle = "#5a1a24"; g.fill(); inkL(g, 0.025 * R);
    g.fillStyle = "rgba(120,190,255,0.85)"; for (const s of [-1, 1]) { const d = ((t * 1.6 + (s > 0 ? 0.5 : 0)) % 1) * 0.3 * R; g.beginPath(); g.ellipse(hx + s * 0.2 * R, hy + 0.02 * R + d, 0.03 * R, 0.05 * R, 0, 0, 7); g.fill(); } }
  else { for (const s of [-1, 1]) { g.beginPath(); g.arc(hx + s * 0.1 * R, hy - 0.02 * R, 0.05 * R, Math.PI * 0.1, Math.PI * 0.9); inkL(g, 0.025 * R); } g.beginPath(); g.arc(hx, hy + 0.1 * R, 0.04 * R, 0, Math.PI); inkL(g, 0.02 * R); }
});
/** a wool blanket over the shoulders (rescued passengers in the rain) */
export const blanketEx = (S: CharSpec, col = "#c8a050"): Ex => (g, P) => inBody(S, P, g, (cx, top, H, bw) => { const R = S.R;
  g.beginPath(); g.moveTo(cx - bw * 0.55, top + H * 0.75); g.quadraticCurveTo(cx - bw * 0.62, top - 0.05 * R, cx, top - 0.08 * R); g.quadraticCurveTo(cx + bw * 0.62, top - 0.05 * R, cx + bw * 0.55, top + H * 0.75); g.lineTo(cx + bw * 0.3, top + H * 0.78); g.lineTo(cx, top + H * 0.2); g.lineTo(cx - bw * 0.3, top + H * 0.78); g.closePath();
  g.fillStyle = col; g.fill(); g.save(); g.clip(); g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 6; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(cx - bw, top + k * 40); g.lineTo(cx + bw, top + k * 40 + 20); g.stroke(); } g.restore(); inkL(g, 0.04 * R); });
/** wet hair strands / rain drops on the face */
export const wetEx = (S: CharSpec, t: number): Ex => (g, P) => { const [x, y] = headAt(S, P), R = S.R; g.fillStyle = "rgba(140,190,240,0.8)"; for (let i = 0; i < 4; i++) { const d = ((t * 0.7 + i * 0.27) % 1) * 0.5 * R; g.beginPath(); g.ellipse(x + (i - 1.5) * 0.3 * R, y - 0.3 * R + d, 0.025 * R, 0.045 * R, 0, 0, 7); g.fill(); } };

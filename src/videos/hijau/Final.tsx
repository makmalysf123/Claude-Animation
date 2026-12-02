// The 2D layer of "Baju Operasi Hijau" over the rendered 3D film (public/hijau/render/film.mp4): captions, the name
// plate, the year stamps, the red-sensitivity meter, the green afterimage blob, the "try it yourself" red screen,
// soft glare flashes and the loop back to frame 0. Screen-space graphics live here (crisp, not tone-mapped).
// Captions: 1-2 words, white with a thick dark outline, the spoken word turns yellow (colour words take their colour).
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, staticFile, useCurrentFrame, interpolate } from "remotion";
import WORDS from "./words.json";
import { HIJAU_FRAMES, T } from "./Film";

type W = { w: string; s: number; e: number; brk?: boolean };
export const HIJAU_FINAL_FRAMES = HIJAU_FRAMES;
const FONT = "'Avenir Next', 'Arial Black', 'Helvetica Neue', Arial, sans-serif";
const MAXC = 15;
const cl = (x: number) => Math.max(0, Math.min(1, x));
const ramp = (t: number, a: number, b: number) => cl((t - a) / (b - a));
const sm = (x: number) => x * x * (3 - 2 * x);

const chunks: { words: W[]; s: number; e: number }[] = [];
{
  let cur: W[] = [];
  const flush = () => { if (cur.length) chunks.push({ words: cur, s: cur[0].s, e: cur[cur.length - 1].e }); cur = []; };
  for (const w of WORDS as W[]) {
    const len = cur.map((x) => x.w).join(" ").length + w.w.length + 1;
    if (cur.length && (len > MAXC || cur.length >= 2)) flush();
    cur.push(w);
    if (w.brk || /[.,?!]$/.test(w.w)) flush();
  }
  flush();
  for (let i = 0; i < chunks.length; i++) { const nx = chunks[i + 1]; chunks[i].e = nx && nx.s - chunks[i].e < 0.7 ? nx.s : chunks[i].e + 0.35; }
}
const clean = (w: string) => w.replace(/\.\.\./g, "…");
const wordCol = (w: string) => { const k = w.toLowerCase().replace(/[^a-z]/g, ""); return k.startsWith("hijau") ? "#5BE37D" : k === "merah" ? "#FF6060" : k.startsWith("biru") ? "#62B8FF" : "#FFD63A"; };
/** captions sit low (1350, under the faces); these spans move them (by the chunk's start, so a chunk never jumps):
 *  Sherman's intro (the name plate is low) + eye rub, the paint-can close-up (the label), his big close-up under the
 *  meter, the glare shots, the near nurse entering the 2026 shot, and the last push-in (the face fills the frame) */
export const CAP_POS: [number, number, number][] = [[T.c1, T.c3, 330], [T.d1, T.d1 + 46 / 30, 330], [T.f2, T.f3, 520], [T.g1, T.h1, 330],
  [77.7, T.i2, 330], [T.i4, T.end + 1, 240]];
const capTop = (s: number) => CAP_POS.find(([a, b]) => s >= a && s < b)?.[2] ?? 1350;

const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = chunks.find((k) => t >= k.s && t < k.e);
  if (!c || (t >= T.h1 && t < cut(70.8))) return null; // the red screen carries its own words
  const pop = interpolate(t - c.s, [0, 0.08, 0.16], [0.86, 1.06, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: capTop(c.s), display: "flex", justifyContent: "center", flexWrap: "wrap", columnGap: 22, transform: `scale(${pop})`, transformOrigin: "50% 50%" }}>
      {c.words.map((w, i) => { const on = t >= w.s - 0.03 && (t < w.e + 0.02 || i === c.words.length - 1), hl = on && !(t >= w.e && i < c.words.length - 1), col = wordCol(w.w), key = col !== "#FFD63A";
        return <span key={i} style={{ fontFamily: FONT, fontWeight: 900, fontSize: 96, lineHeight: 1.1, letterSpacing: 0.5, color: hl || (key && t >= w.s) ? col : "#FFFFFF", WebkitTextStroke: "15px #121212", paintOrder: "stroke fill",
          textShadow: "0 7px 0 rgba(0,0,0,0.55), 0 10px 22px rgba(0,0,0,0.35)" }}>{clean(w.w)}</span>; })}
    </div>
  );
};
const cut = (t: number) => Math.round(t * 30) / 30;

/** a small tag that slides in from the left: year stamps and the name plate */
const Tag: React.FC<{ t: number; a: number; b: number; top: number; line1: string; line2?: string; col?: string }> = ({ t, a, b, top, line1, line2, col = "#FFD63A" }) => {
  const k = sm(ramp(t, a, a + 0.35)) * (1 - sm(ramp(t, b - 0.3, b))); if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 64, top, transform: `translateX(${(1 - k) * -80}px)`, opacity: k, fontFamily: FONT }}>
      <div style={{ display: "inline-block", background: "#151515", color: col, fontWeight: 900, fontSize: 58, padding: "10px 26px 8px", borderRadius: 14, boxShadow: "0 8px 0 rgba(0,0,0,0.35)" }}>{line1}</div>
      {line2 && <div style={{ marginTop: 10, display: "inline-block", background: "#FFFFFF", color: "#151515", fontWeight: 800, fontSize: 40, padding: "8px 22px 6px", borderRadius: 12, boxShadow: "0 6px 0 rgba(0,0,0,0.3)" }}>{line2}</div>}
    </div>
  );
};

/** "how sensitive the eye still is to red": drains while he stares */
const Meter: React.FC<{ t: number }> = ({ t }) => {
  const a = T.f2 + 0.3, b = T.f3 + 0.2, k = sm(ramp(t, a, a + 0.3)) * (1 - sm(ramp(t, b - 0.3, b))); if (k <= 0) return null;
  const v = 1 - 0.72 * sm(ramp(t, 49.72, 52.6)), shake = t > 51.2 && t < 52.6 ? Math.sin(t * 60) * 3 : 0;
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top: 300, opacity: k, transform: `translateY(${(1 - k) * -40}px) translateX(${shake}px)`, fontFamily: FONT }}>
      <div style={{ color: "#fff", fontWeight: 900, fontSize: 44, WebkitTextStroke: "9px #121212", paintOrder: "stroke fill", marginBottom: 14, textAlign: "center" }}>KEPEKAAN MATA KE MERAH</div>
      <div style={{ height: 58, background: "#151515", borderRadius: 30, padding: 8, boxShadow: "0 8px 0 rgba(0,0,0,0.35)" }}>
        <div style={{ width: `${v * 100}%`, height: "100%", borderRadius: 22, background: "linear-gradient(#ff7a6a, #d92e2e)" }} />
      </div>
      <div style={{ color: "#fff", fontWeight: 900, fontSize: 40, WebkitTextStroke: "8px #121212", paintOrder: "stroke fill", marginTop: 10, textAlign: "right" }}>{Math.round(v * 100)}%</div>
    </div>
  );
};

/** the afterimage: a soft blue-green patch fixed on the screen (it is in the eye, so it does not move with the view) */
const Blob: React.FC<{ k: number; w?: number; h?: number; y?: number }> = ({ k, w = 470, h = 330, y = 960 }) => (k <= 0.005 ? null :
  <div style={{ position: "absolute", left: 540 - w / 2, top: y - h / 2, width: w, height: h, borderRadius: "50%", opacity: k, mixBlendMode: "multiply", filter: "blur(26px)",
    background: "radial-gradient(ellipse at 50% 50%, #3fd6b0 0%, #5fe0c0 45%, rgba(120,230,210,0) 72%)" }} />);

/** "Coba sendiri": stare at the white dot on red for half a minute */
const RedScreen: React.FC<{ t: number }> = ({ t }) => {
  const a = T.h1, b = cut(70.8); if (t < a || t >= b) return null; const u = t - a, ring = ramp(t, 68.93, b);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 46%, #f0352d 0%, #d0201c 70%, #b01818 100%)", fontFamily: FONT }}>
      <div style={{ position: "absolute", top: 330, width: "100%", textAlign: "center", color: "#fff", fontWeight: 900, fontSize: 112, WebkitTextStroke: "16px #2a0a0a", paintOrder: "stroke fill", transform: `scale(${interpolate(u, [0, 0.1, 0.2], [0.8, 1.08, 1], { extrapolateRight: "clamp" })})` }}>COBA SENDIRI</div>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <circle cx={540} cy={890} r={150} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth={16} />
        <circle cx={540} cy={890} r={150} fill="none" stroke="#fff" strokeWidth={16} strokeLinecap="round" strokeDasharray={`${2 * Math.PI * 150 * ring} 2000`} transform="rotate(-90 540 890)" />
        <circle cx={540} cy={890} r={14} fill="#fff" />
      </svg>
      <div style={{ position: "absolute", top: 1100, width: "100%", textAlign: "center", color: "#fff", fontWeight: 900, fontSize: 64, WebkitTextStroke: "11px #2a0a0a", paintOrder: "stroke fill", opacity: ramp(t, 68.93, 69.1) }}>tatap titiknya · 30 detik</div>
    </AbsoluteFill>
  );
};
/** after the red: a dot on the white wall and the afterimage showing up */
const LookHere: React.FC<{ t: number }> = ({ t }) => {
  const a = cut(70.8), b = T.i1; if (t < a || t >= b) return null; const k = 1 - sm(ramp(t, b - 0.25, b));
  return (<>
    <Blob k={0.55 * sm(ramp(t, 71.3, 71.9)) * k} y={890} w={420} h={420} />
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: k }}><circle cx={540} cy={890} r={14} fill="#151515" /></svg>
    <div style={{ position: "absolute", top: 1100, width: "100%", textAlign: "center", fontFamily: FONT, color: "#fff", fontWeight: 900, fontSize: 80, WebkitTextStroke: "13px #121212", paintOrder: "stroke fill", opacity: k * ramp(t, a, a + 0.12) }}>LIHAT SINI</div>
  </>);
};
/** a year counter: 1914 -> 2026 */
const Years: React.FC<{ t: number }> = ({ t }) => {
  const a = T.i1, k = sm(ramp(t, a, a + 0.25)) * (1 - sm(ramp(t, 75.6, 76.0))); if (k <= 0) return null; const y = Math.round(1914 + 112 * sm(ramp(t, a + 0.2, 74.0)));
  return <div style={{ position: "absolute", top: 260, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 150, color: "#fff", WebkitTextStroke: "18px #121212", paintOrder: "stroke fill", opacity: k, letterSpacing: 4 }}>{y}</div>;
};
/** soft white flash (glare), never a single hard frame */
const flash = (t: number, at: number) => { const u = t - at; return u < -0.07 || u > 0.4 ? 0 : u < 0 ? 0.5 * (1 + u / 0.07) : 0.5 * Math.exp(-u * 9); };

export const HijauFinal: React.FC = () => {
  const f = useCurrentFrame(), t = f / 30;
  const fl = Math.max(flash(t, 23.45), flash(t, 60.48));
  const blobF3 = sm(ramp(t, 54.6, 56.74)) * (1 - sm(ramp(t, 58.9, T.g1))) * 0.8, blobG2 = t >= T.g2 && t < cut(66.33) ? 0.22 * sm(ramp(t, T.g2 + 0.6, T.g2 + 1.2)) * (1 - sm(ramp(t, 65.6, 66.3))) : 0;
  const loop = sm(ramp(t, T.end - 0.9, T.end - 0.05));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <OffthreadVideo src={staticFile("hijau/render/film.mp4")} muted />
      <Blob k={blobF3} /><Blob k={blobG2} />
      {fl > 0 && <AbsoluteFill style={{ background: "#fffdf4", opacity: fl }} />}
      <Tag t={t} a={7.69} b={11.5} top={250} line1="± 1914" line2="ruang operasi zaman dulu" />
      <Tag t={t} a={18.4} b={21.0} top={1470} line1="dr. Harry Sherman" line2="dokter bedah · San Francisco" col="#FFFFFF" />
      <Meter t={t} />
      <Years t={t} />
      <RedScreen t={t} />
      <LookHere t={t} />
      <Captions t={t} />
      {loop > 0 && <AbsoluteFill style={{ opacity: loop }}><Img src={staticFile("hijau/render/f0.jpg")} style={{ width: 1080, height: 1920 }} /></AbsoluteFill>}
    </AbsoluteFill>
  );
};

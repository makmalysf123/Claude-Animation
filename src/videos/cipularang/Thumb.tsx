// YouTube thumbnails for "Gigi Rendah di KM 100" (1080x1920, Shorts). One design per frame:
//   0 "REM BLONG?!"        Rudi's shock face over the speedometer at 100
//   1 "ANGKER BENERAN?"    the KM 97 board in fog, Rudi's panic face in a circle
//   2 "NETRAL BIAR IRIT?"  Rudi slapping the lever into N over his smoking wheels
// The pictures are clean full-size stills of the film (public/cipularang/thumb/f<frame>.png, made with
// FMT=png COMP=CipularangFilm node scripts/stills.mjs public/cipularang/thumb/f <frames> 1).
// Render: FMT=png COMP=CipularangThumb node scripts/stills.mjs out/cipularang/thumb/thumb_ 0,1,2 1
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";

const FONT = "'Avenir Next', 'Arial Black', 'Helvetica Neue', Arial, sans-serif";
const W = 1080;

/** a window (x, y, w, h) on the thumbnail showing a still, scaled by s, with source point (cx, cy) at the window centre */
const Panel: React.FC<{ f: number; x: number; y: number; w: number; h: number; s: number; cx: number; cy: number; filter?: string; round?: boolean; border?: string }> = (p) => (
  <div style={{ position: "absolute", left: p.x, top: p.y, width: p.w, height: p.h, overflow: "hidden", borderRadius: p.round ? "50%" : 0, border: p.border, boxSizing: "border-box" }}>
    <Img src={staticFile(`cipularang/thumb/f${p.f}.png`)} style={{ position: "absolute", width: 1080 * p.s, height: 1920 * p.s, left: p.w / 2 - p.cx * p.s, top: p.h / 2 - p.cy * p.s, filter: p.filter }} />
  </div>
);

/** big outlined headline text */
const Big: React.FC<{ children: React.ReactNode; y: number; size: number; color?: string; rot?: number; stroke?: number }> = ({ children, y, size, color = "#FFE11A", rot = -4, stroke = 16 }) => (
  <div style={{ position: "absolute", left: 0, width: W, top: y, textAlign: "center", transform: `rotate(${rot}deg)` }}>
    <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: 1, letterSpacing: -2, color, WebkitTextStroke: `${stroke}px #0b0b12`, paintOrder: "stroke fill",
      textShadow: "0 14px 0 #0b0b12, 0 20px 30px rgba(0,0,0,0.55)" }}>{children}</span>
  </div>
);

/** yellow-black hazard band (road works look) */
const Hazard: React.FC<{ y: number; h?: number; rot?: number }> = ({ y, h = 46, rot = -4 }) => (
  <div style={{ position: "absolute", left: -60, width: W + 120, top: y, height: h, transform: `rotate(${rot}deg)`, borderTop: "6px solid #0b0b12", borderBottom: "6px solid #0b0b12",
    background: "repeating-linear-gradient(-45deg, #FFD21A 0 38px, #111 38px 76px)" }} />
);

/** the green KM board, as on the toll road */
const KmBoard: React.FC<{ text: string; sub?: string; x: number; y: number; size?: number }> = ({ text, sub, x, y, size = 92 }) => (
  <div style={{ position: "absolute", left: x, top: y, background: "#0e6a3a", border: "8px solid #f4f4ee", outline: "6px solid #0e6a3a", borderRadius: 16, padding: "10px 34px 14px",
    boxShadow: "0 12px 30px rgba(0,0,0,0.5)", textAlign: "center" }}>
    <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: size, color: "#f8f8f2", lineHeight: 1 }}>{text}</div>
    {sub ? <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: size * 0.32, color: "#f8f8f2", letterSpacing: 4, marginTop: 4 }}>{sub}</div> : null}
  </div>
);

const Ring: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
  <div style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", border: "14px solid #ff2a2a", boxShadow: "0 0 0 6px #0b0b12, inset 0 0 0 6px #0b0b12" }} />
);

const Vignette = () => <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)" }} />;

const RemBlong = () => (
  <AbsoluteFill style={{ background: "#120a14" }}>
    <Panel f={1995} x={0} y={0} w={W} h={1060} s={1.0} cx={540} cy={1060} filter="saturate(1.15) contrast(1.05)" />
    <Panel f={2010} x={0} y={1060} w={W} h={860} s={1.0} cx={546} cy={981} filter="saturate(1.2) brightness(1.1)" />
    <AbsoluteFill style={{ top: 1060, background: "radial-gradient(ellipse at 80% 50%, rgba(255,40,40,0.3), rgba(0,0,0,0) 55%)" }} />
    <Ring x={880} y={1492} r={135} />
    <Hazard y={1036} />
    <Big y={880} size={196}>REM BLONG?!</Big>
    <KmBoard text="KM 92" sub="CIPULARANG" x={60} y={70} size={84} />
    <Vignette />
  </AbsoluteFill>
);

const Angker = () => (
  <AbsoluteFill style={{ background: "#06101e" }}>
    <Panel f={3160} x={0} y={0} w={W} h={1920} s={1.18} cx={520} cy={1010} filter="saturate(1.1) contrast(1.08) brightness(1.08)" />
    <AbsoluteFill style={{ background: "linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0) 32%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.5))" }} />
    <Big y={150} size={150} color="#ffffff" rot={-3}>BENERAN</Big>
    <Big y={310} size={196} color="#FFE11A" rot={-3}>ANGKER?</Big>
    {/* red arrow from Rudi's face to the board */}
    <svg width={W} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <path d="M 610 1430 C 560 1330, 560 1300, 600 1200" stroke="#0b0b12" strokeWidth={46} fill="none" strokeLinecap="round" />
      <path d="M 610 1430 C 560 1330, 560 1300, 600 1200" stroke="#ff2a2a" strokeWidth={28} fill="none" strokeLinecap="round" />
      <path d="M 545 1215 L 615 1135 L 660 1235 Z" fill="#ff2a2a" stroke="#0b0b12" strokeWidth={10} strokeLinejoin="round" />
    </svg>
    <Panel f={1835} x={560} y={1360} w={470} h={470} s={0.5} cx={680} cy={1500} round border="14px solid #ffffff" />
    <div style={{ position: "absolute", left: 548, top: 1348, width: 494, height: 494, borderRadius: "50%", border: "10px solid #ff2a2a" }} />
    <Vignette />
  </AbsoluteFill>
);

const Netral = () => (
  <AbsoluteFill style={{ background: "#120a14" }}>
    <Panel f={830} x={0} y={0} w={W} h={1150} s={1.0} cx={540} cy={1000} filter="saturate(1.12) contrast(1.05)" />
    <Panel f={1745} x={0} y={1150} w={W} h={770} s={1.05} cx={540} cy={1000} filter="saturate(1.3) brightness(1.25) contrast(1.1)" />
    <AbsoluteFill style={{ top: 1150, background: "radial-gradient(ellipse at 45% 70%, rgba(255,70,20,0.35), rgba(0,0,0,0) 60%)" }} />
    <Hazard y={1122} />
    <Big y={1230} size={200}>NETRAL</Big>
    <Big y={1450} size={150} color="#ffffff">BIAR IRIT?</Big>
    <Vignette />
  </AbsoluteFill>
);

export const CipularangThumb: React.FC = () => { const f = useCurrentFrame(); return f === 0 ? <RemBlong /> : f === 1 ? <Angker /> : <Netral />; };

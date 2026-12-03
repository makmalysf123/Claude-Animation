// Burned-in captions over the rendered film (public/petir/render/film.mp4), same look as Cipularang/Pilot/Garam:
// 1-3 words, white with a thick dark outline, the spoken word turns yellow, a small pop on each new chunk.
// Word times: words.json (the voice aligned by audio/align_words.py; same timeline the scenes use).
import React from "react";
import { AbsoluteFill, OffthreadVideo, staticFile, useCurrentFrame, interpolate } from "remotion";
import WORDS from "./words.json";
import { PETIR_FRAMES } from "./Film";

type W = { w: string; s: number; e: number; brk?: boolean; end?: boolean };
export const PETIR_CAP_FRAMES = PETIR_FRAMES;
const FONT = "'Avenir Next', 'Arial Black', 'Helvetica Neue', Arial, sans-serif";
const MAXC = 16; // max characters per caption chunk

const chunks: { words: W[]; s: number; e: number }[] = [];
{
  let cur: W[] = [];
  const flush = () => { if (cur.length) chunks.push({ words: cur, s: cur[0].s, e: cur[cur.length - 1].e }); cur = []; };
  for (const w of WORDS as W[]) {
    const len = cur.map((x) => x.w).join(" ").length + w.w.length + 1;
    if (cur.length && (len > MAXC || cur.length >= 3)) flush();
    cur.push(w);
    if (w.brk) flush();
  }
  flush();
  for (let i = 0; i < chunks.length; i++) {
    const nx = chunks[i + 1];
    chunks[i].e = nx && nx.s - chunks[i].e < 0.7 ? nx.s : chunks[i].e + 0.35;
  }
}

// no punctuation on screen (user note on v2): drop . , " ! ? and ellipses; keep hyphens inside words (jauh-jauh)
const clean = (w: string) => w.replace(/[.,"!?…“”']/g, "").replace(/^-+|-+$/g, "");
/** spans (seconds) where a face or the key object sits at the usual caption height: captions go up there */
export const CAP_HIGH: [number, number][] = [[39.4, 40.2], [79.3, 81.2]];
const capTop = (s: number) => (CAP_HIGH.some(([a, b]) => s >= a && s < b) ? 430 : 1190);

export const PetirCaptions: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const c = chunks.find((k) => t >= k.s && t < k.e);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <OffthreadVideo src={staticFile("petir/render/film.mp4")} muted />
      {c && (() => {
        const age = t - c.s;
        const pop = interpolate(age, [0, 0.08, 0.16], [0.86, 1.06, 1], { extrapolateRight: "clamp" });
        return (
          <div style={{ position: "absolute", left: 70, right: 70, top: capTop(t), display: "flex", justifyContent: "center", flexWrap: "wrap",
            columnGap: 22, rowGap: 0, transform: `scale(${pop})`, transformOrigin: "50% 50%" }}>
            {c.words.map((w, i) => {
              const on = t >= w.s - 0.03 && (t < w.e + 0.02 || i === c.words.length - 1);
              const done = t >= w.e;
              const hl = on && !(done && i < c.words.length - 1);
              return (
                <span key={i} style={{ fontFamily: FONT, fontWeight: 900, fontSize: 92, lineHeight: 1.12, letterSpacing: 0.5,
                  color: hl ? "#FFD63A" : "#FFFFFF", WebkitTextStroke: "14px #121212", paintOrder: "stroke fill",
                  textShadow: "0 7px 0 rgba(0,0,0,0.55), 0 10px 22px rgba(0,0,0,0.35)" }}>{clean(w.w)}</span>
              );
            })}
          </div>
        );
      })()}
    </AbsoluteFill>
  );
};

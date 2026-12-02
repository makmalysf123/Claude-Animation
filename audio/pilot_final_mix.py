"""Sound for the user's final cut of "Pilot Tukang Banting" (1124.mov, 77.5 s, voice only).

1) SFX: the film's effect track (pilot_sfx.wav, 83 s, film time) is re-cut to the edit. Every shot of the edit was
   matched to its film time and speed (out/pilot/final/segs.json from match.py/segs.py); each shot gets the matching
   stretch of the effect track (re-timed when CapCut slowed the shot), joined with 12 ms crossfades. The white flash
   transitions get a soft whoosh.
2) Music: pilot_music.music(FINAL_ORDER, FINAL_DUR), the calm felt-piano score cut to 77.5 s.
3) Levels (the user asked: voice loudest, effects small but above the music, music smallest):
   effects 8 LU under the voice and ducked 4 dB while the narrator talks, peaks kept 3 dB under the voice's peak;
   music 14 LU under the voice and ducked 5 dB while talking (Garam/Ladakh approved -12/-5, a bit quieter here).
   Mix to -15 LUFS, limited at -2.2 dBTP like the approved Garam/Ladakh finals.

    cd audio && ../.tools/py/bin/python3 pilot_final_mix.py   -> out/pilot/final/{sfx_edit,music,mix}.wav
"""
import json
import numpy as np
from dsp import SR, ns, rng, dbg, place, widen, integrated, true_peak, momentary_max, short_term, read_wav, write_wav
from ketindihan_audio import limit
from garam_music import duck_curve
from sfx_gen import whoosh
from pilot_music import music, FINAL_ORDER, FINAL_DUR

D = "../out/pilot/final"
voice, sr = read_wav(f"{D}/video_audio.wav"); assert sr == SR
N = voice.shape[1]
src, _ = read_wav("../out/pilot/audio/pilot_sfx.wav")
segs = json.load(open(f"{D}/segs.json"))
words = json.load(open("../src/videos/pilot/captions.json"))

# white flash frames (no film match) continue the shot before them
real = []
for s in segs:
    if s["minsim"] < 0.3 and real:
        real[-1]["m1"] = s["m1"]
    else:
        real.append(dict(s))
print("shots:", len(real))

XF = ns(0.012)
sfx = np.zeros((2, N + XF))
ft = np.arange(src.shape[1]) / SR
for s in real:
    a, b = ns(s["m0"]), min(N, ns(s["m1"]))
    a0 = max(0, a - XF); b0 = min(N + XF, b + XF)
    t = np.arange(a0, b0) / SR
    f = s["f0"] + s["k"] * (t - s["m0"])  # film time of each output sample
    seg = np.stack([np.interp(f, ft, src[c], left=0, right=0) for c in range(2)])
    g = np.ones(b0 - a0)
    if a0 < a: g[: a - a0 + XF] = np.minimum(1, np.linspace(0, 1, a - a0 + XF))
    if b0 > b: g[-(b0 - b + XF):] = np.minimum(g[-(b0 - b + XF):], np.linspace(1, 0, b0 - b + XF))
    sfx[:, a0:b0] += seg * g
sfx = sfx[:, :N]
r = rng(1124)
for tm in (24.05, 37.0, 72.3):  # the edit's white flash transitions
    place(sfx, widen(whoosh(0.55, r), r, 13, 0.5), tm, 0.22)
sfx[:, ns(77.0):] *= np.linspace(1, 0, N - ns(77.0))  # the end fades to white

lv = integrated(voice)
sfx *= dbg(lv - 8.0 - integrated(sfx))
sfx = sfx * duck_curve(words, N, depth_db=-4.0)
sfx = limit(sfx, dbg(true_peak(voice) - 3.0), 0.004, 0.08)

mus = music(FINAL_ORDER, FINAL_DUR)[:, :N]
if mus.shape[1] < N: mus = np.pad(mus, ((0, 0), (0, N - mus.shape[1])))
mus *= dbg(lv - 14.0 - integrated(mus))
mus = mus * duck_curve(words, N, depth_db=-5.0)

mix = voice + sfx + mus
mix *= dbg(-15.0 - integrated(mix))
mix = limit(mix, dbg(-2.2), 0.004, 0.1)
g = dbg(-15.0 - integrated(voice + sfx + mus))  # same gain applied to the stems, for reporting
write_wav(f"{D}/sfx_edit.wav", sfx * g); write_wav(f"{D}/music.wav", mus * g); write_wav(f"{D}/mix.wav", mix)
for name, x in (("voice", voice * g), ("sfx", sfx * g), ("music", mus * g), ("mix", mix)):
    stv = short_term(x)
    print(f"{name:6s} {integrated(x):6.1f} LUFS  short-term max {np.max(stv):6.1f}  momentary max {momentary_max(x):6.1f}  TP {true_peak(x):5.1f}")
# per 5 s: voice vs effects vs music short-term loudness, to check the order voice > effects > music holds
st = {k: short_term(x) for k, x in (("v", voice * g), ("s", sfx * g), ("m", mus * g))}
for i in range(0, len(st["v"]), 50):
    print(f"{i / 10:5.1f}s  voice {st['v'][i]:6.1f}  sfx {st['s'][i]:6.1f}  music {st['m'][i]:6.1f}")

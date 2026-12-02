# Music for "Baju Operasi Hijau" (90.5 s): an original, calm felt-piano piece in the gentle "sandbox game" mood the
# user asked for ("ala ala minecraft"): soft piano, sparse high notes, lots of room, a warm pad. Own composition and
# own synthesis (pilot_music.piano / pad); it does not quote any existing tune. It sits far under the narration.
# Sections follow the film (each section restarts its own bar grid at its start time):
#   A  0.00 - 17.65  68 bpm, C major, curious: the empty white room, the corridor, the 1914 OR, "Putih artinya bersih"
#   B  17.65 - 32.7  68 bpm, A minor, sparse + pad: Sherman's tired eyes, the black cloths, the spinach idea
#   C  32.78 - 47.8  72 bpm, F/G, brighter, flowing eighths + music-box sparks: the painting, the result, the board
#   D  47.88 - 68.1  68 bpm, thoughtful: why green (the afterimage, the glare), a breath of calm in the green room
#   E  68.17 - 72.4  "try it yourself": almost nothing, one held chord and two high notes
#   F  72.47 - 90.5  68 bpm, the theme comes back warm (today's OR) and ends on a ringing chord (fades for the loop)
# Usage (from audio/): ../.tools/py/bin/python3 hijau_music.py ../out/hijau/audio  -> hijau_music.wav
import sys
import numpy as np
from dsp import SR, ns, rng, hp, make_ir, convolve_st, pan, place, write_wav, integrated, true_peak, dbg
from ketindihan_audio import limit
from pilot_music import piano, pad, m2f
from instruments import musicbox

DUR = 90.5
CH = {"Cmaj7": (36, [55, 59, 64]), "Em7": (40, [55, 59, 62]), "Fmaj7": (41, [57, 60, 64]), "G6": (43, [55, 59, 64]), "Am9": (45, [55, 60, 64]),
      "Dm9": (38, [53, 57, 64]), "Fadd9": (41, [55, 57, 60]), "Esus": (40, [57, 59, 64]), "Am": (45, [52, 57, 60])}
LH_A = [(0, -1, 3.5), (0.5, 0, 1.5), (1.0, 1, 1.0), (2.0, 2, 1.5), (2.5, 1, 1.0)]   # (beat, voice, beats); -1 = bass
LH_B = [(0, -1, 4.0), (1.0, 0, 2.0), (2.0, 1, 2.0), (3.0, 2, 1.0)]
# (start s, bpm, chords per bar, melody per bar [(beat, midi, beats)], left hand, level, pad?, eighths?)
SECTIONS = [
    (0.0, 68, ["Cmaj7", "Em7", "Fmaj7", "G6", "Cmaj7"],
     {1: [(0, 76, 1.5), (1.5, 74, 0.5), (2, 71, 2)], 2: [(0, 72, 1), (1, 76, 1), (2, 79, 2)], 3: [(0, 77, 1.5), (1.5, 76, 0.5), (2, 74, 2)], 4: [(0, 72, 3)]}, LH_A, 0.68, False, False),
    (17.65, 68, ["Am9", "Fmaj7", "Dm9", "Esus"],
     {0: [(1, 69, 2.5)], 1: [(0.5, 72, 1.5), (2, 71, 2)], 2: [(0, 69, 3)], 3: [(1, 71, 2.5)]}, LH_B, 0.56, True, False),
    (32.78, 72, ["Fadd9", "G6", "Em7", "Am9", "Fmaj7"],
     {0: [(0, 79, 1), (1, 81, 1), (2, 84, 2)], 1: [(0, 83, 1), (1, 79, 1), (2, 76, 2)], 2: [(0, 79, 1.5), (1.5, 81, 0.5), (2, 83, 2)], 3: [(0, 84, 3)], 4: [(0, 81, 2)]}, LH_A, 0.62, False, True),
    (47.88, 68, ["Am", "Fmaj7", "Cmaj7", "G6", "Fmaj7"],
     {0: [(1, 76, 3)], 1: [(0, 77, 1), (1, 76, 1), (2, 72, 2)], 2: [(1, 79, 3)], 3: [(0, 74, 2), (2, 71, 2)], 4: [(0, 72, 3)]}, LH_B, 0.55, True, False),
    (72.47, 68, ["Cmaj7", "Em7", "Fmaj7", "G6", "Cmaj7"],
     {0: [(0, 76, 1), (1, 79, 1), (2, 84, 2)], 1: [(0, 83, 1.5), (1.5, 81, 0.5), (2, 79, 2)], 2: [(0, 77, 1), (1, 81, 1), (2, 84, 2)], 3: [(0, 83, 2), (2, 79, 2)], 4: [(0, 84, 4)]}, LH_A, 0.7, False, False),
]
SEC_END = [17.55, 32.7, 47.8, 68.1, DUR]


def music():
    r = rng(8321); dry = np.zeros((2, ns(DUR + 6))); padbus = np.zeros_like(dry)
    P = lambda buf, x, t, p=0.0, g=1.0: place(buf, pan(x, p), t, g)
    for si, (t0s, bpm, bars, mel, lh, vk0, usepad, eighths) in enumerate(SECTIONS):
        BEAT = 60.0 / bpm; BAR = 4 * BEAT; end = SEC_END[si]
        for b, name in enumerate(bars):
            t0 = t0s + b * BAR
            if t0 >= end - 0.2: break
            bass, vo = CH[name]; vk = vk0 * (0.85 if b == 0 else 1.0); last = b == len(bars) - 1
            if eighths:  # a flowing broken chord in eighths
                seq = [bass, vo[0], vo[1], vo[2], vo[1] + 12, vo[2], vo[1], vo[0]]
                for k, m in enumerate(seq):
                    t = t0 + k * BEAT / 2
                    if t < end - 0.1: P(dry, piano(m, BEAT * (2.5 if k == 0 else 0.7), vk * (0.9 if k == 0 else 0.5) * r.uniform(0.9, 1.05), r), t + r.normal(0, 0.006), -0.2 + 0.05 * (k % 4), 0.6)
                if b % 2 == 1 and t0 + 3 * BEAT < end: P(dry, musicbox(m2f(vo[2] + 24), 0.35, r, 1.6) * 0.6, t0 + 3 * BEAT, 0.35)
            else:
                for bt, vi, d in lh:
                    t = t0 + bt * BEAT
                    if t >= end - 0.1: continue
                    m = bass if vi < 0 else vo[vi]; vel = vk * (0.95 if vi < 0 else 0.62) * r.uniform(0.9, 1.05)
                    P(dry, piano(m, (d if not last else d + 2) * BEAT, vel, r), t + r.normal(0, 0.008), -0.25 + 0.12 * (vi + 1), 0.6)
            for bt, m, d in mel.get(b, []):
                t = t0 + bt * BEAT
                if t >= end - 0.15: continue
                P(dry, piano(m, d * BEAT, vk * r.uniform(0.85, 1.0) * (1.08 if si == 4 else 1.0), r), t + r.normal(0, 0.006), 0.18, 0.8)
            if usepad or (si == 4 and b >= 3):
                P(padbus, pad([bass + 12] + vo, BAR + 1.2, 0.85 if usepad else 0.5, r), t0 - 0.2)
    # E: "try it yourself": a held soft chord and two high notes
    P(padbus, pad([53, 57, 60, 64], 4.4, 0.7, r), 68.2)
    P(dry, piano(88, 2.5, 0.35, r), 68.3, 0.3, 0.6); P(dry, piano(84, 2.0, 0.3, r), 70.85, 0.3, 0.6)
    # the last chord rings: a soft high G on top
    P(dry, piano(91, 3.0, 0.32, r), 72.47 + 4 * 4 * 60 / 68 + 2 * 60 / 68, 0.3, 0.5)
    wet = convolve_st(dry * 0.5 + padbus * 0.6, make_ir(3.6, 83, hf=1.3, pre=0.02))
    out = dry * 0.7 + padbus + wet * 0.6
    t = np.arange(out.shape[1]) / SR; out *= np.interp(t, [0, 0.02, DUR - 1.6, DUR], [0, 1, 1, 0])
    return hp(out, 35)[:, : ns(DUR)]


def main(outdir):
    import os
    os.makedirs(outdir, exist_ok=True)
    x = music(); x *= dbg(-23.0 - integrated(x)); x = limit(x, 0.7)
    write_wav(f"{outdir}/hijau_music.wav", x)
    print(f"music: {integrated(x):.1f} LUFS, true peak {true_peak(x):.1f} dBTP, {x.shape[1] / SR:.2f}s")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../out/hijau/audio")

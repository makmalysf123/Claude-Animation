# Music for "Pilot Tukang Banting" (83 s): an original, calm felt-piano piece in the gentle "sandbox game" mood the
# user asked for (soft piano, sparse notes, lots of room, a warm pad). Own composition and own synthesis; it does not
# quote any existing tune.
# 72 bpm, 4/4: one bar = 3.333 s, 25 bars = 83.3 s. It follows the film:
#   A  bars 0-9   (0 - 33.3 s)  bright and curious: the two pilots, the butter landing, the reviews, the office
#   B  bars 10-19 (33.3 - 66.7) darker, sparser, a pad underneath: the rainy season, the overrun, the slam
#   C  bars 20-24 (66.7 - 83.3) the answer: the theme comes back brighter, ends on a ringing chord
# Usage (from audio/): ../.tools/py/bin/python3 pilot_music.py ../out/pilot/audio  -> pilot_music.wav
import sys
import numpy as np
from dsp import SR, TAU, ns, rng, lp, hp, make_ir, convolve_st, pan, place, write_wav, integrated, true_peak, dbg
from ketindihan_audio import limit

BPM = 72.0; BEAT = 60.0 / BPM; BAR = 4 * BEAT; DUR = 83.0
m2f = lambda m: 440.0 * 2 ** ((m - 69) / 12)


def piano(m, dur, vel, r):
    """a soft felt piano note: slightly inharmonic partials on two detuned strings, a two-stage decay, a felt thump"""
    f = m2f(m); L = dur + 1.6; n = ns(L); t = np.arange(n) / SR
    T0 = 3.2 * (220.0 / f) ** 0.4; B = 0.00035; y = np.zeros(n)
    for k in range(1, 11):
        fk = k * f * np.sqrt(1 + B * k * k)
        if fk > 7000:
            break
        a = (1.0 / k ** 1.25) * (0.55 + 0.45 * vel) ** (k * 0.35)
        tau = T0 / (1 + 0.45 * (k - 1))
        e = 0.62 * np.exp(-t / (0.22 * tau)) + 0.38 * np.exp(-t / tau)
        d = 0.9 * r.uniform(0.6, 1.0)  # cents between the two strings
        y += a * e * (np.sin(TAU * fk * t + r.uniform(0, 6.3)) + np.sin(TAU * fk * (1 + d / 1731) * t + r.uniform(0, 6.3))) * 0.5
    y *= np.clip(t / 0.004, 0, 1)
    thump = lp(r.standard_normal(ns(0.03)), 900) * np.exp(-np.arange(ns(0.03)) / (0.006 * SR)) * 0.25
    y[: len(thump)] += thump
    off = ns(dur); rel = np.ones(n); rel[off:] = np.exp(-np.arange(n - off) / (0.28 * SR))  # damper
    return lp(y * rel, 1600 + 2200 * vel) * vel


def pad(ms, dur, vel, r):
    """a warm, slow string-ish pad under the rain section"""
    n = ns(dur); t = np.arange(n) / SR; y = np.zeros(n)
    for m in ms:
        for dt in (-6, 0, 6):
            f = m2f(m) * 2 ** (dt / 1200); y += np.sin(TAU * f * t + r.uniform(0, 6.3)) + 0.3 * np.sin(TAU * 2 * f * t + r.uniform(0, 6.3))
    y = lp(y, 900); e = np.minimum(np.clip(t / 1.6, 0, 1), np.clip((dur - t) / 1.8, 0, 1))
    return y * e * vel * 0.05


# chords: (bass midi, [voicing]) per bar
CH = {
    "F": (41, [57, 60, 64]), "Em7": (40, [55, 59, 62]), "Am7": (45, [55, 60, 64]), "C/G": (43, [52, 55, 59]),
    "Dm9": (38, [53, 57, 64]), "G6": (43, [50, 52, 60]), "Am": (45, [52, 59, 60]), "F#11": (41, [52, 57, 59]),
    "Dm7": (38, [53, 57, 60]), "Em": (40, [55, 59, 64]), "Esus": (40, [57, 59, 64]), "Fadd9": (41, [55, 57, 60]),
}
BARS = ["F", "Em7", "Am7", "C/G", "F", "Em7", "Am7", "C/G", "Dm9", "G6",           # A
        "Am", "F#11", "Dm7", "Em", "Am", "F", "Dm9", "Esus", "Am", "F",             # B
        "F", "G6", "Em7", "Am7", "Fadd9"]                                           # C
# melody: bar -> [(beat, midi, beats)]
MEL = {
    2: [(0, 76, 1.5), (1.5, 74, 0.5), (2, 72, 2)], 3: [(0, 71, 1), (1, 72, 1), (2, 79, 2)],
    4: [(0, 81, 1.5), (1.5, 79, 0.5), (2, 76, 2)], 5: [(0.5, 74, 1), (1.5, 71, 1), (2.5, 74, 1.5)],
    6: [(0, 72, 1), (1, 76, 1), (2, 79, 1), (3, 81, 1)], 7: [(0, 79, 3)],
    8: [(0, 77, 1), (1, 76, 1), (2, 74, 2)], 9: [(1, 72, 1), (2, 74, 2)],
    10: [(1, 72, 2.5)], 11: [(0.5, 69, 1.5), (2, 72, 2)], 12: [(0, 74, 2), (2, 72, 2)], 13: [(1, 71, 3)],
    14: [(0, 76, 1), (1, 74, 1), (2, 72, 2)], 15: [(0, 69, 4)], 16: [(1, 76, 1), (2, 77, 2)], 17: [(0, 76, 2), (2, 69, 2)],
    18: [(0, 72, 4)],
    20: [(0, 81, 1), (1, 79, 1), (2, 76, 1), (3, 79, 1)], 21: [(0, 76, 2), (2, 74, 2)], 22: [(0, 71, 1), (1, 74, 1), (2, 79, 2)],
    23: [(0, 76, 1.5), (1.5, 74, 0.5), (2, 72, 2)], 24: [(0, 79, 4), (1.5, 84, 2.5)],
}
LH_A = [(0, -1, 3.5), (0.5, 0, 1.5), (1.0, 1, 1.0), (2.0, 2, 1.5), (2.5, 1, 1.0)]   # (beat, voice index, beats) -1 = bass
LH_B = [(0, -1, 4.0), (1.0, 0, 2.0), (2.0, 1, 2.0), (3.0, 2, 1.0)]


def music(order=None, dur=DUR):
    """order: which original bars to play, in sequence (default all 25). Section, melody and dynamics follow the
    original bar index, time follows the position in the order. dur: length of the piece (fade over the last 2.5 s)."""
    order = list(range(len(BARS))) if order is None else order
    r = rng(7213); dry = np.zeros((2, ns(dur + 6))); padbus = np.zeros_like(dry); last = order[-1]
    for pos, b in enumerate(order):
        name = BARS[b]; t0 = pos * BAR; sec = "A" if b < 10 else "B" if b < 20 else "C"
        bass, vo = CH[name]; lh = LH_B if sec == "B" else LH_A; vk = {"A": 0.72, "B": 0.58, "C": 0.78}[sec]
        if pos == 0: vk *= 0.85
        for bt, vi, d in lh:
            m = bass if vi < 0 else vo[vi]; vel = vk * (0.95 if vi < 0 else 0.62) * r.uniform(0.9, 1.05)
            jt = r.normal(0, 0.008); place(dry, pan(piano(m, d * BEAT, vel, r), -0.25 + 0.12 * (vi + 1)), t0 + bt * BEAT + jt, 0.6)
        for bt, m, d in MEL.get(b, []):
            vel = vk * r.uniform(0.85, 1.0) * (1.08 if sec == "C" else 1.0)
            place(dry, pan(piano(m, d * BEAT, vel, r), 0.18), t0 + bt * BEAT + r.normal(0, 0.006), 0.8)
        if sec == "B" or b in (19, last):
            place(padbus, pan(pad([bass + 12] + vo, BAR + 1.2, 0.9 if sec == "B" else 0.6, r), 0.0), t0 - 0.2)
    # the last chord rings: a soft high C on top
    place(dry, pan(piano(84, 4.0, 0.4, r), 0.3), (len(order) - 1) * BAR + 2.5 * BEAT, 0.5)
    wet = convolve_st(dry * 0.5 + padbus * 0.6, make_ir(3.4, 91, hf=1.3, pre=0.02))
    out = dry * 0.72 + padbus + wet * 0.55
    t = np.arange(out.shape[1]) / SR; out *= np.interp(t, [0, 0.02, dur - 2.5, dur], [0, 1, 1, 0])
    return hp(out, 35)[:, : ns(dur)]


# The user's final cut (1124.mov, 77.5 s): same A and B (B starts at 33.3 s = the first slam in the rain), then a
# short C from 66.7 s (right after the senior's slam, "landasannya masih sisa panjang"), ending on the ringing chord.
FINAL_ORDER = list(range(20)) + [20, 21, 24]
FINAL_DUR = 77.5


def main(outdir):
    import os
    os.makedirs(outdir, exist_ok=True)
    x = music(); x *= dbg(-23.0 - integrated(x)); x = limit(x, 0.7)
    write_wav(f"{outdir}/pilot_music.wav", x)
    print(f"music: {integrated(x):.1f} LUFS, true peak {true_peak(x):.1f} dBTP, {x.shape[1] / SR:.2f}s")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../out/pilot/audio")

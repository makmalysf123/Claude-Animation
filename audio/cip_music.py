# Music for "Gigi Rendah di KM 100" (118.8 s): an original score (own composition, own synthesis; it quotes no
# existing tune). It sits under the narration, so the melodies are short and sparse. It follows the film:
#   1  0 - 44.9     blue day, F major, 96 bpm: a slow "oom-pah" (piano + tuba) for Darto's crawling truck, a cheeky
#                   pluck tune; brushes and a swingy vibes tune join when Rudi arrives (25.3)
#   2  44.9 - 79.6  magenta dusk, A minor, 112 bpm: the race; a pulse that tightens from quarters to eighths, a pad,
#                   timpani at every KM sign, a snare roll from "Banting setir" (76.3) ... then HARD SILENCE at
#                   "Berhenti." (79.6)
#   3  80.55 - 86.75  Darto crawls past: the tuba walks, slow and unbothered, a plink on top
#   4  86.75 - 102.85 the studio "why": calm piano arpeggios + vibes, a darker bar for brake fade (L4), warm again
#                   for low gear (M1), a glock spark on the clunk
#   5  102.85 - 109.35 KM 97 fog and the red-lit foot: a D minor pad, low piano notes, two cold vibes tones
#   6  109.35 - 118.8  morning: Darto's oom-pah theme comes back (now under Rudi's truck) and lands on a "ta-da"
#                   chord at "Sopirnya Rudi." (116.5), which rings out
# Usage (from audio/): ../.tools/py/bin/python3 cip_music.py ../out/cipularang/audio  -> cip_music.wav
import sys
import numpy as np
from dsp import SR, ns, rng, hp, make_ir, convolve_st, pan, place, write_wav, integrated, true_peak, dbg
from ketindihan_audio import limit
from pilot_music import piano, pad, m2f
from instruments import brass, pluck, vibes, glock, brush, snare, snare_roll, timpani, cymbal

DUR = 118.8
STOP0, STOP1 = 79.6, 80.55  # "Berhenti.": nothing at all


def score():
    r = rng(9100); n = ns(DUR + 6)
    dry = np.zeros((2, n)); padbus = np.zeros((2, n)); perc = np.zeros((2, n))
    P = lambda buf, x, t, p=0.0, g=1.0: place(buf, pan(x, p), t, g)
    pn = lambda m, d, v, t, p=0.0, g=0.6: P(dry, piano(m, d, v, r), t + r.normal(0, 0.006), p, g)

    # ---- 1. blue day (0 - 45): oom-pah in F
    B = 60 / 96; BAR = 4 * B
    CH = {"F": (41, [57, 60, 65]), "C/E": (40, [55, 60, 64]), "Dm7": (38, [57, 60, 65]), "Bb": (46, [58, 62, 65]),
          "Gm7": (43, [58, 62, 65]), "C7sus": (48, [58, 60, 65])}
    prog = ["F", "C/E", "Dm7", "Bb", "F", "C/E", "Gm7", "C7sus"] * 3
    MEL = {1: [(0, 72, 0.5), (0.5, 71, 0.5), (1, 67, 2)], 2: [(0, 69, 0.5), (0.5, 72, 0.5), (1, 77, 1), (2, 76, 0.5), (2.5, 74, 1.5)],
           3: [(0, 74, 1), (1, 70, 1), (2, 65, 2)], 4: [(0, 72, 0.5), (0.5, 74, 0.5), (1, 77, 1), (2.5, 76, 0.5), (3, 72, 1)],
           5: [(0, 72, 0.5), (0.5, 71, 0.5), (1, 67, 2)], 6: [(0, 70, 0.5), (0.5, 74, 0.5), (1, 77, 1.5), (3, 74, 1)], 7: [(0, 72, 3)],
           8: [(0, 77, 0.5), (0.5, 76, 0.5), (1, 72, 1), (2, 69, 0.5), (2.5, 72, 1.5)], 9: [(1, 67, 0.5), (1.5, 72, 0.5), (2, 67, 2)],
           # Rudi: a swingy vibes line
           10: [(0, 77, 0.75), (0.75, 79, 0.25), (1, 81, 1), (2, 77, 2)], 11: [(0, 74, 0.75), (0.75, 77, 0.25), (1, 79, 1), (2, 74, 2)],
           12: [(0, 74, 0.75), (0.75, 77, 0.25), (1, 81, 1.5), (3, 79, 1)], 13: [(0, 76, 4)],
           14: [(0, 77, 0.75), (0.75, 79, 0.25), (1, 81, 1), (2, 84, 2)], 15: [(0, 79, 0.75), (0.75, 77, 0.25), (1, 74, 1), (2, 72, 2)],
           16: [(0, 72, 1), (1, 77, 1), (2, 81, 2)], 17: [(0, 79, 2)]}
    for b in range(18):
        t0 = b * BAR; bass, vo = CH[prog[b]]; vk = (0.5 if b == 0 else 0.6) * (0.8 if b == 17 else 1.0)
        for bt in (0, 2):
            pn(bass, B * 0.7, vk * 0.95, t0 + bt * B, -0.15)
            if 1 <= b <= 9:  # Darto's tuba under the bass
                P(dry, brass(m2f(bass - 12), B * 0.6, 0.5, r, "tuba"), t0 + bt * B + r.normal(0, 0.005), -0.1, 0.42)
        for bt in (1, 3):
            for m in vo:
                pn(m, B * 0.32, vk * 0.5, t0 + bt * B, 0.12, 0.4)
        if b >= 10:  # brushes: Rudi's swagger
            for bt in range(4):
                P(perc, brush(0.5 if bt % 2 else 0.32, r, 0.3, swish=(bt == 0)), t0 + bt * B + r.normal(0, 0.004), 0.2, 0.5)
        for bt, m, d in MEL.get(b, []):
            t = t0 + bt * B + r.normal(0, 0.005)
            if b < 10: P(dry, pluck(m2f(m), 0.55 * r.uniform(0.9, 1.0), r, max(0.5, d * B * 1.4), 0.55), t, 0.22, 0.5)
            else: P(dry, vibes(m2f(m), 0.5 * r.uniform(0.9, 1.0), r, max(0.8, d * B * 1.6)), t, 0.25, 0.42)

    # ---- 2. the race (44.9 - 79.6): A minor, the pulse tightens
    T2 = 44.9; B2 = 60 / 112; BAR2 = 4 * B2
    CH2 = [(45, [57, 60, 64]), (45, [57, 60, 64]), (41, [57, 60, 65]), (41, [57, 60, 65]),
           (38, [57, 62, 65]), (38, [57, 62, 65]), (40, [56, 59, 64]), (40, [56, 62, 64])]
    nb = int(np.ceil((STOP0 - T2) / BAR2))
    for b in range(nb):
        t0 = T2 + b * BAR2; bass, vo = CH2[b % 8]; u = b / max(1, nb - 1)
        step = B2 if b < 4 else B2 / 2; k = 0
        while k * step < BAR2 - 1e-6:
            t = t0 + k * step
            if t >= STOP0 - 0.02: break
            acc = 1.0 if (k * step) % B2 < 1e-6 else 0.72
            pn(bass, step * 0.6, (0.4 + 0.32 * u) * acc, t, -0.1, 0.55)
            if b >= 8 and k % 2 == 0: pn(bass + 12, step * 0.5, (0.25 + 0.25 * u) * acc, t, 0.1, 0.4)
            k += 1
        P(padbus, pad([bass + 12] + vo, BAR2 + 0.8, 0.45 + 0.6 * u, r), t0 - 0.1)
        if b >= 6:  # a rising three-note figure
            for i, m in enumerate(vo):
                t = t0 + (2 + i) * B2 * 0.5
                if t < STOP0 - 0.05: pn(m + 12, B2 * 0.45, 0.28 + 0.25 * u, t, 0.2, 0.5)
    for tm in (52.7, 56.5, 59.2, 67.95, 73.95):  # the KM signs
        P(perc, timpani(m2f(45), 0.85, r, 2.0), tm, -0.05, 0.6); P(perc, timpani(m2f(40), 0.6, r, 2.0), tm + 0.12, 0.05, 0.4)
    P(perc, timpani(m2f(40), 1.0, r, 2.2), 76.3, 0.0, 0.75)  # "Banting setir"
    pn(33, 1.2, 0.8, 76.3, -0.1, 0.6); pn(40, 1.2, 0.7, 76.3, 0.1, 0.5)
    for t, v in snare_roll(76.35, STOP0 - 0.04, 0.12, 0.85, r):
        P(perc, snare(v, r, 0.2, buzz=True), t, 0.05, 0.45)

    # ---- 3. Darto crawls past (80.55 - 86.75): the tuba walks
    T3 = 80.75; B3 = 60 / 72
    for i, m in enumerate([41, 36, 41, 36, 43, 36, 41]):
        P(dry, brass(m2f(m), B3 * 0.55, 0.55 if i % 2 == 0 else 0.45, r, "tuba"), T3 + i * B3 + r.normal(0, 0.005), -0.1, 0.55)
    for tm, m in ((T3 + 1.5 * B3, 77), (T3 + 3.5 * B3, 84), (T3 + 5.5 * B3, 81)):
        P(dry, pluck(m2f(m), 0.4, r, 0.9, 0.6), tm, 0.3, 0.4)

    # ---- 4. the studio (86.75 - 102.85): calm arpeggios
    T4 = 86.75; B4 = 60 / 84; BAR4 = 4 * B4
    CH4 = [(48, [60, 64, 67]), (45, [60, 64, 69]), (41, [60, 65, 68]), (41, [60, 65, 69]), (43, [59, 62, 67]), (48, [60, 64, 67])]
    for b, (bass, vo) in enumerate(CH4):
        t0 = T4 + b * BAR4; dark = b == 2
        pn(bass, BAR4 * 0.9, 0.5, t0, -0.15, 0.55)
        arp = [vo[0], vo[1], vo[2], vo[1] + 12 if not dark else vo[2] + 5, vo[2], vo[1], vo[0], vo[1]]
        for i, m in enumerate(arp):
            t = t0 + i * B4 * 0.5
            if t < 102.85: pn(m, B4 * 0.6, 0.36 if not dark else 0.3, t, 0.15, 0.5)
        if not dark: P(dry, vibes(m2f(vo[2] + 12), 0.3, r, 1.8), t0, 0.3, 0.35)
        P(padbus, pad([bass + 12] + vo, BAR4 + 0.6, 0.35, r), t0 - 0.1)
    P(dry, glock(m2f(84), 0.5, r, 1.8), 95.65, 0.25, 0.4)  # the clunk into LOW

    # ---- 5. fog (102.85 - 109.35): D minor, cold
    P(padbus, pad([50, 57, 62, 65, 69], 6.6, 0.9, r), 102.85)
    for tm in (103.0, 105.2, 107.4): pn(38, 1.6, 0.42, tm, -0.1, 0.55)
    P(dry, vibes(m2f(81), 0.22, r, 2.4), 104.5, 0.3, 0.4); P(dry, vibes(m2f(82), 0.22, r, 2.4), 107.0, 0.3, 0.4)

    # ---- 6. morning (109.35 - 118.8): the oom-pah comes back and lands on "ta-da" at 116.5
    T6 = 109.35
    for b, name in enumerate(["F", "C/E", "Bb"]):
        t0 = T6 + b * BAR; bass, vo = CH[name]
        for bt in (0, 2):
            if t0 + bt * B >= 116.45: continue
            pn(bass, B * 0.7, 0.6, t0 + bt * B, -0.15); P(dry, brass(m2f(bass - 12), B * 0.6, 0.55, r, "tuba"), t0 + bt * B, -0.1, 0.45)
        for bt in (1, 3):
            if t0 + bt * B >= 116.45: continue
            for m in vo: pn(m, B * 0.32, 0.3, t0 + bt * B, 0.12, 0.4)
        for bt in range(4):
            if t0 + bt * B < 116.45: P(perc, brush(0.25, r, 0.3), t0 + bt * B, 0.2, 0.4)
    for t, m, d in ((T6, 72, 0.5), (T6 + 0.5 * B, 74, 0.5), (T6 + B, 77, 1), (T6 + 2.5 * B, 76, 0.5), (T6 + 3 * B, 72, 1),
                    (T6 + BAR, 72, 0.5), (T6 + BAR + 0.5 * B, 71, 0.5), (T6 + BAR + B, 67, 2),
                    (T6 + 2 * BAR, 74, 1), (T6 + 2 * BAR + B, 70, 1), (T6 + 2 * BAR + 2 * B, 72, 0.5), (T6 + 2 * BAR + 2.5 * B, 74, 0.5)):
        if t < 116.45: P(dry, pluck(m2f(m), 0.5, r, max(0.5, d * B * 1.4), 0.55), t, 0.22, 0.5)
    S = 116.5  # ta-da
    for m in (41, 53, 57, 60, 65, 69, 72, 77): pn(m, 2.2, 0.75, S, -0.2 + 0.05 * (m % 8), 0.55)
    P(dry, brass(m2f(29), 0.9, 0.7, r, "tuba"), S, -0.1, 0.6); P(dry, glock(m2f(89), 0.6, r, 2.2), S + 0.02, 0.3, 0.45)
    P(perc, cymbal(0.35, r, 2.2, 0.8), S, 0.1, 0.35); P(dry, pluck(m2f(77), 0.6, r, 1.6, 0.6), S, 0.25, 0.45)

    wet = convolve_st(dry * 0.5 + padbus * 0.6 + perc * 0.3, make_ir(2.8, 9101, hf=1.2, pre=0.02))
    out = dry * 0.75 + padbus + perc * 0.8 + wet * 0.5
    t = np.arange(out.shape[1]) / SR
    gate = np.interp(t, [0, 0.03, STOP0 - 0.012, STOP0, STOP1, STOP1 + 0.03, DUR - 0.5, DUR], [0, 1, 1, 0, 0, 1, 1, 0])
    return hp(out * gate, 35)[:, : ns(DUR)]


def main(outdir):
    import os
    os.makedirs(outdir, exist_ok=True)
    x = score(); x *= dbg(-23.0 - integrated(x)); x = limit(x, 0.7)
    write_wav(f"{outdir}/cip_music.wav", x)
    print(f"music: {integrated(x):.1f} LUFS, true peak {true_peak(x):.1f} dBTP, {x.shape[1] / SR:.2f}s")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../out/cipularang/audio")

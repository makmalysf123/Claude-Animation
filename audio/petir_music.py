# Music for "Petir di Lapangan" (115.4 s): an original score (own composition, own synthesis; it quotes no existing
# tune). It sits under the narration, so the melodies are short and sparse. It follows the film:
#   1  0 - 18.3      bright day, G major, 100 bpm: a light piano "oom-pah" and a cheeky pluck tune; brushes join at Q1
#   2  18.3 - 43.2   grey sky, E minor, 100 bpm: sneaky staccato bass + vibes (the referee); a timpani hit at the whistle
#   3  43.2 - 57.0   hot sun, the mocking: a bouncy tuba oom-pah in C, 108 bpm, pluck tune
#   4  57.0 - 66.05  weeks pass: sparse piano in A minor; then nothing on Udin's silent face (66.05 - 67.7)
#   5  67.7 - 78.95  the final, the storm: D minor pad, a pulse that tightens, timpani as the sky splits (70.68),
#                    a snare roll under Bang Jaja ... HARD SILENCE for the strike (78.95 - 80.6)
#   6  80.6 - 86.45  after: a low, quiet pad and a few piano notes
#   7  86.45 - 103.3 the studio "why": calm arpeggios + vibes, a darker bar at the strike
#   8  103.3 - 115.4 next August: the day theme comes back, stops dead at the first rumble (104.75), a scrambling
#                    pluck run as they stampede, and a "ta-da" at "Bang Jaja." (113.6) that rings out
# Usage (from audio/): ../.tools/py/bin/python3 petir_music.py ../out/petir/audio  -> petir_music.wav
import sys
import numpy as np
from dsp import SR, ns, rng, hp, make_ir, convolve_st, pan, place, write_wav, integrated, true_peak, dbg
from ketindihan_audio import limit
from pilot_music import piano, pad, m2f
from instruments import brass, pluck, vibes, glock, brush, snare, snare_roll, timpani, cymbal

DUR = 115.4
GAPS = [(66.05, 67.7), (78.95, 80.6), (104.75, 106.45)]  # silences


def score():
    r = rng(9300); n = ns(DUR + 6)
    dry = np.zeros((2, n)); padbus = np.zeros((2, n)); perc = np.zeros((2, n))
    P = lambda buf, x, t, p=0.0, g=1.0: place(buf, pan(x, p), t, g)
    pn = lambda m, d, v, t, p=0.0, g=0.6: P(dry, piano(m, d, v, r), t + r.normal(0, 0.006), p, g)
    quiet = lambda t: any(a - 0.02 <= t < b for a, b in GAPS)

    # ---- 1. bright day (0 - 18.3): G major oom-pah
    B = 60 / 100; BAR = 4 * B
    CH = {"G": (43, [59, 62, 67]), "D/F#": (42, [57, 62, 66]), "Em": (40, [59, 64, 67]), "C": (48, [60, 64, 67]), "Am7": (45, [60, 64, 67]), "D7": (50, [60, 62, 66])}
    prog = ["G", "D/F#", "Em", "C", "G", "Am7", "D7", "G"]
    MEL = {1: [(0, 74, 0.5), (0.5, 76, 0.5), (1, 79, 1), (2.5, 76, 0.5), (3, 74, 1)], 2: [(0, 72, 0.5), (0.5, 74, 0.5), (1, 71, 2)],
           3: [(0, 71, 0.5), (0.5, 72, 0.5), (1, 74, 1), (2, 79, 1), (3, 78, 1)], 4: [(0, 76, 2), (2.5, 72, 0.5), (3, 74, 1)],
           5: [(0, 74, 0.5), (0.5, 76, 0.5), (1, 79, 1), (2.5, 81, 0.5), (3, 79, 1)], 6: [(0, 76, 0.5), (0.5, 74, 0.5), (1, 72, 2)],
           7: [(0, 74, 1), (1, 78, 1), (2, 81, 1), (3, 78, 1)], 8: [(0, 79, 2)]}
    nb1 = int(np.ceil(18.3 / BAR))
    for b in range(nb1):
        t0 = b * BAR; bass, vo = CH[prog[b % 8]]
        for bt in (0, 2):
            if t0 + bt * B < 18.25: pn(bass, B * 0.7, 0.55, t0 + bt * B, -0.15)
        for bt in (1, 3):
            if t0 + bt * B < 18.25:
                for m in vo: pn(m, B * 0.3, 0.3, t0 + bt * B, 0.12, 0.4)
        if t0 >= 9.4:
            for bt in range(4):
                if t0 + bt * B < 18.25: P(perc, brush(0.45 if bt % 2 else 0.3, r, 0.3, swish=(bt == 0)), t0 + bt * B, 0.2, 0.45)
        for bt, m, d in MEL.get(b % 8 + 1 if b else 0, []):
            t = t0 + bt * B
            if t < 18.2: P(dry, pluck(m2f(m), 0.5 * r.uniform(0.9, 1.0), r, max(0.5, d * B * 1.4), 0.55), t, 0.22, 0.5)

    # ---- 2. grey (18.3 - 43.2): E minor, sneaky staccato
    T2 = 18.3; CH2 = [(40, [59, 64, 67]), (36, [60, 64, 67]), (45, [60, 64, 69]), (47, [59, 63, 66])]
    nb2 = int(np.ceil((43.2 - T2) / BAR))
    for b in range(nb2):
        t0 = T2 + b * BAR; bass, vo = CH2[b % 4]
        for k in range(8):
            t = t0 + k * B / 2
            if t >= 43.15: break
            if k % 2 == 0 or k in (3, 7): pn(bass + (12 if k in (3, 7) else 0), B * 0.18, 0.42 if k % 4 == 0 else 0.3, t, -0.1, 0.5)
        if b % 2 == 1 and t0 + 2 * B < 43.1: P(dry, vibes(m2f(vo[2] + 12), 0.35, r, 1.6), t0 + 2 * B, 0.3, 0.35)
        P(padbus, pad([bass + 12] + vo, BAR + 0.5, 0.22, r), t0 - 0.05)
    P(perc, timpani(m2f(40), 0.8, r, 2.0), 28.15, 0.0, 0.55)  # the whistle
    P(dry, glock(m2f(88), 0.4, r, 1.4), 33.75, 0.3, 0.3)  # knock

    # ---- 3. hot sun, mocking (43.2 - 57.0): C oom-pah, tuba
    T3 = 43.2; B3 = 60 / 108; BAR3 = 4 * B3
    CH3 = [(36, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]
    MEL3 = [[(0, 72, 0.5), (0.5, 74, 0.5), (1, 76, 0.5), (1.5, 72, 0.5), (2, 79, 1.5)], [(0, 77, 0.5), (0.5, 76, 0.5), (1, 74, 1), (2.5, 71, 0.5), (3, 74, 1)],
            [(0, 76, 0.5), (0.5, 77, 0.5), (1, 79, 1), (2, 81, 0.5), (2.5, 79, 0.5), (3, 76, 1)], [(0, 77, 1), (1, 74, 1), (2, 72, 2)]]
    nb3 = int(np.ceil((57.0 - T3) / BAR3))
    for b in range(nb3):
        t0 = T3 + b * BAR3; bass, vo = CH3[b % 4]; oven = 47.8 <= t0 < 53.5
        for bt in (0, 2):
            t = t0 + bt * B3
            if t < 56.95: P(dry, brass(m2f(bass - 12), B3 * 0.55, 0.5 if not oven else 0.35, r, "tuba"), t, -0.1, 0.45); pn(bass, B3 * 0.6, 0.4, t, -0.15, 0.4)
        for bt in (1, 3):
            t = t0 + bt * B3
            if t < 56.95:
                for m in vo: pn(m, B3 * 0.25, 0.26, t, 0.12, 0.35)
        if not oven:
            for bt, m, d in MEL3[b % 4]:
                t = t0 + bt * B3
                if t < 56.9: P(dry, pluck(m2f(m), 0.48, r, max(0.45, d * B3 * 1.3), 0.6), t, 0.22, 0.45)
    for i in range(6): P(dry, glock(m2f(84 + (i % 3) * 2), 0.3, r, 1.0), 45.3 + i * 0.4, 0.35, 0.25)  # likes popping

    # ---- 4. weeks pass (57.0 - 66.05): sparse A minor piano
    T4 = 57.0; B4 = 60 / 80
    for i, (bass, vo) in enumerate([(45, [60, 64, 69]), (41, [60, 65, 69]), (43, [59, 62, 67]), (40, [59, 64, 67]), (45, [60, 64, 69]), (41, [57, 60, 65])]):
        t0 = T4 + i * 4 * B4 / 2.0
        if t0 >= 66.0: break
        pn(bass, 1.6, 0.45, t0, -0.15, 0.5)
        for j, m in enumerate(vo):
            if t0 + (j + 1) * B4 * 0.5 < 66.0: pn(m + 12, 0.8, 0.3, t0 + (j + 1) * B4 * 0.5, 0.15, 0.45)
        P(padbus, pad([bass + 12] + vo, 3.2, 0.25, r), t0 - 0.05)

    # ---- 5. the final, the storm (67.7 - 78.95)
    T5 = 67.7; B5 = 60 / 120; BAR5 = 4 * B5
    CH5 = [(38, [57, 62, 65]), (38, [57, 62, 65]), (34, [58, 62, 65]), (36, [57, 60, 64])]
    nb5 = int(np.ceil((78.95 - T5) / BAR5))
    for b in range(nb5):
        t0 = T5 + b * BAR5; bass, vo = CH5[b % 4]; u = b / max(1, nb5 - 1)
        step = B5 if t0 < 70.68 else B5 / 2; k = 0
        while k * step < BAR5 - 1e-6:
            t = t0 + k * step
            if t >= 78.93: break
            pn(bass, step * 0.6, (0.38 + 0.3 * u) * (1.0 if k % 2 == 0 else 0.75), t, -0.1, 0.55)
            k += 1
        P(padbus, pad([bass + 12] + vo, BAR5 + 0.6, 0.4 + 0.6 * u, r), t0 - 0.1)
    P(perc, timpani(m2f(38), 1.0, r, 2.4), 70.68, 0.0, 0.8); P(perc, cymbal(0.6, r, 2.6, 0.9), 70.68, 0.1, 0.45)  # the sky splits
    P(perc, timpani(m2f(33), 0.7, r, 2.0), 76.0, 0.0, 0.55)
    for t, v in snare_roll(76.6, 78.93, 0.08, 0.8, r):
        P(perc, snare(v, r, 0.2, buzz=True), t, 0.05, 0.4)

    # ---- 6. after (80.6 - 86.45)
    P(padbus, pad([50, 57, 62, 65], 5.9, 0.55, r), 80.6)
    for tm, m in ((81.0, 62), (82.6, 60), (84.2, 57), (85.4, 62)): pn(m, 1.4, 0.32, tm, 0.1, 0.45)

    # ---- 7. the studio (86.45 - 103.3): calm arpeggios
    T7 = 86.45; B7 = 60 / 84; BAR7 = 4 * B7
    CH7 = [(48, [60, 64, 67]), (45, [60, 64, 69]), (41, [60, 65, 69]), (38, [57, 62, 65]), (43, [59, 62, 67]), (48, [60, 64, 67])]
    for b in range(int(np.ceil((103.3 - T7) / BAR7))):
        t0 = T7 + b * BAR7; bass, vo = CH7[b % 6]; dark = b == 2
        pn(bass, BAR7 * 0.9, 0.5, t0, -0.15, 0.55)
        arp = [vo[0], vo[1], vo[2], vo[1] + 12, vo[2], vo[1], vo[0], vo[1]]
        for i, m in enumerate(arp):
            t = t0 + i * B7 * 0.5
            if t < 103.25: pn(m, B7 * 0.6, 0.34 if not dark else 0.28, t, 0.15, 0.5)
        if not dark: P(dry, vibes(m2f(vo[2] + 12), 0.3, r, 1.8), t0, 0.3, 0.35)
        P(padbus, pad([bass + 12] + vo, BAR7 + 0.6, 0.32, r), t0 - 0.1)
    P(dry, glock(m2f(86), 0.45, r, 1.6), 93.19, 0.25, 0.4)

    # ---- 8. next August (103.3 - 115.4)
    T8 = 103.3
    for b, name in enumerate(["G", "D/F#"]):
        t0 = T8 + b * BAR; bass, vo = CH[name]
        for bt in (0, 2):
            if t0 + bt * B < 104.7: pn(bass, B * 0.7, 0.55, t0 + bt * B, -0.15)
        for bt in (1, 3):
            if t0 + bt * B < 104.7:
                for m in vo: pn(m, B * 0.3, 0.3, t0 + bt * B, 0.12, 0.4)
    for bt, m, d in MEL[1]:
        if T8 + bt * B < 104.7: P(dry, pluck(m2f(m), 0.5, r, max(0.5, d * B * 1.4), 0.55), T8 + bt * B, 0.22, 0.5)
    # the stampede: a scrambling run up and down
    run = [67, 69, 71, 72, 74, 76, 78, 79, 78, 76, 74, 72, 74, 76, 78, 79, 81, 83, 81, 79, 78, 76, 74, 72, 71, 72, 74, 76]
    for i, m in enumerate(run):
        t = 106.5 + i * 0.12
        if t < 109.7: P(dry, pluck(m2f(m), 0.42, r, 0.3, 0.7), t, 0.2 * np.sin(i), 0.45)
    for i in range(14): pn(43 if i % 2 == 0 else 50, 0.15, 0.4, 106.5 + i * 0.24, -0.15, 0.45)
    P(perc, snare(0.6, r, 0.3), 109.72, 0.0, 0.45)  # the door bangs shut
    # inside, packed: a held, uneasy chord ... then ta-da on "Bang Jaja."
    P(padbus, pad([55, 59, 62, 65], 3.4, 0.35, r), 110.15)
    S = 113.6
    for m in (43, 55, 59, 62, 67, 71, 74, 79): pn(m, 2.2, 0.72, S, -0.2 + 0.05 * (m % 8), 0.55)
    P(dry, brass(m2f(31), 0.9, 0.65, r, "tuba"), S, -0.1, 0.55); P(dry, glock(m2f(91), 0.55, r, 2.0), S + 0.02, 0.3, 0.42)
    P(perc, cymbal(0.3, r, 2.0, 0.8), S, 0.1, 0.3)

    wet = convolve_st(dry * 0.5 + padbus * 0.6 + perc * 0.3, make_ir(2.6, 9301, hf=1.2, pre=0.02))
    out = dry * 0.75 + padbus + perc * 0.8 + wet * 0.5
    t = np.arange(out.shape[1]) / SR
    g = np.ones_like(t)
    for a, b in GAPS: g *= np.interp(t, [a - 0.15, a, b, b + 0.04], [1, 0, 0, 1])
    g *= np.interp(t, [0, 0.03, DUR - 0.6, DUR], [0, 1, 1, 0])
    return hp(out * g, 35)[:, : ns(DUR)]


def main(outdir):
    import os
    os.makedirs(outdir, exist_ok=True)
    x = score(); x *= dbg(-23.0 - integrated(x)); x = limit(x, 0.7)
    write_wav(f"{outdir}/petir_music.wav", x)
    print(f"music: {integrated(x):.1f} LUFS, true peak {true_peak(x):.1f} dBTP, {x.shape[1] / SR:.2f}s")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../out/petir/audio")

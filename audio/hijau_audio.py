# Sound effects for "Baju Operasi Hijau" (src/videos/hijau/Film.tsx, 90.5 s). Effects + room tone only: no music,
# no narration, no laughs. The user asked for effects that are NOT annoying and sit under the voice, so everything is
# soft and short: rooms breathe, small things click, ting and swish; nothing loops loudly or beeps hard.
# Cues are global seconds (scene start + local time in Film.tsx; scene starts = T in Film.tsx).
# Usage (from audio/): ../.tools/py/bin/python3 hijau_audio.py ../out/hijau/audio  -> hijau_sfx.wav
import sys
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, reson, colored, smooth_noise, modal, phase, pan, place, write_wav, integrated, true_peak, dbg
from sfx_gen import whoosh, crickets, stroll_step, babble
from instruments import glock, musicbox, m2f
from ketindihan_audio import tick, wuff, squeak, limit

DUR = 90.5; N = ns(DUR)
mono = lambda x: x if np.ndim(x) == 1 else x.mean(0)
fit = lambda x, n: x[:n] if len(x) >= n else np.pad(x, (0, n - len(x)))
T = dict(a1=0, a2=2.233, b1=6.6, b2=11.6, b3=15.3, c1=17.633, c2=21.067, c3=26.9, c4=29.867, d1=32.767, d2=37.0, d3=38.967, e1=41.6, e2=43.333,
         f1=47.867, f2=49.0, f3=53.1, g1=59.533, g2=63.367, h1=68.167, i1=72.467, i2=80.733, i3=84.433, i4=87.0)


def bed(dur, fin=0.25, fout=0.25):
    n = ns(dur); e = np.ones(n); a, b = min(n // 2, ns(fin)), min(n // 2, ns(fout)); e[:a] = np.linspace(0, 1, a); e[n - b:] = np.linspace(1, 0, b); return e


def room(dur, r, bright=380, k=1.0):
    """still room air"""
    n = ns(dur); return lp(colored(n, r, 1.0), bright) * 0.14 * k * bed(dur)


def murmur(dur, r, voices=5, k=1.0):
    """people talking quietly down a corridor (no words)"""
    y = np.zeros(ns(dur))
    for v in range(voices):
        y += fit(mono(babble(dur, r, r.uniform(110, 220), r.uniform(0.9, 1.15), rate=3.6, active=0.5)), len(y)) * r.uniform(0.5, 1.0)
    return lp(y, 1800) * 0.16 * k * bed(dur, 0.4, 0.4)


def drip(r):
    t = tt(0.25); return np.sin(phase(1200 * (1 + 0.6 * np.exp(-t / 0.02)))) * np.exp(-t / 0.05) * 0.12


def clink(r, f=None):
    """a steel instrument touching a tray"""
    f = f or r.uniform(2600, 3600); return modal(0.5, [(f, 0.3, 0.09), (f * 1.52, 0.18, 0.05), (f * 2.7, 0.08, 0.02)], r)


def swish(r, dur=0.5, k=1.0):
    """a cloth or door moving through air"""
    return mono(whoosh(dur, r, peak=dur * 0.45, f_lo=300, f_hi=1600, width=0.9, tail=dur * 0.25, air=0.05)) * 0.6 * k


def ting(r, m=93, k=1.0):
    """a sparkle on a clean surface: a small high bell"""
    return glock(m2f(m), 0.35, r, 1.4) * 0.5 * k


def shimmer(dur, r, k=1.0):
    """glare: a soft high airy swell (no tone)"""
    n = ns(dur); t = np.arange(n) / SR; e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    return bp(colored(n, r, 0.2), 3500, 9000) * e * 0.12 * k


def pop(r, f0=600, f1=1100, k=1.0):
    """a little bubble 'boop' (a ? mark popping up)"""
    t = tt(0.12); f = f0 + (f1 - f0) * (t / 0.12); return np.sin(phase(f)) * np.sin(np.pi * t / 0.12) ** 1.4 * 0.22 * k


def lid_pop(r):
    """a paint tin lid prised off: a dull metal 'tunk' and a tiny suction pop"""
    y = modal(0.5, [(620, 0.25, 0.06), (1480, 0.12, 0.03), (2900, 0.05, 0.015)], r); t = tt(0.5)
    return y + bp(r.standard_normal(len(t)), 400, 2500) * np.exp(-t / 0.008) * 0.25


def stir(dur, r):
    """a stick turning thick paint: a slow sticky slosh"""
    n = ns(dur); t = np.arange(n) / SR; lfo = 0.5 + 0.5 * np.sin(TAU * 0.95 * t)
    return (bp(colored(n, r, 1.0), 150, 900) * (0.2 + 0.5 * lfo) * 0.35 + bp(r.standard_normal(n), 2000, 6000) * (r.random(n) < 0.002) * 0.4) * bed(dur, 0.15, 0.2)


def roll(dur, r, k=1.0):
    """a paint roller on a wall: a soft wet 'srrrk' with tiny sticky crackles"""
    n = ns(dur); t = np.arange(n) / SR; e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7
    wet = bp(colored(n, r, 0.6), 300, 2400) * 0.22; tack = hp(r.standard_normal(n) * (r.random(n) < 0.02), 2500) * 0.18
    return (wet + tack) * e * k


def chalk(dur, r):
    """one chalk stroke: a dry scratchy grain, small squeaks"""
    n = ns(dur); t = np.arange(n) / SR; grain = (0.6 + 0.4 * np.sin(TAU * 55 * t)) * (0.7 + 0.3 * smooth_noise(n, r, 12))
    return bp(r.standard_normal(n), 1800, 6000) * grain * 0.25 * bed(dur, 0.02, 0.05)


def beep(r, k=1.0):
    """a heart monitor, kept very soft and round"""
    t = tt(0.16); return np.sin(TAU * 980 * t) * np.clip(t / 0.01, 0, 1) * np.exp(-np.maximum(t - 0.07, 0) / 0.02) * 0.1 * k


def rub(dur, r):
    """knuckles rubbing tired eyes"""
    n = ns(dur); t = np.arange(n) / SR; return bp(colored(n, r, 0.5), 400, 2500) * (0.5 + 0.5 * np.sin(TAU * 4.5 * t)) * 0.12 * bed(dur, 0.05, 0.1)


def sfx_track():
    r = rng(5150); out = np.zeros((2, N))
    P = lambda x, t, p=0.0, g=1.0: place(out, pan(mono(x), p), t, g)
    # ---- room tone per set (cross-fades at the cuts)
    for a, b, br, k in [(T["a1"], T["a2"], 300, 0.8), (T["b1"], T["d1"], 380, 1.0), (T["d1"], T["d3"], 420, 1.0), (T["d3"], T["e1"], 300, 0.8), (T["e1"], T["e2"], 380, 1.0),
                        (T["f1"], T["i1"], 380, 1.0), (T["i1"], DUR, 520, 1.1)]:
        P(room(b - a + 0.3, r, br, k), a - 0.15, 0.0, 1.0)
    for a, b in [(T["a1"], T["b1"]), (T["d3"], T["e1"]), (T["e2"], T["f1"])]:  # the corridor: people waiting, talking low
        P(murmur(b - a + 0.3, r, 5, 0.9 if a else 0.5), a - 0.15, 0.25, 1.0)
    # ---- A1: the empty white room: one cricket, a tap dripping
    P(crickets(2.0, r, 1) * 0.05 * bed(2.0, 0.3, 0.5), 0.15, -0.3); P(drip(r), 0.55, 0.2); P(drip(r), 1.75, 0.2, 0.8)
    # ---- A2: the newcomer's steps, the peek, steps back; the green door swings open
    for i, tm in enumerate(np.arange(T["a2"] + 0.12, T["a2"] + 1.25, 0.3)): P(hp(stroll_step(r, 0.2), 150) * 0.22, tm, -0.2 + 0.05 * i)
    for tm in (T["a2"] + 2.98, T["a2"] + 3.3): P(hp(stroll_step(r, 0.2), 150) * 0.2, tm, -0.25)
    P(swish(r, 0.7, 0.8), T["a2"] + 2.35, 0.35)
    # ---- B: the 1914 room: the wall clock, steel on a tray now and then, the sheet snap, the wipe + sparkle
    for tm in np.arange(T["b1"] + 0.4, T["c3"], 1.0): P(tick(r, int(tm) % 2 == 1) * 0.05, tm, 0.45)
    for tm in (T["b1"] + 1.6, T["b1"] + 3.4, T["c1"] + 0.6, T["c2"] + 0.9): P(clink(r) * 0.6, tm, -0.1)
    P(swish(r, 0.35, 1.0), T["b2"] + 0.95, 0.3); P(wuff(r) * 0.5, T["b2"] + 1.05, 0.3)
    for i in range(4): P(squeak(r) * 0.06, T["b3"] + 0.35 + i * 0.36, 0.3)
    P(ting(r, 96), T["b3"] + 0.6, 0.35); P(ting(r, 100, 0.7), T["b3"] + 1.0, 0.4)
    # ---- C: the glare swells; the flash; tired eyes; the black cloths land; the spinach idea "ding!"
    P(shimmer(2.6, r), T["c2"] + 1.9); P(ting(r, 98, 0.8), T["c2"] + 2.36, 0.0); P(rub(1.1, r), T["c2"] + 4.45, 0.0)
    for i in range(4): P(wuff(r) * 0.35, T["c3"] + 0.72 + 0.42 * i - 0.12, (-1) ** i * 0.25)
    P(glock(m2f(88), 0.55, r, 1.6) * 0.5, T["c4"] + 1.45, 0.1); P(glock(m2f(95), 0.45, r, 1.6) * 0.4, T["c4"] + 1.5, 0.1)
    # ---- D: the lid, the stir, the rollers (each 0.5 s stroke: up 0.35 s), the floor roller in the wide shot
    P(lid_pop(r), T["d1"] + 0.3, 0.2); P(stir(1.0, r), T["d1"] + 0.55, 0.1)
    for k in range(6):
        t0 = 34.3 + 0.5 * k
        if t0 < T["d2"] - 0.1: P(roll(0.34, r, 0.9 if t0 < 35.6 else 0.5), t0, 0.15)
    P(roll(1.3, r, 0.6), 35.65, -0.3)
    P(ting(r, 91, 0.6), T["d2"] + 1.0, 0.0)  # the bright upper wall
    # ---- D3: into the white room again: the cricket is still there
    P(crickets(1.6, r, 1) * 0.045 * bed(1.6, 0.3, 0.4), T["d3"] + 0.9, -0.2)
    # ---- E: a pleased nod; the chalk tally; the 'KOSONG' tag sways
    P(chalk(0.22, r), 44.05, 0.3); P(chalk(0.2, r), 44.4, 0.3); P(tick(r) * 0.08, 44.75, 0.3)
    # ---- F: "?" pops; the afterimage appears (a soft ghost shimmer + a small chime on "Hijau.")
    for i in range(3): P(pop(r, 520 + 140 * i, 900 + 180 * i), T["f1"] + 0.05 + 0.13 * i, -0.3 + 0.3 * i)
    for tm in np.arange(T["f2"] + 0.2, T["f3"], 1.0): P(tick(r, int(tm) % 2 == 1) * 0.045, tm, 0.45)
    P(shimmer(2.2, r, 0.7), 54.6); P(musicbox(m2f(84), 0.4, r, 1.6) * 0.45, 56.74, 0.0); P(musicbox(m2f(91), 0.3, r, 1.6) * 0.35, 56.9, 0.1)
    # ---- G: the glare again, the flash, rubbing eyes; then the calm green room
    P(shimmer(1.6, r, 1.1), T["g1"] + 0.1); P(ting(r, 98, 0.8), 60.45, 0.0); P(rub(1.0, r), T["g1"] + 2.62, 0.0)
    # ---- H: "try it": a soft clock tick while you stare, a whoosh to the white wall
    for tm in np.arange(68.93, 70.75, 0.5): P(tick(r, int(tm * 2) % 2 == 1) * 0.08, tm, 0.0)
    P(swish(r, 0.45, 0.8), 70.6, 0.0); P(ting(r, 93, 0.5), 70.85, 0.0)
    # ---- I: today: the year counter rolls; soft monitor beeps; the last sparkle on the surgeon's eye
    tm = T["i1"] + 0.2; step = 0.11
    while tm < 74.0: P(tick(r) * 0.06, tm, 0.0); tm += step; step = max(0.045, step * 0.93)
    P(ting(r, 91, 0.6), 74.02, 0.0)
    for tm in np.arange(T["i1"] + 0.5, DUR - 0.5, 0.86): P(beep(r, 0.5 if tm < T["i3"] else 0.35), tm, -0.35)
    P(ting(r, 100, 0.8), T["i4"] + 1.4, 0.15)
    # ---- a few soft whooshes on the big camera moves
    for tm, d in ((T["b1"] - 0.15, 0.9), (T["d1"] + 1.4, 0.5), (T["d1"] + 2.75, 0.6), (T["d3"] + 0.2, 1.0), (T["e2"] + 1.8, 0.9), (T["i1"] - 0.2, 1.0)):
        P(swish(r, d, 0.5), tm, 0.0)
    out[:, -ns(0.6):] *= np.linspace(1, 0, ns(0.6))
    return hp(out, 40)


def main(outdir):
    import os
    os.makedirs(outdir, exist_ok=True)
    x = sfx_track(); x *= dbg(-26.0 - integrated(x)); x = limit(x, 0.6)
    write_wav(f"{outdir}/hijau_sfx.wav", x)
    print(f"sfx: {integrated(x):.1f} LUFS, true peak {true_peak(x):.1f} dBTP, {x.shape[1] / SR:.2f}s")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../out/hijau/audio")

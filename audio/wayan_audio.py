# Sound for "Telepon Pak Wayan" (src/videos/wayan/Film.tsx, 126 s): effects + ambience + an original felt-piano score,
# mixed under the user's narration (voice/wayan/voice.wav, word times out/wayan/words_mitra.json).
# Cues are global seconds (scene start + local time in Film.tsx); v2 scenes (pool villa, mitra office, villa night, restaurant). The phone's buzz follows the picture exactly: it
# shakes while sin(9 * local_t) > -0.3 (phoneFlat / phoneAt in Film.tsx), the ringtone loops every 2 s while it rings.
# Levels like the approved Pilot final: voice loudest, effects 8 LU under (ducked 4 dB while talking), music 14 LU
# under (ducked 5 dB), mix -15 LUFS, limited at -3.2 dB sample peak (about -2 dBTP).
#   cd audio && ../.tools/py/bin/python3 wayan_audio.py   -> out/wayan/audio/{sfx,music,mix}.wav
import json, os
import numpy as np
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, reson, colored, smooth_noise, pan, place, widen, phase, make_ir,
                 convolve_st, read_wav, write_wav, integrated, true_peak, momentary_max, short_term, dbg)
from sfx_gen import whoosh, breeze, bird_chirps, crickets, stroll_step, babble, clink, creak
from ketindihan_audio import thud, limit
from garam_music import duck_curve
from pilot_music import piano, pad, m2f

DUR = 126.0; N = ns(DUR)
D = "../out/wayan/audio"
mono = lambda x: x if np.ndim(x) == 1 else x[0]
fit = lambda x, n: x[:n] if len(x) >= n else np.pad(x, (0, n - len(x)))


def env(n, pts):
    return np.interp(np.arange(n) / SR, [p[0] for p in pts], [p[1] for p in pts])


def span(buf, x, t0, t1, gain=1.0, fin=0.25, fout=0.25):
    """put a bed x (mono or stereo) between t0 and t1 with short fades"""
    n = ns(t1 - t0); x = x if np.ndim(x) == 2 else np.stack([x, x]); x = x[:, :n]
    e = np.interp(np.arange(x.shape[1]) / SR, [0, fin, max(fin, (t1 - t0) - fout), t1 - t0], [0 if fin else 1, 1, 1, 0 if fout else 1])
    place(buf, x * e, t0, gain)


# ---------------------------------------------------------------- the phone
def marimba(m, vel, r):
    f = m2f(m); t = tt(0.9)
    y = np.sin(TAU * f * t) * np.exp(-t / 0.28) + 0.35 * np.sin(TAU * 4 * f * t) * np.exp(-t / 0.05) + 0.12 * np.sin(TAU * 10 * f * t) * np.exp(-t / 0.012)
    return y * vel * np.clip(t / 0.002, 0, 1)


def ringtone(r):
    """an original two-bar marimba ringtone (2.0 s): bright, a little insistent"""
    y = np.zeros(ns(2.0))
    for bt, m in [(0, 79), (0.125, 83), (0.25, 86), (0.5, 83), (0.75, 79), (1.0, 79), (1.125, 83), (1.25, 86), (1.375, 88), (1.5, 86)]:
        x = marimba(m, 0.5, r); i = ns(bt); y[i:i + len(x)] += x[: len(y) - i]
    return y


def buzz(dur, r, surface=1.0, t0=0.0):
    """the phone vibrating: 170 Hz motor, rattling on the table while sin(9 t) > -0.3 (t = scene-local time)"""
    n = ns(dur); t = np.arange(n) / SR + t0
    gate = lp((np.sin(9 * t) > -0.3).astype(float), 60, 1)
    motor = np.sin(TAU * 172 * t) + 0.5 * np.sign(np.sin(TAU * 172 * t)) * 0.3
    rat = reson(r.standard_normal(n) * (np.sin(TAU * 172 * t) > 0.92), 900, 6) * 0.08 * surface + hp(r.standard_normal(n), 2500) * 0.01 * surface
    return lp(motor * 0.08 + rat, 3500) * gate


def ringing(buf, t0, t1, local0, r, tone=1.0, surface=1.0, muffle=None):
    """the phone ringing from global t0 to t1 (scene-local time local0 at t0)"""
    d = t1 - t0; y = buzz(d, r, surface, local0) * 1.0; rt = ringtone(r); k = 0.0
    while k < d:
        i = ns(k); y[i:i + len(rt)] += rt[: max(0, len(y) - i)] * 0.55 * tone; k += 2.0
    if muffle: y = lp(y, muffle)
    span(buf, y, t0, t1, 1.0, 0.02, 0.06)


def tap(r, k=1.0):  # a finger on glass
    t = tt(0.04); return (hp(r.standard_normal(len(t)), 1800) * np.exp(-t / 0.004) * 0.3 + np.sin(TAU * 260 * t) * np.exp(-t / 0.008) * 0.2) * k


# ---------------------------------------------------------------- places
def sea(dur, r, k=1.0):
    """small waves on the beach: swells every ~6 s, foam hiss, low wash"""
    n = ns(dur); t = np.arange(n) / SR; out = np.zeros((2, n))
    for ch in range(2):
        sw = 0.35 + 0.65 * np.clip(np.sin(TAU * t / (5.8 + 0.6 * ch) + r.uniform(0, 6)) * 0.5 + 0.5, 0, 1) ** 2
        out[ch] = (bp(colored(n, r, 0.6), 300, 3800, 1) * sw * 0.5 + lp(colored(n, r, 1.6), 220) * 0.35) * k
    return out


def murmur(dur, r, voices=6, k=1.0):
    y = np.zeros(ns(dur))
    for v in range(voices):
        y += fit(mono(babble(dur, r, r.uniform(100, 230), r.uniform(0.9, 1.15), rate=4.0, active=0.55)), len(y)) * r.uniform(0.5, 1.0)
    return lp(y, 1800) * 0.2 * k


def cutlery(dur, r, rate=0.9):
    y = np.zeros(ns(dur)); tm = r.uniform(0.3, 1.0)
    while tm < dur - 0.3:
        c = mono(clink(r, r.uniform(2400, 4200), 0.1, 0.8)) * r.uniform(0.1, 0.3); i = ns(tm); y[i:i + len(c)] += c[: len(y) - i]; tm += r.exponential(1 / rate) + 0.2
    return y


def traffic(dur, r, k=1.0, muffle=None):
    n = ns(dur); t = np.arange(n) / SR
    y = lp(colored(n, r, 1.4), 700) * (0.7 + 0.3 * smooth_noise(n, r, 0.3)) * 0.4
    tm = r.uniform(0.2, 1.0)
    while tm < dur:  # scooters passing
        L = r.uniform(1.6, 2.6); s = tt(L); u = s / L; f = 95 * (1 + 0.25 * u) * (1.08 - 0.16 * (u > 0.5))
        sc = (np.sin(phase(f)) + 0.6 * np.sin(phase(f * 2)) + 0.3 * np.sin(phase(f * 3))) * np.exp(-((u - 0.5) / 0.22) ** 2) * 0.12
        sc += bp(r.standard_normal(len(s)), 600, 3000) * np.exp(-((u - 0.5) / 0.22) ** 2) * 0.03
        i = ns(tm); y[i:i + len(sc)] += sc[: max(0, n - i)]; tm += r.uniform(1.2, 3.0)
    if muffle: y = lp(y, muffle)
    return y * k


def car_by(dur, r, t_pass):
    """the taxi coming towards the camera, loudest at t_pass"""
    n = ns(dur); t = np.arange(n) / SR; g = 1 / (1 + ((t - t_pass) / 0.9) ** 2)
    y = (lp(colored(n, r, 1.2), 900) * 0.6 + np.sin(phase(np.full(n, 62.0) * (1 + 0.04 * np.tanh((t_pass - t) * 2)))) * 0.2) * g
    return y


def cabin(dur, r, k=1.0):
    n = ns(dur); t = np.arange(n) / SR
    return (lp(colored(n, r, 1.6), 260) * 0.5 + hp(lp(colored(n, r, 0.6), 1400), 300) * 0.06 + np.sin(TAU * 44 * t) * 0.02) * k


def room(dur, r, k=1.0, bright=380):
    n = ns(dur); return (lp(colored(n, r, 1.0), bright) * 0.16 + np.sin(TAU * 120 * np.arange(n) / SR) * 0.003) * k


def typing(dur, r, rate=7.0, k=1.0):
    y = np.zeros(ns(dur)); tm = r.uniform(0, 0.5)
    while tm < dur - 0.1:
        burst = r.integers(4, 14)
        for j in range(burst):
            c = tap(r, r.uniform(0.15, 0.3)); c = lp(c, 3500); i = ns(tm); y[i:i + len(c)] += c[: len(y) - i]; tm += r.uniform(0.07, 0.16)
        tm += r.exponential(1.5) + 0.4
    return y * k


def ticks(dur, r, every=1.0, k=1.0):
    y = np.zeros(ns(dur)); tm = 0.0; c = np.zeros(ns(0.03)); c[0] = 1; c = reson(c, 3100, 30) * 0.12 + reson(c, 1500, 20) * 0.05
    while tm < dur:
        i = ns(tm); y[i:i + len(c)] += c[: len(y) - i] * k; tm += every
    return y


def steps(times, r, k=1.0):
    y = np.zeros(N)
    for tm in times:
        s = stroll_step(r, 0.3); s = hp(s, 120); i = ns(tm); y[i:i + len(s)] += s[: N - i] * k
    return y


def sting(r):
    """the news lands: a low soft boom and a bright shimmer (felt, not loud)"""
    t = tt(2.2); y = np.sin(phase(55 * (1 - 0.2 * t / 2.2))) * np.exp(-t / 0.5) * 0.5
    for f in (1568, 2093, 2637): y += np.sin(TAU * f * t + r.uniform(0, 6)) * np.exp(-t / 0.9) * 0.04 * np.clip(t / 0.05, 0, 1)
    return y


def chair(r, up=True):
    return mono(creak(0.45, r, 120 if up else 160, 220 if up else 110, scale=0.6)) * 0.5


# ---------------------------------------------------------------- v2 extras
def fire(dur, r, k=1.0):
    """a small fire pit: soft roar + random crackles and pops"""
    n = ns(dur); y = lp(colored(n, r, 1.2), 500) * 0.12 * (0.8 + 0.2 * smooth_noise(n, r, 0.8))
    tm = r.uniform(0, 0.2)
    while tm < dur - 0.05:
        L = r.uniform(0.004, 0.02); c = hp(r.standard_normal(ns(L)), r.uniform(1200, 3500)) * np.exp(-tt(L) / (L / 3)) * r.uniform(0.05, 0.3)
        i = ns(tm); y[i:i + len(c)] += c[: n - i]; tm += r.exponential(0.09)
    return y * k


def pool(dur, r, k=1.0):
    """an infinity pool: the overflow edge trickling + small laps"""
    n = ns(dur); out = np.zeros((2, n))
    for ch in range(2):
        out[ch] = (bp(colored(n, r, 0.4), 900, 6000, 1) * 0.12 * (0.7 + 0.3 * smooth_noise(n, r, 1.2)) + lp(colored(n, r, 1.5), 300) * 0.1) * k
    return out


def door(r):
    """a glass office door closing: soft swish + latch"""
    t = tt(0.6); y = bp(r.standard_normal(len(t)), 300, 2500) * np.sin(np.pi * np.clip(t / 0.45, 0, 1)) * 0.05
    c = np.zeros(ns(0.08)); c[0] = 1; i = ns(0.45); lat = reson(c, 2200, 25) * 0.15 + reson(c, 700, 15) * 0.1; y[i:i + len(lat)] += lat[: len(y) - i]
    return y


def sfx_track():
    r = rng(2611); out = np.zeros((2, N))
    # BALI BEACH CAFE, DAY 0-16.87
    a, b = 0.0, 16.87; d = b - a
    span(out, sea(d, r, 0.9), a, b, 1.0, 0.02, 0.3); span(out, breeze(d, r, 0.25), a, b, 1.0, 0.02, 0.3)
    span(out, widen(bird_chirps(d, r, 0.25, "sparrow") * 0.05, r, 9, 0.8), a, b); span(out, widen(murmur(d, r, 6, 0.6), r, 13, 0.7), a, b)
    span(out, widen(cutlery(d, r, 0.5), r, 9, 0.7), a, b, 0.6)
    # BALI MARKET, DAY 16.87-33.74 (v3): a busy lane (voices), breeze in the sarongs, sparrows, the couple's steps
    a, b = 16.87, 33.74; d = b - a
    span(out, widen(murmur(d, r, 14, 0.85), r, 13, 0.8), a, b, 1.0, 0.3, 0.3); span(out, breeze(d, r, 0.3), a, b, 1.0, 0.3, 0.3)
    span(out, widen(bird_chirps(d, r, 0.3, "sparrow") * 0.05, r, 9, 0.8), a, b, 1.0, 0.3, 0.3)
    place(out, steps([16.95 + 0.52 * i for i in range(7)], r, 0.5), 0.0); place(out, steps([17.2 + 0.5 * i for i in range(8)], r, 0.35), 0.0)  # the two walking up the lane
    place(out, steps([18.0 + 0.55 * i for i in range(26)], r, 0.12), 0.0)  # people strolling past, softer
    ringing(out, 0.0, 6.67, 0.0, r, 1.0, 1.0)            # S1
    ringing(out, 13.49, 31.02, 0.0, r, 1.0, 1.0)         # S3 + S4 (the phone keeps ringing in his hand at the market)
    ringing(out, 31.02, 33.74, 31.02 - 13.49, r, 0.55, 0.4, muffle=900)  # S5 still ringing, now in his pocket
    place(out, pan(mono(clink(r, 3300, 0.6, 1.2)) * 0.6, 0.0), 11.97)    # S2 the toast at the beach
    place(out, pan(mono(lp(clink(r, 620, 0.25, 0.5), 1400)) * 0.5, 0.1), 32.26)  # S5 the two coconuts bump (a soft knock, not glass)
    # STREET, DUSK 33.74-37.15: city + the taxi coming at the camera
    span(out, widen(traffic(3.41, r, 1.0), r, 15, 0.8), 33.74, 37.15, 1.0, 0.4, 0.02); span(out, widen(car_by(3.41, r, 3.6) * 0.8, r, 9, 0.5), 33.74, 37.15, 1.0, 0.3, 0.02)
    # TAXI, INSIDE: 37.15-53.41 and 57.58-63.2
    for a, b in ((37.15, 53.41), (57.58, 63.2)):
        span(out, cabin(b - a, r, 1.0), a, b, 1.0, 0.02, 0.2); span(out, widen(traffic(b - a, r, 0.6, muffle=700), r, 15, 0.6), a, b, 1.0, 0.02, 0.2)
    ringing(out, 37.15, 47.36, 0.0, r, 1.0, 0.3)          # S7-S10 until he answers
    place(out, pan(tap(r, 1.0), 0.0), 47.1)              # he swipes to answer
    place(out, pan(sting(r), 0.0), 52.02, 0.9)           # S11: "Mitra Senior"
    # COMMITTEE 53.41-57.58
    span(out, room(4.17, r, 1.0, 500), 53.41, 57.58, 1.0, 0.15, 0.15); span(out, widen(murmur(4.17, r, 3, 0.25), r, 13, 0.6), 53.41, 57.58, 1.0, 0.2, 0.2)
    # FLASHBACK: a soft whoosh into the past, the office, the five days
    place(out, widen(whoosh(1.2, r, 0.5, 300, 1800), r, 13, 0.6), 62.6, 0.5)
    span(out, room(17.84, r, 1.0), 63.2, 81.04, 1.0, 0.4, 0.3)
    span(out, widen(typing(5.8, r, k=0.6), r, 11, 0.7), 63.2, 69.46, 1.0, 0.3, 0.1)
    span(out, widen(murmur(5.8, r, 4, 0.35), r, 13, 0.7), 63.2, 69.46, 1.0, 0.3, 0.1)
    place(out, steps([63.6 + 0.4 * i for i in range(12)], r, 0.35), 0.0)  # colleagues walking the aisle
    tl = ticks(5.18, r, 0.12, 0.8) + lp(widen(whoosh(5.18, r, 0.5, 200, 1200), r, 9, 0.4)[0], 1500) * 0.3  # time-lapse: the clock races
    span(out, tl, 69.46, 74.64, 1.0, 0.1, 0.1)
    place(out, steps([69.6 + 0.2 * i for i in range(24)], r, 0.2), 0.0)   # fast commuters in the time-lapse
    for k in range(5):                                   # the phone picked up and put down every 1.1 s
        place(out, pan(thud(r, 0.12) * 0.25, -0.1), 69.46 + k * 1.1 + 0.6)
    for tm in (75.2, 75.9, 76.5): place(out, pan(tap(r, 0.7), 0.0), tm)   # S16 settings taps
    place(out, pan(chair(r, True), 0.1), 77.95); place(out, steps([78.4, 78.8], r, 0.6), 0.0); place(out, pan(chair(r, False), 0.1), 80.5)
    span(out, ticks(3.5, r, 1.0, 0.7), 81.04, 84.54, 1.0, 0.05, 0.05)       # S18: only the clock (silence)
    span(out, room(3.5, r, 0.35), 81.04, 84.54, 1.0, 0.1, 0.2)
    # CORRIDOR 84.54-91.15: steps, the colleague's handshake, the shock
    span(out, room(6.61, r, 1.0, 900), 84.54, 91.15, 1.0, 0.2, 0.2)
    place(out, steps([84.6 + 0.42 * i for i in range(4)], r, 0.8), 0.0); place(out, steps([84.7 + 0.45 * i for i in range(3)], r, 0.5), 0.0)
    place(out, steps([85.0 + 0.5 * i for i in range(10)], r, 0.3), 0.0)    # other people passing
    place(out, pan(thud(r, 0.4) * 0.2, 0.0), 86.84)
    # S20 the phone that never rang
    span(out, room(3.53, r, 0.4), 91.15, 94.68, 1.0, 0.1, 0.05); span(out, ticks(3.53, r, 1.0, 0.6), 91.15, 94.68, 1.0, 0.02, 0.05)
    # S21 THE MITRA OFFICE 94.68-101.4: a calm, expensive room; the assistant walks out, the glass door closes
    span(out, room(6.72, r, 0.8, 600), 94.68, 101.4, 1.0, 0.3, 0.5); span(out, widen(murmur(6.72, r, 3, 0.12), r, 13, 0.6), 94.68, 101.4, 1.0, 0.3, 0.5)
    place(out, steps([96.75 + 0.5 * i for i in range(5)], r, 0.5), 0.0); place(out, pan(door(r), 0.2), 99.0)
    # S22a / S22c VILLA, NIGHT 101.4-105.47 and 109.71-114: crickets, the fire pit, the lit pool, the sea far off
    for a, b in ((101.4, 105.47), (109.71, 114.0)):
        d = b - a
        span(out, widen(crickets(d, r, 3) * 0.04, r, 11, 0.8), a, b, 1.0, 0.4, 0.4); span(out, widen(fire(d, r, 1.0), r, 7, 0.4), a, b, 1.0, 0.4, 0.4)
        span(out, pool(d, r, 0.6), a, b, 1.0, 0.4, 0.4); span(out, sea(d, r, 0.3), a, b, 1.0, 0.4, 0.4)
    place(out, pan(mono(clink(r, 1900, 0.2, 0.5)) * 0.18, -0.1), 104.35)   # the cup back on its saucer
    place(out, steps([111.3 + 0.5 * i for i in range(6)], r, 0.45), 0.0)  # his wife walks out
    # S22b THE OFFICE AT NIGHT 105.47-109.71: almost silent, the clock, the hum of one lamp
    span(out, room(4.24, r, 0.5, 300), 105.47, 109.71, 1.0, 0.4, 0.4); span(out, ticks(4.24, r, 1.0, 0.55), 105.47, 109.71, 1.0, 0.1, 0.3)
    # S23 FANCY RESTAURANT 114-126: soft murmur, cutlery on china, the phone slid away, the toast
    span(out, widen(murmur(12.0, r, 7, 0.4), r, 13, 0.7), 114.0, 126.0, 1.0, 0.5, 2.0); span(out, widen(cutlery(12.0, r, 0.6), r, 9, 0.7), 114.0, 126.0, 0.45, 0.5, 2.0)
    span(out, room(12.0, r, 0.6, 700), 114.0, 126.0, 1.0, 0.5, 2.0)
    place(out, pan(bp(r.standard_normal(ns(1.0)), 800, 5000) * 0.05 * np.sin(np.pi * tt(1.0) / 1.0), -0.2), 116.6)  # the phone slid across the cloth
    place(out, pan(mono(clink(r, 3600, 0.7, 1.3)) * 0.6, 0.0), 121.17)    # wine glasses
    # transitions: a whoosh on the big crane moves
    place(out, widen(whoosh(1.0, r, 0.4, 300, 2000), r, 13, 0.6), 7.2, 0.25); place(out, widen(whoosh(1.2, r, 0.4, 300, 2000), r, 13, 0.6), 16.9, 0.2)
    place(out, widen(whoosh(1.2, r, 0.35, 300, 1800), r, 13, 0.6), 114.1, 0.2)
    out[:, ns(124.4):] *= np.linspace(1, 0, N - ns(124.4))
    return out


# ---------------------------------------------------------------- music (own composition)
# 72 bpm, 4/4, one bar = 3.333 s, 38 bars = 126.7 s. A bars 0-9 holiday, light (0-33.3); B 10-18 the taxi and the
# news, a lift on bar 15 (50 s); C 19-27 the past: sparse, a pad, minor (63.3-93.3); D 28-37 the answer, warm, ends on
# a ringing chord.
BPM = 72.0; BEAT = 60.0 / BPM; BAR = 4 * BEAT
CH = {"C": (36, [52, 55, 60]), "Am7": (45, [55, 60, 64]), "Fmaj7": (41, [57, 60, 64]), "G": (43, [55, 59, 62]), "Em7": (40, [55, 59, 62]),
      "Dm7": (38, [53, 57, 60]), "Gsus": (43, [55, 60, 62]), "F": (41, [57, 60, 65]), "Am": (45, [57, 60, 64]), "E7": (40, [56, 59, 62]),
      "Cmaj7": (36, [52, 55, 59]), "Fadd9": (41, [55, 57, 60])}
BARS = ["C", "Am7", "Fmaj7", "G", "C", "Am7", "Fmaj7", "Gsus", "Fmaj7", "G",
        "Am7", "Em7", "Fmaj7", "C", "Dm7", "Fmaj7", "G", "Gsus", "G",
        "Am", "Fmaj7", "Dm7", "E7", "Am", "Fmaj7", "Dm7", "E7", "Am",
        "F", "G", "Em7", "Am7", "Fmaj7", "C", "Dm7", "Gsus", "Fadd9", "Cmaj7"]
MEL = {2: [(0, 76, 1), (1, 77, 1), (2, 79, 2)], 3: [(0, 79, 1.5), (1.5, 77, 0.5), (2, 74, 2)], 4: [(0, 72, 2), (2, 76, 2)],
       5: [(0, 76, 1), (1, 74, 1), (2, 72, 2)], 6: [(0, 72, 1), (1, 74, 1), (2, 76, 1), (3, 77, 1)], 7: [(0, 74, 3)],
       8: [(0, 72, 1), (1, 76, 1), (2, 81, 2)], 9: [(0, 79, 4)],
       11: [(1, 71, 1.5), (2.5, 72, 1.5)], 12: [(0, 76, 2), (2, 72, 2)], 13: [(1, 76, 3)],
       15: [(0, 81, 1), (1, 79, 1), (2, 77, 1), (3, 76, 1)], 16: [(0, 79, 2), (2, 83, 2)], 17: [(0, 84, 4)],
       20: [(1, 72, 3)], 22: [(1, 71, 2), (3, 68, 1)], 23: [(0, 69, 4)], 25: [(1, 74, 1.5), (2.5, 72, 1.5)], 26: [(0, 71, 4)],
       29: [(0, 74, 1), (1, 76, 1), (2, 79, 2)], 30: [(0, 79, 1.5), (1.5, 76, 0.5), (2, 74, 2)], 31: [(0, 72, 1), (1, 76, 1), (2, 79, 2)],
       32: [(0, 81, 2), (2, 79, 2)], 33: [(0, 76, 4)], 34: [(0, 77, 1), (1, 76, 1), (2, 74, 2)], 35: [(0, 74, 1), (1, 76, 1), (2, 79, 2)],
       36: [(0, 81, 2), (2, 79, 2)], 37: [(0, 84, 4)]}
LH_A = [(0, -1, 3.5), (0.5, 0, 1.5), (1.0, 1, 1.0), (2.0, 2, 1.5), (2.5, 1, 1.0)]
LH_C = [(0, -1, 4.0), (1.5, 0, 2.0), (2.5, 1, 1.5)]


def music():
    r = rng(1126); dur = DUR; dry = np.zeros((2, ns(dur + 6))); padbus = np.zeros_like(dry)
    for b, name in enumerate(BARS):
        t0 = b * BAR; sec = "A" if b < 10 else "B" if b < 19 else "C" if b < 28 else "D"
        bass, vo = CH[name]; lh = LH_C if sec == "C" else LH_A; vk = {"A": 0.68, "B": 0.7, "C": 0.52, "D": 0.74}[sec]
        if b in (15, 16, 17): vk *= 1.1
        for bt, vi, d in lh:
            m = bass if vi < 0 else vo[vi]; vel = vk * (0.95 if vi < 0 else 0.6) * r.uniform(0.9, 1.05)
            place(dry, pan(piano(m, d * BEAT, vel, r), -0.25 + 0.12 * (vi + 1)), t0 + bt * BEAT + r.normal(0, 0.008), 0.6)
        for bt, m, d in MEL.get(b, []):
            place(dry, pan(piano(m, d * BEAT, vk * r.uniform(0.85, 1.0), r), 0.18), t0 + bt * BEAT + r.normal(0, 0.006), 0.8)
        if sec == "C" or b >= 35:
            place(padbus, pan(pad([bass + 12] + vo, BAR + 1.2, 0.8 if sec == "C" else 0.6, r), 0.0), t0 - 0.2)
    wet = convolve_st(dry * 0.5 + padbus * 0.6, make_ir(3.4, 91, hf=1.3, pre=0.02))
    out = dry * 0.72 + padbus + wet * 0.55
    t = np.arange(out.shape[1]) / SR; out *= np.interp(t, [0, 0.02, dur - 2.5, dur], [0, 1, 1, 0])
    return hp(out, 35)[:, :N]


def main():
    os.makedirs(D, exist_ok=True)
    voice, sr = read_wav("../voice/wayan/voice.wav"); assert sr == SR, sr
    if voice.ndim == 1: voice = np.stack([voice, voice])
    if voice.shape[0] == 1: voice = np.vstack([voice, voice])
    voice = np.pad(voice, ((0, 0), (0, max(0, N - voice.shape[1]))))[:, :N]
    words = json.load(open("../out/wayan/words_mitra.json"))
    lv = integrated(voice)
    sfx = sfx_track(); sfx *= dbg(lv - 8.0 - integrated(sfx)); sfx = sfx * duck_curve(words, N, depth_db=-4.0)
    sfx = limit(sfx, dbg(true_peak(voice) - 3.0), 0.004, 0.08)
    mus = music(); mus *= dbg(lv - 14.0 - integrated(mus)); mus = mus * duck_curve(words, N, depth_db=-5.0)
    mix = voice + sfx + mus; g = dbg(-15.0 - integrated(mix)); mix = limit(mix * g, dbg(-3.2), 0.004, 0.1)
    write_wav(f"{D}/sfx.wav", sfx * g); write_wav(f"{D}/music.wav", mus * g); write_wav(f"{D}/mix.wav", mix)
    for name, x in (("voice", voice * g), ("sfx", sfx * g), ("music", mus * g), ("mix", mix)):
        print(f"{name:6s} {integrated(x):6.1f} LUFS  momentary max {momentary_max(x):6.1f}  TP {true_peak(x):5.1f}")
    st = {k: short_term(x) for k, x in (("v", voice * g), ("s", sfx * g), ("m", mus * g))}
    for i in range(0, len(st["v"]), 100):
        print(f"{i / 10:5.1f}s  voice {st['v'][i]:6.1f}  sfx {st['s'][i]:6.1f}  music {st['m'][i]:6.1f}")


if __name__ == "__main__":
    main()

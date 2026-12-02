# Sound effects for "Gigi Rendah di KM 100" (src/videos/cipularang/Film.tsx, 118.8 s). Effects + ambience only: no
# music, no narration, no laughs. Cues are global seconds (scene start + local time in Film.tsx).
# The one sound the story hangs on is Darto's low-gear EXHAUST-BRAKE ROAR ("brrrr"): it is built once (roar()) and
# comes back on Darto all film and, at the end, on Rudi's truck (the callback). Rudi's truck in neutral = a low idle
# under rising wind and a brake squeal that gets worse KM by KM.
# Usage (from audio/): ../.tools/py/bin/python3 cip_audio.py ../out/cipularang/audio  -> cip_sfx.wav
import sys
import numpy as np
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, resbank, colored, smooth_noise, pan, place, widen, phase, shape,
                 write_wav, integrated, true_peak, momentary_max, dbg)
from sfx_gen import whoosh, bird_chirps, crickets, breeze, babble, rattle
from ketindihan_audio import thud, limit
from pilot_audio import murmur, click

DUR = 118.8
mono = lambda x: x if np.ndim(x) == 1 else x.mean(0)


def env(n, pts):
    return np.interp(np.arange(n) / SR, [p[0] for p in pts], [p[1] for p in pts])


def fit(x, n):
    return x[:n] if len(x) >= n else np.pad(x, (0, n - len(x)))


def curve(n, v):
    """a constant, or [(t, value)] points"""
    return env(n, v) if isinstance(v, (list, tuple)) else np.full(n, float(v))


# ---------------------------------------------------------------- the trucks
def diesel(dur, r, rpm, gain=1.0, exh=0.0, muffle=None, rough=1.0):
    """a six-cylinder truck diesel: firing pulses at rpm/20 Hz (3 per turn), uneven cylinders, a gritty top.
    exh 0..1 blends in the exhaust brake: a raspy, throaty 'brrrr' that the firing rate chops (Darto's sound)."""
    n = ns(dur); R = curve(n, rpm); G = curve(n, gain); E = curve(n, exh)
    f = R / 20.0 * (1 + 0.008 * smooth_noise(n, r, 3)); ph = phase(f)
    pulse = (0.5 + 0.5 * np.cos(ph)) ** 6
    uneven = 1 + 0.2 * np.cos(ph / 3 + 0.7) + 0.12 * np.cos(ph / 6 + 2.0)
    body = lp(pulse * uneven, 700) * 1.1 + np.sin(ph) * 0.18 + np.sin(ph / 3) * 0.1
    grit = bp(r.standard_normal(n), 150, 2400) * pulse * 0.45 * rough
    rasp = bp(r.standard_normal(n), 140, 1100) * (0.25 + 1.5 * pulse * uneven) + lp(pulse, 320) * 0.7
    y = (body + grit) * (1 - 0.45 * E) + rasp * E * 1.25
    y = hp(np.tanh(y * 1.3), 28)
    if muffle:
        y = lp(y, muffle)
    return y * G


def roar(dur, r, gain=1.0, rpm=2300, muffle=None):
    """Darto (and, at the end, Rudi): low gear, exhaust brake on, engine held at ~2300 rpm"""
    return diesel(dur, r, rpm, gain, 1.0, muffle)


def idle(dur, r, gain=1.0, muffle=None):
    """a truck rolling in neutral: the engine just ticks over"""
    return diesel(dur, r, 650, gain, 0.0, muffle, rough=0.6)


def tyres(dur, r, kmh, gain=1.0, bright=1.0):
    """tyre roar and road rumble, growing with speed; wind rushes in above ~70 km/h"""
    n = ns(dur); v = curve(n, kmh) / 100.0; lo, hi = float(v.min()), float(v.max())
    base = colored(n, r, 1.4); a = lp(base, 220 + 500 * lo * bright)  # the filters take one cutoff: blend a slow and a fast one
    m = (v - lo) / (hi - lo) if hi - lo > 1e-3 else np.zeros(n); b = lp(base, 220 + 500 * hi * bright) if hi - lo > 1e-3 else a
    roll = (a * (1 - m) + b * m) * (0.4 + 0.8 * v)
    wind = bp(colored(n, r, 0.8), 300, 2600 + 1800 * hi) * np.clip((v - 0.45) * 1.6, 0, 1.6) ** 1.6 * 0.8
    gust = 1 + 0.25 * smooth_noise(n, r, 0.7)
    return (roll + wind * gust) * curve(n, gain)


def squeal(dur, r, pts, f0=2650):
    """brakes riding hot: a wavering metal squeal over a dry hiss (pts: level over time)"""
    n = ns(dur); e = env(n, pts); f = f0 * (1 + 0.02 * smooth_noise(n, r, 4) + 0.006 * np.sin(phase(np.full(n, 6.5))))
    tone = np.sin(phase(f)) * (0.55 + 0.45 * smooth_noise(n, r, 11)) + 0.35 * np.sin(phase(f * 1.51)) * smooth_noise(n, r, 5)
    hiss = bp(r.standard_normal(n), 2500, 9000) * 0.35 * (0.6 + 0.4 * smooth_noise(n, r, 3))
    return (tone * 0.18 + hiss) * e


def sizzle(dur, r, pts):
    """smoke off hot drums: a fizzing hiss with crackles"""
    n = ns(dur); e = env(n, pts); y = hp(colored(n, r, 0.3), 2200) * 0.35 * (0.7 + 0.3 * smooth_noise(n, r, 8))
    imp = np.zeros(n); m = int(60 * dur); imp[r.integers(0, n, m)] = r.uniform(0.2, 1.0, m)
    return (y + hp(resbank(imp, [(3500, 8, 1.0), (6200, 10, 0.6)]), 1500) * 0.15) * e


def clunk(r, k=1.0, bright=1.0):
    """a gear going in: a short iron knock through the lever and the floor"""
    d = 0.45; t = tt(d); burst = r.standard_normal(len(t)) * np.exp(-t / 0.004)
    metal = resbank(burst, [(380, 14, 1.0), (920, 18, 0.7 * bright), (1650, 22, 0.5 * bright), (2800, 26, 0.3 * bright)]) * 0.07
    return (fit(thud(r, 0.7), len(t)) * 0.65 + metal) * k


def grind(dur, r, k=1.0):
    """gears that will not mesh: teeth clashing ~60 times a second, a harsh metallic buzz"""
    n = ns(dur); teeth = (0.5 + 0.5 * np.sin(phase(58 + 20 * smooth_noise(n, r, 7)))) ** 4
    y = resbank(r.standard_normal(n) * teeth, [(650, 10, 1.0), (1450, 14, 0.8), (2500, 18, 0.6), (4000, 20, 0.35)]) * 0.06
    y += bp(r.standard_normal(n), 1800, 7000) * teeth * 0.25
    return y * k * env(n, [(0, 0), (0.03, 1), (dur - 0.08, 1), (dur, 0)])


def lever_rattle(dur, r, rate=31, k=1.0):
    """the loose lever chattering in its gate"""
    n = ns(dur); t = np.arange(n) / SR; imp = np.zeros(n)
    for i, tm in enumerate(np.arange(0.01, dur, 1 / rate)):
        j = ns(tm + r.uniform(-0.004, 0.004))
        if j < n: imp[j] += r.uniform(0.4, 1.0)
    return resbank(imp, [(1900, 18, 1.0), (3300, 22, 0.6), (900, 12, 0.4)]) * 0.12 * k


def toggle(r):
    """the exhaust-brake switch: a crisp plastic flick"""
    d = 0.08; t = tt(d); b = r.standard_normal(len(t)) * np.exp(-t / 0.002)
    return resbank(b, [(2300, 10, 1.0), (4200, 12, 0.6), (900, 6, 0.3)]) * 0.09


def horn(dur, r, f=(311.0, 370.0), k=1.0, bright=2400):
    """an air horn / bus horn: two buzzy tones a minor third apart"""
    n = ns(dur); y = np.zeros(n)
    for f0 in f:
        ph = phase(np.full(n, f0) * (1 + 0.003 * smooth_noise(n, r, 5)))
        for h in (1, 3, 5, 7, 9):
            y += np.sin(h * ph) / h
    y = lp(np.tanh(y * 1.6), bright)
    return y * k * env(n, [(0, 0), (0.015, 1), (dur - 0.04, 1), (dur, 0)])


def pass_by(dur, r, tp, w=0.35, kind="truck", rpm=1800, exh=0.0):
    """a vehicle rushing past the microphone at tp: level peaks, pitch drops, a wind slap"""
    n = ns(dur); t = np.arange(n) / SR; g = 1 / (1 + ((t - tp) / w) ** 2)
    dop = 1 + 0.06 * np.tanh(-(t - tp) / (w * 0.6))
    eng = diesel(dur, r, list(zip(t[::400], (rpm * dop)[::400])), 1.0, exh, None) if kind == "truck" else \
        lp(np.sin(phase(95 * dop)) + 0.5 * np.sin(phase(190 * dop)) + bp(r.standard_normal(n), 200, 1500) * 0.6, 1400) * 0.6
    air = bp(colored(n, r, 0.6), 250, 3500) * 0.7
    return (eng * 0.8 + air) * g


def gravel(dur, r, pts, stones=900):
    """tyres ploughing into the gravel bed: a deep rumble, a spray of stones, a dry hiss"""
    n = ns(dur); e = env(n, pts)
    imp = np.zeros(n); m = int(stones * dur); idx = r.integers(0, n, m); imp[idx] = r.uniform(0.2, 1.0, m) * e[idx]
    st = resbank(imp, [(1700, 9, 1.0), (2900, 11, 0.7), (4700, 13, 0.45), (900, 6, 0.4)]) * 0.18
    rum = lp(colored(n, r, 1.8), 260) * 1.2 * e + bp(r.standard_normal(n), 400, 5000) * 0.35 * e
    return st + rum


def hooves(dur, r, rate=2.3):
    """a cow at a gallop on asphalt: three knocks per stride, a cart creaking behind"""
    n = ns(dur); y = np.zeros(n)
    for s0 in np.arange(0.03, dur, 1 / rate):
        for dk, a in ((0.0, 1.0), (0.09, 0.8), (0.21, 0.9)):
            tm = s0 + dk + r.uniform(-0.01, 0.01); d = 0.12; t = tt(d)
            knock = resbank(r.standard_normal(len(t)) * np.exp(-t / 0.003), [(520, 8, 1.0), (1100, 10, 0.6), (240, 5, 0.6)]) * 0.12 * np.exp(-t / 0.04)
            place_m(y, knock * a, tm)
    cart = hp(rattle(dur, r, 26), 300) * 0.25
    return y + fit(mono(cart), n)


def place_m(buf, x, t):
    i = ns(t); a, b = max(0, i), min(len(buf), i + len(x))
    if b > a: buf[a:b] += x[a - i: b - i]


def ring(r, rings=2):
    """an old phone ringing: a two-tone trill"""
    y = np.zeros(ns(rings * 0.6 + 0.1))
    for k in range(rings):
        d = 0.4; t = tt(d); tr = (np.sin(TAU * 20 * t) > 0).astype(float)
        tone = (np.sin(TAU * 1380 * t) * tr + np.sin(TAU * 1720 * t) * (1 - tr)) * 0.3
        place_m(y, lp(tone, 4000) * np.minimum(1, np.minimum(t / 0.01, (d - t) / 0.02)), k * 0.6)
    return y


def phone_voice(dur, r, base=250, scale=1.12):
    """someone furious on the other end of a phone: tinny, clipped, no words"""
    v = mono(babble(dur, r, base, scale, rate=6.0, active=0.92))
    return bp(np.tanh(v * 4.0), 650, 3200) * 0.9


def sniff(r):
    d = 0.16; t = tt(d); e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    return bp(r.standard_normal(len(t)), 1200, 6000) * e * 0.4


def heart(r, k=1.0):
    """lub-dub"""
    d = 0.55; t = tt(d); y = np.zeros(len(t))
    for t0, a in ((0.0, 1.0), (0.17, 0.7)):
        tl = np.clip(t - t0, 0, None); y += np.sin(TAU * 52 * tl) * np.exp(-tl / 0.07) * (t >= t0) * a
    return lp(y, 200) * k


def tick(r):
    """hot metal contracting"""
    d = 0.05; t = tt(d); return resbank(r.standard_normal(len(t)) * np.exp(-t / 0.0015), [(3800, 20, 1.0), (6100, 24, 0.5)]) * 0.06


def drum_whir(dur, r, spin_hz, gain=1.0):
    """the big studio drum turning: a rolling metal hum with a once-per-turn swish"""
    n = ns(dur); t = np.arange(n) / SR; s = curve(n, spin_hz)
    turn = 0.6 + 0.4 * (0.5 + 0.5 * np.cos(phase(s))) ** 3
    y = bp(colored(n, r, 1.0), 180, 1400) * 0.5 * turn + np.sin(phase(s * 14)) * 0.05
    return y * curve(n, gain)


def scrape(dur, r, pts, bright=1.0):
    """lining dragging on iron: a gritty, juddering friction noise"""
    n = ns(dur); e = env(n, pts); jud = 0.6 + 0.4 * np.abs(smooth_noise(n, r, 23))
    y = bp(colored(n, r, 0.8), 350, 2600 + 2500 * bright) * jud
    return y * e * 0.7


def crackle(dur, r, pts, rate=90):
    """sparks: tiny dry snaps"""
    n = ns(dur); e = env(n, pts); imp = np.zeros(n); m = int(rate * dur); idx = r.integers(0, n, m); imp[idx] = r.uniform(0.3, 1.0, m) * e[idx]
    return hp(resbank(imp, [(4200, 6, 1.0), (7000, 8, 0.6), (2500, 5, 0.4)]), 1800) * 0.25


def drone(dur, r, f=55.0, k=1.0, beat=0.25):
    """a low, uneasy hum (fog, red-lit foot)"""
    n = ns(dur); t = np.arange(n) / SR
    y = np.sin(phase(np.full(n, f))) + 0.6 * np.sin(phase(np.full(n, f * 1.5 + beat))) + 0.3 * np.sin(phase(np.full(n, f * 2.01)))
    return lp(y, 400) * k * 0.3 * env(n, [(0, 0), (0.6, 1), (dur - 0.6, 1), (dur, 0)])


def jingle(dur, r, swing):
    """the beaded charm and the dash clutter shivering with the cab"""
    return mono(rattle(dur, r, 12 + 30 * swing)) * 0.5 * swing


# ---------------------------------------------------------------- the track
def sfx_track():
    r = rng(1001); out = np.zeros((2, ns(DUR + 6)))
    P = lambda x, t, p=0.0, g=1.0: place(out, pan(mono(x), p), t, g)
    W = lambda x, t, g=1.0, a=0.5: place(out, widen(mono(x), r, 13, a), t, g)
    S = lambda x, t, g=1.0: place(out, x, t, g)  # already stereo
    CAB = 1400  # an engine heard from inside the cab: the firewall takes the top off

    # ---- ACT 1, blue day
    # A1 0-2.62 the KM 100 sign, a breeze, a far bus going the other way, Darto's truck crawling up
    S(breeze(2.7, r, 0.7), 0.0, 0.5); P(bird_chirps(2.6, r, 0.5), 0.0, 0.4, 0.25)
    W(diesel(2.7, r, [(0, 1400), (2.7, 1500)], [(0, 0.25), (2.6, 0.45)]), 0.0, 0.35); W(tyres(2.7, r, 60, 0.4), 0.0, 0.25)
    W(pass_by(2.6, r, 1.4, 0.5, "truck", 1600), 0.0, 0.12)
    # A2 2.62-4.6 inside: engine through the firewall, road rumble, dash rattles; he slows
    W(diesel(2.0, r, [(0, 1500), (2.0, 1450)], 0.5, 0.0, CAB), 2.62, 0.55); W(tyres(2.0, r, [(0, 62), (2.0, 56)], 0.6, 0.6), 2.62, 0.5)
    W(jingle(2.0, r, 0.3), 2.62, 0.3)
    # A3 4.6-5.95 hand to the lever: HIGH -> N (clunk 5.1), N -> LOW (CLUNK 5.58), revs climb
    W(diesel(1.35, r, [(0, 1450), (0.98, 1400), (1.35, 2250)], 0.55, 0.0, CAB), 4.6, 0.6); W(tyres(1.35, r, 58, 0.6, 0.6), 4.6, 0.5)
    P(clunk(r, 0.5), 5.1, 0.1, 0.55); P(clunk(r, 1.0), 5.58, 0.1, 0.9)
    # A4 5.95-7.45 outside by the stack: a faint switch click in the cab (6.3), then the exhaust brake bites (6.4): a cough, brrrrr
    W(diesel(1.5, r, [(0, 2250), (0.5, 2280), (1.0, 2400), (1.5, 2400)], 0.75, [(0, 0), (0.42, 0), (0.5, 1), (1.5, 1)]), 5.95, 0.8)
    P(toggle(r), 6.3, 0.2, 0.3); W(tyres(1.5, r, 56, 0.5), 5.95, 0.35); S(breeze(1.5, r, 0.5), 5.95, 0.3); W(whoosh(0.4, r, 0.05, 150, 900, tail=0.15), 6.38, 0.35)
    # A5 7.45-9.75 outside: the roar, a bus and a pickup zip past in the fast lane
    W(roar(2.3, r, [(0, 0.8), (2.3, 0.7)]), 7.45, 0.6); W(tyres(2.3, r, 58, 0.5), 7.45, 0.3); S(breeze(2.3, r, 0.6), 7.45, 0.4)
    P(pass_by(1.6, r, 0.7, 0.3, "truck", 1900), 7.7, -0.3, 0.35); P(pass_by(1.4, r, 0.75, 0.25, "car"), 8.5, -0.3, 0.3)

    # ---- the setup
    # B1 9.75-12.85 the Bandung yard at dawn: idling trucks, loaders, a rooster far off, birds
    W(idle(3.1, r, 0.5), 9.75, 0.45); P(idle(3.1, r, 0.4), 9.75, 0.4, 0.3); P(bird_chirps(3.1, r, 0.8), 9.75, -0.3, 0.3)
    P(murmur(3.1, r, 4), 9.75, -0.2, 0.25)
    for k in range(5): P(thud(r, 0.35), 10.0 + k * 0.62, -0.5 + 0.2 * k, 0.12)  # sacks set down on the dock
    # B2 12.85-14.95 both trucks rolling toward the JAKARTA gantry
    W(diesel(2.1, r, 1700, 0.6), 12.85, 0.5); P(diesel(2.1, r, 1800, 0.5), 12.85, 0.3, 0.35); W(tyres(2.1, r, 62, 0.6), 12.85, 0.35)
    W(whoosh(0.8, r, 0.5), 14.3, 0.15)
    # B3 14.95-17.7 Jakarta dock, hot: murmur, a forklift beeping far off, the clipboard snapped up
    P(murmur(2.75, r, 6), 14.95, -0.2, 0.3); W(colored(ns(2.75), r, 1.2) * 0.04, 14.95, 0.6)
    for k in range(4): P(np.sin(TAU * 1250 * tt(0.18)) * 0.08, 15.2 + k * 0.6, 0.6, 0.25)
    P(lp(bp(r.standard_normal(ns(0.12)), 600, 5000) * np.exp(-np.arange(ns(0.12)) / (0.03 * SR)), 6000), 16.05, -0.2, 0.35)
    for k in range(4): P(thud(r, 0.3), 15.1 + k * 0.7, -0.4, 0.1)

    # ---- the mocking
    # C1 17.7-20.5 the queue behind Darto: horns (bus: deep, pickup: thin), lights flashing, Darto roaring on
    W(roar(2.8, r, 0.55), 17.7, 0.4); W(tyres(2.8, r, 58, 0.5), 17.7, 0.3); W(diesel(2.8, r, 1300, 0.4), 17.7, 0.25)
    for i, h0 in enumerate([0.0, 0.45, 1.2, 1.55, 1.75, 2.3]):
        if i % 3 == 2: P(horn(0.3, r, (440.0, 554.0), 0.9, 3200), 17.7 + h0, -0.1, 0.4)
        else: P(horn(0.34 if i != 4 else 0.5, r, (233.0, 277.0), 1.0, 1800), 17.7 + h0, 0.0, 0.5)
    # C2a 20.5-22.6 the pickup pulls up alongside; wind; Darto's roar close
    W(roar(2.1, r, 0.7), 20.5, 0.5); W(tyres(2.1, r, 60, 0.6), 20.5, 0.35); P(pass_by(2.1, r, 1.4, 0.7, "car"), 20.5, 0.35, 0.4)
    # C2b 22.6-24.55 on the mocker: wind roar at his window, his engine, the truck beside
    W(tyres(1.95, r, 65, 0.8, 1.2), 22.6, 0.45); P(lp(np.sin(phase(np.full(ns(1.95), 100.0))) + bp(r.standard_normal(ns(1.95)), 150, 1200) * 0.5, 1200), 22.6, 0.2, 0.15)
    W(roar(1.95, r, 0.5), 22.6, 0.35)
    # C2c 24.55-25.3 Darto's flat face; the pickup roars away
    W(roar(0.75, r, 0.8, muffle=2000), 24.55, 0.5); P(pass_by(0.9, r, 0.2, 0.25, "car"), 24.55, 0.5, 0.3)

    # ---- Rudi
    # D1 25.3-27.2 the red truck tips over the crest at the low lens and rushes past (whoosh as the speed lines hit)
    P(pass_by(1.9, r, 1.62, 0.3, "truck", 1600), 25.3, 0.0, 0.75); W(whoosh(0.7, r, 0.35, 300, 2500), 26.6, 0.35)
    # D2 27.2-28.9 Rudi slaps it into neutral (27.62): CLACK, the revs die to an idle, the wind starts
    W(diesel(1.7, r, [(0, 1600), (0.45, 1600), (0.95, 650), (1.7, 650)], 0.55, 0.0, CAB), 27.2, 0.6); P(clunk(r, 1.0, 1.3), 27.62, 0.1, 0.85)
    W(tyres(1.7, r, [(0, 70), (1.7, 80)], 0.7, 0.8), 27.2, 0.5); W(lever_rattle(0.6, r, 25, 0.6), 27.68, 0.4)
    # D3 28.9-31.6 the warung: birds, a spoon in a glass, a far scooter; the sip (30.9)
    P(bird_chirps(2.7, r, 0.7), 28.9, -0.4, 0.3); S(breeze(2.7, r, 0.4), 28.9, 0.3); P(pass_by(2.7, r, 1.8, 0.8, "car"), 28.9, 0.6, 0.08)
    for k, tm in enumerate((29.1, 29.25, 29.38)): P(click(r) * 0.6, tm, -0.2, 0.25)
    P(lp(bp(r.standard_normal(ns(0.3)), 300, 2500), 2000) * np.sin(np.pi * np.linspace(0, 1, ns(0.3))) * 0.3, 30.9, -0.3, 0.3)
    # D4 31.6-33.6 Jakarta dock: Rudi waiting; Darto's truck only now rolling in through the gate, roaring
    P(murmur(2.0, r, 4), 31.6, 0.3, 0.2); W(roar(2.0, r, [(0, 0.35), (2.0, 0.6)], muffle=2600), 31.6, 0.4)
    # D5 33.6-35.4 the boss: the phone rings, she snatches it, a desk slap at 34.5
    P(ring(r, 1), 33.6, -0.3, 0.5); P(click(r), 33.95, -0.2, 0.4); P(thud(r, 0.6), 34.5, 0.1, 0.5); P(murmur(1.8, r, 3), 33.6, 0.4, 0.12)
    # D6a 35.4-36.45 Darto holds the phone away; she is still yelling out of it; his engine roars
    W(roar(1.05, r, 0.5, muffle=CAB), 35.4, 0.5); P(phone_voice(1.05, r), 35.4, 0.25, 0.4)
    # D6b 36.45-37.4 a cow cart gallops past his crawling truck
    P(hooves(0.95, r, 2.6), 36.45, 0.2, 0.55); W(roar(0.95, r, 0.5), 36.45, 0.35); W(tyres(0.95, r, 55, 0.4), 36.45, 0.25)

    # ---- the noise
    # E1 37.4-39.0 beside the stack: the full roar, the stack and mirrors shaking
    W(roar(1.6, r, 1.0, 2350), 37.4, 0.85); W(mono(rattle(1.6, r, 40, heavy=True)) * 0.4, 37.4, 0.3); W(tyres(1.6, r, 58, 0.5), 37.4, 0.3)
    # E2 39.0-41.4 inside: the roar through the floor, the charm shivering; he is calm
    W(roar(2.4, r, 0.8, 2320, CAB), 39.0, 0.65); W(jingle(2.4, r, 0.7), 39.0, 0.4); W(tyres(2.4, r, 58, 0.5, 0.6), 39.0, 0.35)
    # E3 41.4-44.9 Rudi coasts alongside in neutral (idle + wind), yells, then pulls away (44.4)
    W(roar(3.5, r, 0.7), 41.4, 0.5); P(idle(3.5, r, 0.4), 41.4, 0.4, 0.35); W(tyres(3.5, r, [(0, 65), (3.5, 85)], 0.7, 1.2), 41.4, 0.4)
    P(pass_by(1.2, r, 0.45, 0.3, "truck", 900), 44.2, 0.5, 0.35)

    # ---- ACT 2, magenta dusk: the race
    # F1 44.9-48.8 the top of the hill at dusk: crickets start, both engines, Darto's roar comes on
    P(crickets(3.9, r, 2), 44.9, -0.3, 0.12); S(breeze(3.9, r, 0.5), 44.9, 0.35)
    W(diesel(3.9, r, 1800, [(0, 0.4), (3.9, 0.5)], [(0, 0), (1.2, 0), (1.6, 1), (3.9, 1)]), 44.9, 0.45); P(idle(3.9, r, 0.4), 44.9, 0.3, 0.3)
    # F2 48.8-50.0 Rudi's truck rushes at the low shoulder lens and leaves frame left (~49.55), closest just before the cut
    P(pass_by(1.2, r, 1.0, 0.25, "truck", 800), 48.8, -0.35, 0.9); W(whoosh(0.6, r, 0.1, 400, 3200), 49.55, 0.45); W(roar(1.2, r, 0.3), 48.8, 0.25)
    # F3a 50.0-50.95 neutral: the lever chattering, the idle, the wind
    W(idle(0.95, r, 0.5, CAB), 50.0, 0.5); W(lever_rattle(0.95, r, 31, 1.0), 50.0, 0.5); W(tyres(0.95, r, 84, 0.8, 1.2), 50.0, 0.45)
    # F3b 50.95-52.7 the foot on the brake: a pedal creak, the first faint squeal
    W(idle(1.75, r, 0.45, CAB), 50.95, 0.45); W(tyres(1.75, r, 85, 0.8, 1.2), 50.95, 0.45); W(squeal(1.75, r, [(0, 0.15), (1.75, 0.3)]), 50.95, 0.35)
    P(lp(bp(r.standard_normal(ns(0.2)), 200, 1200), 900) * np.sin(np.pi * np.linspace(0, 1, ns(0.2))) * 0.25, 51.0, 0.2, 0.3)
    # G1 52.7-54.2 KM 95: the truck howls past the sign, squeal, smoke
    W(squeal(1.5, r, [(0, 0.3), (1.2, 0.6), (1.5, 0.5)]), 52.7, 0.45); P(pass_by(1.5, r, 1.4, 0.35, "truck", 800), 52.7, 0.2, 0.65); W(sizzle(1.5, r, [(0, 0.2), (1.5, 0.4)]), 52.7, 0.25)
    # G2 54.2-56.5 in the cab: the smell; he sniffs (54.85, 55.05)
    W(idle(2.3, r, 0.45, CAB), 54.2, 0.4); W(tyres(2.3, r, 86, 0.8, 1.2), 54.2, 0.45); W(squeal(2.3, r, [(0, 0.35), (2.3, 0.5)]), 54.2, 0.35)
    P(sniff(r), 54.85, 0.2, 0.5); P(sniff(r), 55.05, 0.2, 0.45)
    # G3 56.5-57.95 KM 94: louder
    W(squeal(1.45, r, [(0, 0.5), (1.45, 0.8)], 2800), 56.5, 0.5); P(pass_by(1.45, r, 1.3, 0.3, "truck", 800), 56.5, -0.2, 0.7); W(sizzle(1.45, r, [(0, 0.5), (1.45, 0.7)]), 56.5, 0.35)
    # G4 57.95-59.2 the rear wheels: smoke pouring, drums hissing and squealing
    W(sizzle(1.25, r, [(0, 0.9), (1.25, 1.0)]), 57.95, 0.6); W(squeal(1.25, r, [(0, 0.8), (1.25, 0.9)], 2500), 57.95, 0.55); W(tyres(1.25, r, 90, 1.0), 57.95, 0.5)
    # G5 59.2-60.75 KM 93
    W(squeal(1.55, r, [(0, 0.8), (1.55, 1.0)], 2950), 59.2, 0.55); P(pass_by(1.55, r, 1.4, 0.28, "truck", 800), 59.2, 0.2, 0.75); W(sizzle(1.55, r, [(0, 0.8), (1.55, 1.0)]), 59.2, 0.4)
    # G6 60.75-62.45 the panic montage: a whip on every cut, the pedal slammed, a heartbeat under it
    for fr in (0, 7, 10, 13, 20, 23, 26, 29, 36): W(whoosh(0.22, r, 0.05, 600, 4000, tail=0.08), 60.75 + fr / 30, 0.25)
    for fr in (0, 13, 29): P(clunk(r, 0.5, 0.5), 60.75 + fr / 30, 0.2, 0.4)
    W(squeal(1.7, r, [(0, 0.9), (1.7, 1.0)], 3000), 60.75, 0.5); W(tyres(1.7, r, [(0, 88), (1.7, 94)], 1.0, 1.2), 60.75, 0.5)
    P(heart(r), 60.85, 0.0, 0.6); P(heart(r), 61.6, 0.0, 0.65)
    # G7 62.45-64.0 out front: the truck keeps gaining on the lens, howling, the drums smoking
    W(tyres(1.55, r, [(0, 94), (1.55, 98)], 1.1, 1.3), 62.45, 0.6); W(squeal(1.55, r, [(0, 0.7), (1.55, 1.0)], 3100), 62.45, 0.5); W(sizzle(1.55, r, [(0, 0.6), (1.55, 0.9)]), 62.45, 0.35)
    P(idle(1.55, r, 0.5), 62.45, 0.0, 0.35)
    P(heart(r, 1.1), 62.5, 0.0, 0.6); P(heart(r, 1.1), 63.15, 0.0, 0.65)
    # H1 64.0-65.75 he forces it toward LOW: the gears grind (from 64.55), sparks
    W(tyres(1.75, r, 98, 1.0, 1.2), 64.0, 0.5); W(squeal(1.75, r, [(0, 0.8), (1.75, 0.8)], 3100), 64.0, 0.35)
    W(grind(1.2, r, 1.0), 64.55, 0.8); W(crackle(1.2, r, [(0, 1), (1.2, 0.6)], 70), 64.55, 0.3)
    # H2 65.75-66.65 it kicks back: KLANG + white flash, the lever buzzing in N
    P(clunk(r, 1.3, 1.6), 65.75, 0.1, 1.0); W(whoosh(0.35, r, 0.03, 800, 5000, tail=0.1), 65.73, 0.4); W(lever_rattle(0.9, r, 34, 1.0), 65.8, 0.45)
    W(tyres(0.9, r, 99, 1.1, 1.3), 65.75, 0.55); P(heart(r, 1.2), 66.1, 0.0, 0.7)
    # H3 66.65-67.95 ~100 km/h: wind roaring, heartbeat with the red pulse
    W(tyres(1.3, r, 100, 1.2, 1.4), 66.65, 0.65); W(squeal(1.3, r, [(0, 1.0), (1.3, 1.0)], 3200), 66.65, 0.4)
    P(heart(r, 1.3), 66.7, 0.0, 0.8); P(heart(r, 1.3), 67.3, 0.0, 0.85)

    # ---- the escape lanes
    # I1 67.95-69.45 KM 92: the truck comes down at the verge camera from the left, closest right at the cut
    P(pass_by(1.5, r, 1.38, 0.3, "truck", 800), 67.95, -0.15, 0.8); W(squeal(1.5, r, [(0, 0.7), (0.95, 1.0), (1.5, 0.6)], 3100), 67.95, 0.5); W(sizzle(1.5, r, [(0, 0.8), (1.5, 1.0)]), 67.95, 0.35)
    # I2 69.45-71.65 his view: wind, the boards flicking past
    W(tyres(2.2, r, 101, 1.2, 1.4), 69.45, 0.6); W(squeal(2.2, r, [(0, 0.8), (2.2, 0.9)], 3150), 69.45, 0.35)
    for tm in (70.1, 70.75, 71.3): P(whoosh(0.3, r, 0.08, 500, 3500, tail=0.1), tm, -0.6, 0.25)
    # I3 71.65-73.95 the lane mouth: too fast; it shoots past (73.25) and is gone
    P(pass_by(2.3, r, 1.6, 0.22, "truck", 800), 71.65, 0.0, 1.0); W(whoosh(0.7, r, 0.15, 300, 3000), 73.1, 0.5); W(squeal(2.3, r, [(0, 0.2), (1.6, 1.0), (2.3, 0.3)], 3100), 71.65, 0.45)
    # J1 73.95-75.35 KM 91, darker: it comes at the camera
    P(pass_by(1.4, r, 1.6, 0.3, "truck", 800), 73.95, 0.1, 0.8); W(squeal(1.4, r, [(0, 0.5), (1.4, 0.9)], 3100), 73.95, 0.4)
    # J2 75.35-76.3 the gravel lane opens on the left
    W(tyres(0.95, r, 100, 1.2, 1.4), 75.35, 0.6); W(squeal(0.95, r, [(0, 0.9), (0.95, 0.9)], 3150), 75.35, 0.35)
    # J3 76.3-77.45 BANTING SETIR: tyres scream, the cab lurches
    W(squeal(1.15, r, [(0, 0), (0.12, 1.4), (1.15, 1.0)], 1350), 76.3, 0.75); W(whoosh(0.45, r, 0.06, 500, 4000), 76.38, 0.5); W(tyres(1.15, r, 98, 1.2, 1.4), 76.3, 0.55)
    # J4 77.45-79.6 into the gravel (77.74): a roaring spray, sinking, dragging down to a stop
    W(gravel(2.15, r, [(0, 0), (0.29, 0), (0.35, 1.0), (1.2, 0.8), (2.15, 0.15)]), 77.45, 0.95); W(tyres(2.15, r, [(0, 80), (0.3, 70), (2.15, 5)], 1.0), 77.45, 0.4)
    P(thud(r, 1.4), 77.75, 0.0, 0.7); P(thud(r, 0.9), 78.2, 0.1, 0.4)
    # J5 79.6-80.55 BERHENTI: almost silence; dust settling, hot metal ticking
    W(colored(ns(0.95), r, 1.5) * 0.03 * np.linspace(1, 0.3, ns(0.95)), 79.6, 0.5)
    for k in range(4): P(tick(r), 79.75 + k * 0.21 + r.uniform(0, 0.05), r.uniform(-0.5, 0.5), 0.6)

    # ---- after
    # K1 80.55-83.95 Rudi by his stuck truck, crickets, ticking brakes; Darto crawls past below, roaring
    P(crickets(3.4, r, 3), 80.55, -0.3, 0.2); W(roar(3.4, r, [(0, 0.3), (2.0, 0.55), (3.4, 0.5)]), 80.55, 0.5)
    for k in range(6): P(tick(r), 80.8 + k * 0.5 + r.uniform(0, 0.1), r.uniform(-0.6, 0.6), 0.4)
    # K2 83.95-85.35 alongside his cab: the roar
    W(roar(1.4, r, 1.0), 83.95, 0.8); W(tyres(1.4, r, 55, 0.5), 83.95, 0.3)
    # K3 85.35-86.75 his rear wheels: just tyres rolling, the roar further off; cool
    W(tyres(1.4, r, 55, 0.7, 0.8), 85.35, 0.5); W(roar(1.4, r, 0.4, muffle=900), 85.35, 0.4); P(crickets(1.4, r, 2), 85.35, 0.3, 0.12)

    # ---- ACT 3, the studio: why
    # L1 86.75-88.0 the drum spins; the shoes press out (87.0-87.35): scrape, first sparks
    W(drum_whir(1.25, r, 0.8), 86.75, 0.4); W(scrape(1.25, r, [(0, 0), (0.25, 0), (0.6, 1.0), (1.25, 1.0)]), 86.75, 0.5); W(crackle(1.25, r, [(0, 0), (0.4, 0), (0.6, 1), (1.25, 1)]), 86.75, 0.4)
    # L2 88.0-90.15 hotter: sizzle and smoke join
    W(drum_whir(2.15, r, 0.8), 88.0, 0.35); W(scrape(2.15, r, [(0, 1.0), (2.15, 1.0)]), 88.0, 0.45); W(crackle(2.15, r, [(0, 1), (2.15, 1)]), 88.0, 0.35); W(sizzle(2.15, r, [(0, 0.1), (2.15, 0.6)]), 88.0, 0.35)
    # L3 90.15-92.2 glowing: the sizzle is loud now
    W(drum_whir(2.05, r, 0.8), 90.15, 0.35); W(scrape(2.05, r, [(0, 1.0), (2.05, 0.8)], 1.3), 90.15, 0.45); W(crackle(2.05, r, [(0, 1), (1.0, 1), (2.05, 0.5)]), 90.15, 0.3); W(sizzle(2.05, r, [(0, 0.6), (2.05, 1.0)]), 90.15, 0.45)
    # L4 92.2-95.05 fade: the scrape thins to nothing, the drum spins free with a hollow hum
    W(drum_whir(2.85, r, [(0, 0.9), (2.85, 1.0)], [(0, 1.0), (2.85, 1.3)]), 92.2, 0.4); W(scrape(2.85, r, [(0, 0.8), (1.6, 0.15), (2.85, 0.05)]), 92.2, 0.4)
    W(sizzle(2.85, r, [(0, 1.0), (2.85, 0.7)]), 92.2, 0.35); W(drone(2.85, r, 82.4, 0.6, 0.6), 92.2, 0.35)
    # M1 95.05-96.05 night cab: Darto drops it into LOW (CLUNK 95.65), revs climb
    W(diesel(1.0, r, [(0, 1400), (0.6, 1400), (0.9, 2300), (1.0, 2300)], 0.55, [(0, 1), (1.0, 1)], CAB), 95.05, 0.55); P(clunk(r, 1.0), 95.65, 0.1, 0.85)
    # M2 96.05-98.9 x-ray: the flap shuts (96.4-96.85) and the engine starts holding the truck back
    W(diesel(2.85, r, 2300, 0.6, [(0, 0), (0.3, 0), (0.8, 1), (2.85, 1)]), 96.05, 0.55); W(whoosh(0.5, r, 0.3, 300, 1500), 96.3, 0.25)
    # M3 98.9-100.95 close on the pumping engine: the roar, rhythmic
    W(roar(2.05, r, 0.9), 98.9, 0.7)
    # M4 100.95-102.85 pull out: the two arrows balance; steady roar
    W(roar(1.9, r, 0.75), 100.95, 0.6)

    # ---- the turn: KM 97 in the fog, the foot
    # N1 102.85-106.3 cold fog: a low wind, a drone, a truck's roar slowly coming through
    S(breeze(3.45, r, 0.4, bright=500), 102.85, 0.45); W(drone(3.45, r, 49.0, 0.8), 102.85, 0.5); W(roar(3.45, r, [(0, 0.1), (3.45, 0.35)], muffle=700), 102.85, 0.5)
    # N2 106.3-109.35 the foot that will not let go: a dull pulse, the brake creaking, a faint squeal
    W(drone(3.05, r, 41.2, 1.0, 0.4), 106.3, 0.55); W(squeal(3.05, r, [(0, 0.2), (3.05, 0.35)], 2400), 106.3, 0.2)
    for k in range(3): P(heart(r, 0.8), 106.5 + k * 0.95, 0.0, 0.45)

    # ---- ACT 4, golden morning: the ending, one take; Rudi's truck crawling with THE roar
    P(bird_chirps(8.75, r, 0.6), 109.35, -0.4, 0.3); S(breeze(8.75, r, 0.6), 109.35, 0.4)
    W(roar(8.75, r, [(0, 0.35), (2.2, 0.55), (4.6, 0.9), (6.0, 1.0), (7.0, 0.85), (8.75, 0.9)], 2450), 109.35, 0.75)
    W(tyres(8.75, r, 55, 0.5), 109.35, 0.3)
    t = np.arange(out.shape[1]) / SR; out *= np.interp(t, [0, 0.01, 117.95, 118.1, 118.8], [1, 1, 1, 0, 0])
    return out[:, : ns(DUR)]


def main(outdir):
    import os
    os.makedirs(outdir, exist_ok=True)
    sfx = sfx_track(); sfx *= dbg(-20.0 - integrated(sfx)); sfx = limit(sfx, 0.7)
    write_wav(f"{outdir}/cip_sfx.wav", sfx)
    print(f"sfx: {integrated(sfx):.1f} LUFS, max momentary {momentary_max(sfx):.1f}, true peak {true_peak(sfx):.1f} dBTP, {sfx.shape[1] / SR:.2f}s")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../out/cipularang/audio")

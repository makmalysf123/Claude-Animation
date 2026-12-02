# Sound effects for "Pilot Tukang Banting" (src/videos/pilot/Film.tsx, 83 s), v3 timing (the five re-rendered scenes
# keep the same start/end times, so this one track fits the whole film). Effects + ambience only: no music, no
# narration, no laughs. Cues are global seconds (scene start + local time in Film.tsx):
#   S1a 0 cabin (after-rain slam, frame 0 mid-jolt), S1b 2.3 outside slam (td 2.75)
#   S2 4.0 apron walk, S3a 7.5 butter touch (td 8.9), S3b 10.6 claps, S3c 13.0 selfie, S3d 14.6 phone
#   S4a 16.0 slam (td 16.3), S4b 17.3 cabin slam (17.65), S4c 19.2 baby + angry man, S5 21.0 reviews
#   S6 25.5 office letter, S7a 28.0 window: far slam in rain (td 29.15), S7b 30.0 Bu Wati worried
#   S8a 32 cockpit grey, S8b 34 wet slam (34.5), S8c 36.2 storm slam (36.65)
#   S9a 38.5 / S9b 42 heavy rain, S10a 45.5 Bayu soft touch (46.6), S10b 48 claps in rain
#   S11a 50 cockpit brakes + wipers, S11b 52.3 tyres on water, S11c 54.5 overrun onto grass (~54.7, stop ~58.5)
#   S12a 59 fire truck + blankets, S12b 60.8 Hartono slam (61.35), S12c 62.6 wide, S12d 65 quiet cabin
#   S13a 66.5 rain on the water film, S13b 69 slow-motion hydroplane (brakes lock 73.5), S13d 75 punch (75.55)
#   S14 78 cockpit wipers, fade at 83
# Usage (from audio/): ../.tools/py/bin/python3 pilot_audio.py ../out/pilot/audio  -> pilot_sfx.wav
import sys
import numpy as np
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, reson, resbank, colored, smooth_noise, pan, place, widen, phase,
                 write_wav, integrated, true_peak, momentary_max, dbg)
from sfx_gen import splash_big, applause, stroll_step, rattle, whoosh, oof, whoa, babble
from ayam_sfx import pop, ding
from ketindihan_audio import thud, limit
from emas_audio import rustle

DUR = 83.0
mono = lambda x: x if np.ndim(x) == 1 else x[0]


def env(n, pts):
    return np.interp(np.arange(n) / SR, [p[0] for p in pts], [p[1] for p in pts])


def fit(x, n):
    return x[:n] if len(x) >= n else np.pad(x, (0, n - len(x)))


# ---------------------------------------------------------------- engines, wheels, water
def jet(dur, r, pts, bright=1400, whine=0.25, rumble=0.6):
    """a turbofan: broadband roar, low rumble and a thin fan whine, shaped by pts [(t, gain)]"""
    n = ns(dur); e = env(n, pts); t = np.arange(n) / SR
    roar = lp(colored(n, r, 1.0), bright) * 0.6 + lp(colored(n, r, 2.0), 160) * rumble
    wf = 3100 * (1 + 0.004 * smooth_noise(n, r, 0.5)); wn = (np.sin(phase(wf)) + 0.4 * np.sin(phase(wf * 1.5))) * whine * 0.08
    return (roar * (0.85 + 0.15 * smooth_noise(n, r, 3)) + wn) * e


def reverse(dur, r, k=1.0):
    """reverse thrust: the roar swells for a second and dies away"""
    return jet(dur, r, [(0, 0), (0.45, k), (dur * 0.6, k * 0.8), (dur, 0)], bright=2200, whine=0.4, rumble=0.8)


def slam(r, k=1.0):
    """the main gear hitting the runway: a deep body boom, the gear's metal clunk and a short rattle"""
    d = 1.2; t = tt(d)
    boom = np.sin(phase(68 * (1 - 0.45 * np.minimum(t, 0.4) / 0.4))) * np.exp(-t / 0.28)
    burst = r.standard_normal(len(t)) * np.exp(-t / 0.012)
    clunk = resbank(burst, [(140, 9, 1.0), (310, 11, 0.7), (640, 13, 0.45), (1260, 15, 0.25)]) * 0.05
    y = boom * 1.0 + fit(thud(r, 1.3), len(t)) * 0.8 + clunk + fit(rattle(0.7, r, 40, heavy=True), len(t)) * 0.25
    return y * k


def splash_sheet(r, k=1.0, dur=1.3):
    """water bursting out sideways from under the tyres: a hard slap and a hiss that falls away"""
    t = tt(dur); nz = r.standard_normal(len(t))
    slap = bp(nz, 400, 5000) * np.exp(-t / 0.06) * 0.9
    hiss = bp(nz, 900, 9000) * np.exp(-t / 0.4) * 0.6
    drops = np.zeros(len(t))
    for _ in range(int(60 * k)):
        i = ns(r.uniform(0.15, dur * 0.9)); c = reson(np.r_[1.0, np.zeros(ns(0.04))], r.uniform(900, 3500), 25) * 0.02
        drops[i:i + len(c)] += c[: len(t) - i]
    return (slap + hiss + drops) * k


def spray_hiss(dur, r, pts, bright=7000):
    """tyres rolling through water: a steady watery hiss with a slosh, shaped by pts"""
    n = ns(dur); nz = r.standard_normal(n)
    y = bp(nz, 600, bright) * (0.8 + 0.2 * smooth_noise(n, r, 6)) + lp(colored(n, r, 1.0), 500) * 0.3
    return y * env(n, pts)


def brakes(dur, r, k=1.0):
    """anti-skid: the brakes grab and release ~12 times a second, a juddering groan"""
    n = ns(dur); t = np.arange(n) / SR
    g = lp((np.sin(TAU * 12 * t + 2 * smooth_noise(n, r, 2)) > 0.1).astype(float), 60, 1)
    groan = bp(r.standard_normal(n), 120, 900) * 0.8 + np.sin(phase(95 + 10 * smooth_noise(n, r, 3))) * 0.3
    return groan * (0.35 + 0.65 * g) * k * env(n, [(0, 0), (0.15, 1), (dur - 0.2, 1), (dur, 0)])


def grass_run(dur, r, stop):
    """the plane ploughing through wet grass: a rumble, a wet swish, mud clods, slowing to a stop at `stop`"""
    n = ns(dur); t = np.arange(n) / SR; v = np.clip(1 - t / stop, 0, 1)
    y = lp(colored(n, r, 2.0), 140) * 1.0 * v + bp(r.standard_normal(n), 700, 3200) * 0.45 * v ** 1.5 * (0.7 + 0.3 * smooth_noise(n, r, 8))
    for _ in range(26):
        tm = r.uniform(0, stop * 0.95); i = ns(tm); c = fit(thud(r, 0.5), ns(0.35)) * (1 - tm / stop)
        y[i:i + len(c)] += c[: n - i] * 0.5
    return y


# ---------------------------------------------------------------- weather
def rain(dur, r, k=1.0, muffle=None, drops=300):
    """rain: a hiss of many drops plus single drops close by; muffle = low-pass Hz when heard through glass/fuselage"""
    n = ns(dur); y = bp(r.standard_normal(n), 400, 9000) * 0.5 + lp(colored(n, r, 1.0), 1500) * 0.4
    m = int(drops * k * dur); imp = np.zeros(n); idx = r.integers(0, n, m); imp[idx] = r.uniform(0.2, 1.0, m)
    y += resbank(imp, [(1800, 8, 0.5), (3200, 10, 0.4), (5200, 12, 0.3)]) * 0.08
    y *= k * (0.9 + 0.1 * smooth_noise(n, r, 0.4))
    return lp(y, muffle) * 1.6 if muffle else y


def patter(dur, r, rate=70, glass=True):
    """big drops hitting a windscreen / fuselage close up: small ticks with a hollow body"""
    n = ns(dur); imp = np.zeros(n); m = int(rate * dur); imp[r.integers(0, n, m)] = r.uniform(0.3, 1.0, m)
    modes = [(2400, 12, 0.6), (3900, 14, 0.4), (700, 6, 0.3)] if glass else [(500, 5, 0.6), (1300, 7, 0.4)]
    return resbank(imp, modes) * 0.12


def thunder(r, dur=4.0, crack=0.5):
    """a crack, then a long rolling rumble"""
    n = ns(dur); t = np.arange(n) / SR
    cr = hp(r.standard_normal(n), 1500) * np.exp(-t / 0.05) * crack * 0.6
    roll = lp(colored(n, r, 2.0), 220) * np.clip(t / 0.25, 0, 1) * np.exp(-t / (dur * 0.35)) * (0.75 + 0.25 * smooth_noise(n, r, 2.5))
    return cr + roll * 1.4


def bolts(wx):  # Film.tsx (dunia.ts): lightning flashes at these local scene times
    h = lambda x: (lambda s: s - np.floor(s))(np.sin(x * 127.1 + 311.7) * 43758.5453)
    return [t + 0.3 * h(i * 9 + (1 if wx == "storm" else 2)) for i, t in enumerate([0.35, 1.9, 3.3, 4.6])]


# ---------------------------------------------------------------- inside
def cabin_hum(dur, r, k=1.0):
    n = ns(dur); t = np.arange(n) / SR
    return (lp(colored(n, r, 1.0), 420) * 0.5 + np.sin(TAU * 117 * t) * 0.03 + hp(lp(r.standard_normal(n), 2500), 600) * 0.04) * k


def room_tone(dur, r, k=1.0, hall=False):
    n = ns(dur); y = lp(colored(n, r, 1.0), 300 if not hall else 900) * 0.15
    return y * k


def murmur(dur, r, voices=6):
    """a check-in hall: a few people talking far away (no words), soft"""
    y = np.zeros(ns(dur))
    for v in range(voices):
        b = babble(dur, r, r.uniform(100, 230), r.uniform(0.9, 1.15), rate=4.0, active=0.6)
        y += fit(mono(b), len(y)) * r.uniform(0.5, 1.0)
    return lp(y, 2200) * 0.25


def baby_cry(dur, r):
    """a baby crying: 'waa' cries with a falling pitch, little gasps between"""
    n = ns(dur); y = np.zeros(n); tm = 0.0
    while tm < dur - 0.3:
        L = r.uniform(0.55, 0.85); t = tt(L); u = t / L
        f0 = 430 * (1 + 0.22 * np.sin(np.pi * np.minimum(u * 1.3, 1)) - 0.12 * u) * (1 + 0.02 * np.sin(TAU * 6.5 * t))
        src = sum(np.sin(phase(f0 * k)) / k for k in range(1, 9))
        cry = resbank(src, [(1050, 6, 1.0), (1650, 7, 0.7), (3100, 8, 0.4)]) * 0.06 * np.sin(np.pi * u) ** 0.6
        cry += bp(r.standard_normal(len(t)), 1500, 5000) * 0.03 * np.sin(np.pi * u)
        i = ns(tm); y[i:i + len(cry)] += cry[: n - i]
        g = tt(0.14); gasp = bp(r.standard_normal(len(g)), 800, 3000) * 0.05 * np.sin(np.pi * g / 0.14)
        j = ns(tm + L + 0.02); y[j:j + len(gasp)] += gasp[: max(0, n - j)]
        tm += L + r.uniform(0.18, 0.3)
    return y


def grumble(dur, r):
    """the angry man shaking his fist: a low muttered rant (no words)"""
    return fit(mono(babble(dur, r, 105, 0.95, rate=5.5, active=0.9)), ns(dur)) * 0.7


def click(r):
    t = tt(0.03); return hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.002) * 0.6 + reson(np.r_[1.0, np.zeros(len(t) - 1)], 3200, 20) * 0.02


def shutter(r):  # a phone camera: two quick clicks
    y = np.zeros(ns(0.12)); a = click(r); y[: len(a)] += a; b = click(r) * 0.8; i = ns(0.06); y[i:i + len(b)] += b[: len(y) - i]; return y


def slide_paper(r, dur):  # a letter slid across a desk
    n = ns(dur); t = np.arange(n) / SR; return bp(r.standard_normal(n), 1200, 6000) * 0.18 * np.sin(np.pi * t / dur) ** 0.7


def siren(dur, r, far=1.0):
    """the airport fire truck's wail heard through rain, slowly rising and falling"""
    n = ns(dur); t = np.arange(n) / SR; f = 650 + 520 * (0.5 - 0.5 * np.cos(TAU * t / 2.6))
    y = np.sin(phase(f)) + 0.35 * np.sin(phase(f * 2)) + 0.15 * np.sin(phase(f * 3))
    return lp(y, 2600 - 900 * far) * 0.12 * env(n, [(0, 0), (0.6, 1), (dur - 0.4, 1), (dur, 0)])


def wipers(dur, r, t0):
    """windscreen wipers: a soft thunk at each end of the sweep (every 0.667 s, ruang.ts wipeAng) + rubber squeal"""
    n = ns(dur); y = np.zeros(n); k = int(np.ceil(t0 / 0.6667))
    while k * 0.6667 - t0 < dur:
        tm = k * 0.6667 - t0
        if tm >= 0:
            i = ns(tm); c = fit(thud(r, 0.35), ns(0.3)) * 0.5; y[i:i + len(c)] += c[: n - i]
            s = tt(0.45); sw = bp(r.standard_normal(len(s)), 1400, 3600) * 0.05 * np.sin(np.pi * s / 0.45) * (0.6 + 0.4 * np.sin(TAU * 31 * s))
            j = ns(tm + 0.1); y[j:j + len(sw)] += sw[: max(0, n - j)]
        k += 1
    return y


# ---------------------------------------------------------------- the track
def sfx_track():
    r = rng(2611); out = np.zeros((2, ns(DUR + 6)))
    P = lambda x, t, p=0.0, g=1.0: place(out, pan(mono(x), p), t, g)
    W = lambda x, t, g=1.0, a=0.5: place(out, widen(mono(x), r, 13, a), t, g)

    # S1a cabin after rain, frame 0 is mid-jolt: the slam, overhead bins rattle, gasps, popcorn, the bottle hits the
    # floor; the reverse thrust roars up through the floor
    W(cabin_hum(2.3, r), 0.0, 0.8); P(slam(r, 1.0), 0.0, 0.0, 0.9); W(rattle(1.0, r, 55, heavy=True), 0.0, 0.35)
    W(lp(reverse(2.6, r, 1.0), 900), 0.55, 0.5)
    for i, (k, tm, p) in enumerate([("oof", 0.04, -0.4), ("oh", 0.1, 0.3), ("ugh", 0.16, -0.1)]): P(oof(r, k), tm, p, 0.35)
    P(whoa(r), 0.28, 0.5, 0.25)
    for i in range(14): P(click(r) * 0.4, 0.45 + r.uniform(0, 0.6), r.uniform(-0.5, 0.2), 0.3)  # popcorn on seats and floor
    P(pop(r, 420, 160) * 0.6, 0.62, -0.5, 0.45); P(pop(r, 360, 150) * 0.4, 0.78, -0.55, 0.3)  # plastic bottle bounce
    # S1b outside, the wet runway: the roar, the slam, a sheet of water, the hiss, reverse thrust
    W(jet(1.8, r, [(0, 0.9), (0.45, 1.0), (1.8, 0.7)]), 2.3, 0.55); P(slam(r, 1.0), 2.75, 0.0, 0.85); W(splash_sheet(r, 0.8), 2.75, 0.6)
    W(spray_hiss(1.25, r, [(0, 0.6), (0.4, 0.4), (1.25, 0.3)]), 2.75, 0.25); W(reverse(1.0, r, 0.8), 3.45, 0.35)
    # S2 the apron: distant engines, two pairs of shoes, two trolley bags rattling on the joints
    W(jet(3.5, r, [(0, 0.15), (3.5, 0.15)], bright=900, whine=1.0, rumble=0.2), 4.0, 0.6)
    for k in range(6): P(stroll_step(r, 0.4), 4.15 + k * 0.56, -0.2, 0.3); P(stroll_step(r, 0.3), 4.42 + k * 0.53, 0.25, 0.25)
    W(rattle(3.4, r, 22) * 0.6, 4.05, 0.35)
    # S3a the butter landing: the roar sweeps past, a soft kiss on the wet runway, a light hiss
    W(whoosh(0.6, r), 7.25, 0.25); W(jet(3.1, r, [(0, 0.7), (1.4, 1.0), (3.1, 0.6)]), 7.5, 0.55)
    P(thud(r, 0.25), 8.9, 0.0, 0.35); W(spray_hiss(1.7, r, [(0, 0.0), (0.2, 0.35), (1.7, 0.25)]), 8.9, 0.3)
    # S3b the cabin claps; S3c a selfie; S3d her phone: the clip, hearts popping
    W(cabin_hum(2.4, r, 0.7), 10.6, 0.7); place(out, applause(2.3, r, 30), 10.7, 0.5)
    W(room_tone(1.6, r, 1.0, True), 13.0, 0.6); P(shutter(r), 13.75, 0.2, 0.5)
    for k in range(6): P(pop(r, 1100 + 80 * k, 600), 14.75 + k * 0.2, 0.15, 0.25)
    P(ding(r, 1760, 0.8), 15.5, 0.1, 0.25)
    # S4a the slam (wet), S4b inside: braced passengers, the slam, gasps; S4c the baby screams, the man rants
    W(whoosh(0.5, r), 15.8, 0.25); W(jet(1.3, r, [(0, 0.9), (1.3, 0.8)]), 16.0, 0.55); P(slam(r, 1.15), 16.3, 0.0, 0.9); W(splash_sheet(r, 0.9), 16.3, 0.6)
    W(cabin_hum(3.7, r), 17.3, 0.8); P(slam(r, 0.85), 17.65, 0.0, 0.7); W(rattle(0.9, r, 55, heavy=True), 17.65, 0.35)
    for k, tm, p in [("oh", 17.7, 0.3), ("oof", 17.75, -0.3), ("ow", 17.85, 0.5)]: P(oof(r, k), tm, p, 0.35)
    W(lp(reverse(3.0, r, 0.9), 900), 17.9, 0.45)
    P(baby_cry(1.8, r), 19.2, -0.2, 0.9); P(grumble(1.5, r), 19.45, 0.3, 0.5)
    # S5 the reviews: a quiet room, the thumb scrolls, a little ping on the last one
    W(room_tone(4.5, r), 21.0, 0.6); P(bp(r.standard_normal(ns(0.4)), 2000, 6000) * 0.05 * np.hanning(ns(0.4)), 21.6, 0.0)
    P(bp(r.standard_normal(ns(0.5)), 2000, 6000) * 0.05 * np.hanning(ns(0.5)), 22.6, 0.0); P(ding(r, 1320, 0.9), 23.9, 0.0, 0.2)
    # S6 the director's office: the letter slid across the desk, picked up
    W(room_tone(2.5, r), 25.5, 0.6); P(slide_paper(r, 0.7), 25.8, -0.2, 1.0); P(rustle(r, 0.45), 26.75, 0.2, 0.5)
    # S7a the check-in hall in the rain: murmur, rain through the glass, a far plane slams down, thunder; S7b Bu Wati
    W(murmur(4.0, r), 28.0, 0.8); W(rain(4.0, r, 0.8, muffle=1400), 28.0, 0.55)
    W(lp(jet(2.0, r, [(0, 0.3), (1.15, 0.5), (2.0, 0.35)]), 700), 28.0, 0.4); P(lp(slam(r, 1.0), 400), 29.3, 0.0, 0.5)
    W(lp(splash_sheet(r, 0.7), 1500), 29.3, 0.25); W(lp(thunder(r, 3.5, 0.2), 500), 28.0 + bolts("storm")[1] + 0.6, 0.45)
    P(oof(r, "oh", 210, 1.05), 30.2, 0.2, 0.15)  # Bu Wati's tiny gasp
    # S8a cockpit, grey: hum and wind; S8b wet landing: bang and spray; S8c storm: harder, thunder
    W(cabin_hum(2.0, r, 0.8), 32.0, 0.7); W(bp(r.standard_normal(ns(2.0)), 300, 2000) * 0.06, 32.0, 0.6)
    W(rain(2.2, r, 0.5), 34.0, 0.6); W(jet(2.2, r, [(0, 0.9), (0.5, 1.0), (2.2, 0.7)]), 34.0, 0.5); P(slam(r, 1.1), 34.5, 0.0, 0.85); W(splash_sheet(r, 1.0), 34.5, 0.7)
    W(spray_hiss(1.7, r, [(0, 0.7), (1.7, 0.5)]), 34.6, 0.3); W(reverse(1.5, r, 0.9), 35.2, 0.35)
    W(rain(2.3, r, 0.8), 36.2, 0.6); W(jet(2.3, r, [(0, 0.9), (0.45, 1.0), (2.3, 0.6)]), 36.2, 0.5); P(slam(r, 1.35), 36.65, 0.0, 0.95); W(splash_sheet(r, 1.4), 36.65, 0.8)
    W(spray_hiss(1.8, r, [(0, 0.9), (1.8, 0.6)]), 36.7, 0.35); W(thunder(r, 3.0, 0.5), 36.2 + bolts("storm")[1] + 0.5, 0.5)
    # S9 the rainy afternoon: heavy rain, thunder, two sets of engines far up the approach
    W(whoosh(0.6, r), 38.3, 0.2); W(rain(7.0, r, 1.0), 38.5, 0.8)
    for b in bolts("rain")[:3]: W(thunder(r, 3.5, 0.6), 38.5 + b + 0.7, 0.5)
    W(lp(jet(3.5, r, [(0, 0.15), (3.5, 0.45)]), 900), 42.0, 0.4); W(thunder(r, 3.2, 0.3), 42.0 + bolts("rain")[1] + 0.9, 0.4)
    # S10a Bayu lands soft in the rain: the roar, a long fan of spray; S10b his cabin claps, rain on the fuselage
    W(rain(2.5, r, 1.0), 45.5, 0.75); W(jet(2.5, r, [(0, 0.7), (1.1, 1.0), (2.5, 0.7)]), 45.5, 0.55); P(thud(r, 0.25), 46.6, 0.0, 0.3)
    W(spray_hiss(1.4, r, [(0, 0.2), (0.4, 1.0), (1.4, 0.9)]), 46.6, 0.45)
    W(cabin_hum(2.0, r, 0.8), 48.0, 0.7); W(rain(2.0, r, 0.8, muffle=900), 48.0, 0.5); place(out, applause(1.9, r, 30), 48.1, 0.45)
    # S11a his cockpit: standing on the brakes, rain on the windscreen, wipers; it will not stop
    W(rain(2.3, r, 0.7, muffle=2500), 50.0, 0.5); W(patter(2.3, r, 80), 50.0, 0.7); W(wipers(2.3, r, 0.0), 50.0, 0.8)
    W(brakes(2.3, r, 1.0), 50.0, 0.5); W(lp(reverse(2.3, r, 1.0), 1200), 50.0, 0.5)
    # S11b the main gear on a mirror of water: a rushing hiss, spray like a speedboat
    W(rain(2.2, r, 1.0), 52.3, 0.6); W(spray_hiss(2.2, r, [(0, 1.2), (2.2, 1.1)], 9000), 52.3, 0.7); W(jet(2.2, r, [(0, 0.6), (2.2, 0.6)], bright=900), 52.3, 0.35)
    # S11c past the red lights onto the grass, a ploughing rumble, it stops; the siren starts
    W(rain(4.5, r, 1.0), 54.5, 0.7); W(spray_hiss(0.4, r, [(0, 1.0), (0.4, 0.0)]), 54.5, 0.5); W(grass_run(4.3, r, 3.9), 54.7, 0.75)
    W(jet(4.5, r, [(0, 0.6), (3.0, 0.4), (4.5, 0.15)], bright=900), 54.5, 0.35); W(siren(3.6, r, 1.0), 57.4, 0.6)
    # S12a on the wet grass, passengers in blankets by the truck: siren near, engine idling, rain
    W(rain(1.8, r, 1.0), 59.0, 0.75); W(siren(1.9, r, 0.3), 59.0, 0.8); W(lp(colored(ns(1.8), r, 2.0), 120) * 0.6, 59.0, 0.5)
    # S12b Hartono's plane slams down, water sheets burst, the tyres press through
    W(rain(1.8, r, 1.0), 60.8, 0.7); W(jet(1.8, r, [(0, 0.9), (0.55, 1.0), (1.8, 0.7)]), 60.8, 0.55); P(slam(r, 1.4), 61.35, 0.0, 1.0)
    W(splash_sheet(r, 1.5), 61.35, 0.85); P(splash_big(r)[0] if np.ndim(splash_big(r)) > 1 else splash_big(r), 61.38, 0.0, 0.25); W(reverse(1.25, r, 1.0), 61.6, 0.4)
    # S12c wide: rain, the siren far off, his engines spooling down; S12d his quiet cabin, rain on the fuselage
    W(rain(2.4, r, 1.0), 62.6, 0.7); W(siren(2.4, r, 1.0), 62.6, 0.35); W(jet(2.4, r, [(0, 0.5), (2.4, 0.1)], bright=800, whine=1.0), 62.6, 0.4)
    W(cabin_hum(1.5, r, 0.5), 65.0, 0.6); W(rain(1.5, r, 0.7, muffle=800), 65.0, 0.6); W(patter(1.5, r, 25, glass=False), 65.0, 0.4)
    # S13 the cutaway: rain on the water film close up; slow motion: a low rolling rumble and the long hiss of a tyre
    # riding on water, the brakes lock (clunk) and it slides on; then the firm touchdown punches through (deep boom)
    W(whoosh(0.7, r), 66.2, 0.25); W(rain(11.5, r, 0.7), 66.5, 0.55); W(patter(2.5, r, 60, glass=False), 66.5, 0.6)
    roll = lp(colored(ns(6.0), r, 2.0), 90) * env(ns(6.0), [(0, 0), (0.6, 1), (4.5, 1), (4.6, 0.45), (6.0, 0.35)])
    W(roll, 69.0, 0.45); W(lp(spray_hiss(6.0, r, [(0, 0), (0.8, 0.9), (6.0, 0.8)], 5000), 3000), 69.0, 0.55)
    P(lp(slam(r, 0.5), 600), 73.5, 0.0, 0.5)
    P(lp(slam(r, 1.5), 300), 75.55, 0.0, 1.0); W(lp(splash_sheet(r, 1.6, 2.2), 2500), 75.55, 0.8); W(lp(reverse(2.4, r, 0.5), 600), 75.7, 0.4)
    # S14 the close: rain on the windscreen, the wipers sweep, everything fades out
    W(rain(5.0, r, 0.7, muffle=2500), 78.0, 0.5); W(patter(5.0, r, 70), 78.0, 0.7); W(wipers(5.0, r, 0.0), 78.0, 0.8); W(cabin_hum(5.0, r, 0.6), 78.0, 0.6)
    t = np.arange(out.shape[1]) / SR; out *= np.interp(t, [0, 0.01, 81.5, 83.0], [1, 1, 1, 0])
    return out[:, : ns(DUR)]


def main(outdir):
    import os
    os.makedirs(outdir, exist_ok=True)
    sfx = sfx_track(); sfx *= dbg(-20.0 - integrated(sfx)); sfx = limit(sfx, 0.7)
    write_wav(f"{outdir}/pilot_sfx.wav", sfx)
    print(f"sfx: {integrated(sfx):.1f} LUFS, max momentary {momentary_max(sfx):.1f}, true peak {true_peak(sfx):.1f} dBTP, {sfx.shape[1] / SR:.2f}s")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../out/pilot/audio")

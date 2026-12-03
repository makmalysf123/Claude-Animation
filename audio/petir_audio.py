# Sound effects for "Petir di Lapangan" (src/videos/petir/Film.tsx, 115.4 s). Effects + ambience only: no music, no
# narration, no laughs. Cues are global seconds (scene start + local time in Film.tsx).
# The sounds the story hangs on: the first far rumble of thunder (every time), Udin's windows banging shut one by one,
# the referee's whistle, the sky splitting at the final, and THE strike on the beringin (a crack, then a ringing hush).
# Usage (from audio/): ../.tools/py/bin/python3 petir_audio.py ../out/petir/audio  -> petir_sfx.wav
import sys
import numpy as np
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, resbank, colored, smooth_noise, pan, place, widen, phase,
                 write_wav, integrated, true_peak, momentary_max, dbg)
from sfx_gen import whoosh, bird_chirps, crickets, breeze, babble, rattle, hurrah, applause, wood_crack, timber_tear, stroll_step
from ketindihan_audio import thud, limit
from pilot_audio import rain, patter, thunder, murmur, click, slam
from cip_audio import crackle, sizzle, drone, env, fit, mono, place_m

DUR = 115.4


# ---------------------------------------------------------------- weather / sky
def rumble(r, dur=3.5, k=1.0, far=1.0):
    """thunder far away: no crack, a low roll that swells and fades (far 1 = very distant, darker)"""
    n = ns(dur); t = np.arange(n) / SR
    roll = lp(colored(n, r, 2.0), 260 - 120 * far) * np.clip(t / (0.35 + 0.4 * far), 0, 1) * np.exp(-t / (dur * 0.38))
    return roll * (0.7 + 0.3 * smooth_noise(n, r, 2.0 + far)) * 1.6 * k


def big_crack(r, dur=5.0, k=1.0):
    """lightning right overhead: a tearing crack (ripping cloth of noise), a deep boom, then a long roll"""
    n = ns(dur); t = np.arange(n) / SR
    tear = hp(r.standard_normal(n), 900) * np.exp(-t / 0.09) * (0.6 + 0.4 * (np.sin(TAU * 38 * t) > 0)) * 0.9
    boom = np.sin(phase(52 * (1 - 0.4 * np.minimum(t, 0.5) / 0.5))) * np.exp(-t / 0.45) * 0.9
    roll = lp(colored(n, r, 2.0), 240) * np.clip(t / 0.2, 0, 1) * np.exp(-t / (dur * 0.35)) * (0.7 + 0.3 * smooth_noise(n, r, 3)) * 1.5
    return (tear + boom + roll) * k


def rain_metal(dur, r, k=1.0):
    """heavy rain heard inside the angkot: drumming on the tin roof + hiss through the glass"""
    roof = patter(dur, r, 260, glass=False) * 1.6 + lp(colored(ns(dur), r, 1.2), 900) * 0.25
    return (roof + rain(dur, r, 0.6, muffle=2500)) * k


def leaves_rain(dur, r, k=1.0):
    """rain on a big canopy: a softer, leafy patter"""
    n = ns(dur); y = bp(colored(n, r, 0.5), 600, 6000) * 0.4 + patter(dur, r, 180, glass=False) * 0.6
    return y * (0.85 + 0.15 * smooth_noise(n, r, 0.6)) * k


def ring_hush(dur, r, k=1.0):
    """the ears after a strike that close: a high ringing tone fading, everything else gone"""
    n = ns(dur); t = np.arange(n) / SR
    return (np.sin(TAU * 3150 * t) * 0.05 + np.sin(TAU * 4720 * t) * 0.02) * np.exp(-t / (dur * 0.45)) * np.clip(t / 0.05, 0, 1) * k


# ---------------------------------------------------------------- people / things
def whistle(r, dur=0.8, k=1.0):
    """a referee's pea whistle: ~2.9 kHz tone trilled by the pea, breathy"""
    n = ns(dur); t = np.arange(n) / SR
    trill = 1 + 0.5 * np.sin(TAU * (34 + 4 * smooth_noise(n, r, 3)) * t)
    f = 2900 * (1 + 0.04 * np.sin(TAU * 34 * t) + 0.01 * smooth_noise(n, r, 5))
    tone = (np.sin(phase(f)) + 0.25 * np.sin(phase(2 * f))) * trill * 0.35 + bp(r.standard_normal(n), 2000, 6000) * 0.08
    return tone * k * env(n, [(0, 0), (0.02, 1), (dur - 0.08, 0.9), (dur, 0)])


def window_slam(r, k=1.0):
    """a sliding glass pane banged shut in its aluminium frame: a slap, a glassy ring, a short rattle"""
    d = 0.6; t = tt(d); b = r.standard_normal(len(t)) * np.exp(-t / 0.006)
    glass = resbank(b, [(2100, 30, 1.0), (3400, 34, 0.6), (5200, 40, 0.35)]) * 0.05
    frame = resbank(b, [(780, 14, 1.0), (1300, 16, 0.6)]) * 0.08
    return (fit(thud(r, 0.5), len(t)) * 0.5 + glass + frame + fit(mono(rattle(0.3, r, 50)), len(t)) * 0.2) * k


def door_slide(r, dur=0.4, close=True, k=1.0):
    """the angkot's sliding door rolling on its rail, then latching (close) or knocking back (open)"""
    n = ns(dur); roll = bp(colored(n, r, 1.0), 200, 2400) * (0.6 + 0.4 * smooth_noise(n, r, 25)) * env(n, [(0, 0), (0.04, 1), (dur - 0.05, 1), (dur, 0)]) * 0.5
    y = np.zeros(n + ns(0.5)); y[:n] += roll
    end = slam(r, 0.35) if close else thud(r, 0.4) * 0.5
    place_m(y, fit(end, ns(0.5)), dur - 0.03); return y * k


def knock_glass(r, k=1.0):
    """a knuckle rapping a car window"""
    d = 0.18; t = tt(d); b = r.standard_normal(len(t)) * np.exp(-t / 0.002)
    return (resbank(b, [(1450, 18, 1.0), (2600, 22, 0.5), (420, 8, 0.6)]) * 0.12 + fit(thud(r, 0.25), len(t)) * 0.3) * k


def slap_metal(r, k=1.0):
    """an open hand slapping the van's side panel: a hollow 'dung'"""
    d = 0.5; t = tt(d); b = r.standard_normal(len(t)) * np.exp(-t / 0.004)
    return (resbank(b, [(190, 10, 1.0), (430, 14, 0.7), (870, 16, 0.4)]) * 0.12 + hp(b, 2000) * 0.05) * k


def kick(r, k=1.0):
    """a foot hitting a football"""
    d = 0.2; t = tt(d); return (np.sin(phase(140 * (1 - 0.4 * np.minimum(t, 0.05) / 0.05))) * np.exp(-t / 0.03) + bp(r.standard_normal(len(t)), 300, 3000) * np.exp(-t / 0.01) * 0.4) * 0.5 * k


def steps(dur, r, rate, wet=0.0, k=1.0):
    """footsteps on grass (wet 1: splashing through puddles and mud)"""
    y = np.zeros(ns(dur + 0.4)); tm = 0.02
    while tm < dur:
        s = mono(stroll_step(r, 0.7)) * 0.6
        if wet > 0:
            sp = bp(r.standard_normal(ns(0.18)), 500, 5000) * np.exp(-tt(0.18) / 0.04) * 0.35 * wet
            s = np.concatenate([s, np.zeros(max(0, len(sp) - len(s)))]); s[: len(sp)] += sp
        place_m(y, s * r.uniform(0.7, 1.0), tm); tm += 1 / rate * r.uniform(0.85, 1.15)
    return y[: ns(dur)] * k


def van(dur, r, gain=1.0, rpm=1800):
    """a small petrol microbus engine: a busy four-cylinder buzz"""
    n = ns(dur); f = rpm / 30 * (1 + 0.01 * smooth_noise(n, r, 3)); ph = phase(f)
    y = lp((0.5 + 0.5 * np.cos(ph)) ** 4, 900) + 0.3 * np.sin(ph) + bp(r.standard_normal(n), 200, 2500) * 0.15
    return hp(np.tanh(y * 1.2), 40) * gain


def beep(r, f=520, dur=0.22, k=1.0):
    """an angkot horn: a thin, buzzy toot"""
    n = ns(dur); ph = phase(np.full(n, float(f)))
    y = sum(np.sin(h * ph) / h for h in (1, 2, 3, 5)); return lp(np.tanh(y * 1.5), 3000) * env(n, [(0, 0), (0.01, 1), (dur - 0.03, 1), (dur, 0)]) * 0.3 * k


def cicadas(dur, r, k=1.0):
    """a hot afternoon: garengpung buzzing in the trees (a pulsing whine)"""
    n = ns(dur); t = np.arange(n) / SR; y = np.zeros(n)
    for f0, rate in ((4300, 38), (5100, 44), (3800, 31)):
        y += np.sin(TAU * f0 * t + 2 * smooth_noise(n, r, 2)) * (0.5 + 0.5 * np.sin(TAU * rate * t)) ** 2 * (0.6 + 0.4 * smooth_noise(n, r, 0.3))
    return hp(y, 2500) * 0.05 * k


def pop(r, k=1.0):
    """a phone notification 'like' pop"""
    d = 0.09; t = tt(d); return np.sin(phase(900 + 900 * t / d)) * np.exp(-t / 0.02) * 0.12 * k


def fan_swish(r, k=1.0):
    d = 0.22; t = tt(d); return bp(r.standard_normal(len(t)), 300, 2200) * np.sin(np.pi * t / d) ** 2 * 0.25 * k


def drip(r, k=1.0):
    d = 0.12; t = tt(d); return np.sin(phase(1400 - 600 * t / d)) * np.exp(-t / 0.02) * 0.08 * k


def clink(r, k=1.0):
    d = 0.2; t = tt(d); return resbank(r.standard_normal(len(t)) * np.exp(-t / 0.002), [(2900, 40, 1.0), (4600, 50, 0.5)]) * 0.05 * k


def zap(dur, r, k=1.0):
    """an electric arc: a fat buzzing crackle"""
    n = ns(dur); t = np.arange(n) / SR; hum = np.sign(np.sin(TAU * 100 * t)) * 0.25 + np.sin(TAU * 200 * t) * 0.2
    y = hum * (0.6 + 0.4 * smooth_noise(n, r, 30)) + crackle(dur, r, [(0, 1), (dur, 1)], 300) * 2
    return bp(y, 80, 9000) * env(n, [(0, 0), (0.01, 1), (dur - 0.05, 0.8), (dur, 0)]) * k


def rise(dur, r, f0=200, f1=900, k=1.0):
    """a soft rising synth tone (the height bars growing)"""
    n = ns(dur); f = np.geomspace(f0, f1, n); y = np.sin(phase(f)) + 0.3 * np.sin(phase(2 * f))
    return lp(y, 2500) * env(n, [(0, 0), (0.1, 1), (dur - 0.15, 1), (dur, 0)]) * 0.12 * k


def tag_pop(r, k=1.0):
    d = 0.16; t = tt(d); return (np.sin(phase(600 + 1200 * t / d)) * np.exp(-t / 0.05) * 0.15 + hp(r.standard_normal(len(t)), 3000) * np.exp(-t / 0.004) * 0.1) * k


def scribble(r, dur=0.3, k=1.0):
    """a marker striking through a word"""
    n = ns(dur); return bp(r.standard_normal(n), 1500, 6000) * (0.6 + 0.4 * smooth_noise(n, r, 40)) * env(n, [(0, 0), (0.02, 1), (dur - 0.03, 1), (dur, 0)]) * 0.18 * k


def creak_rock(dur, r, k=1.0):
    """the angkot's springs groaning as bodies cram in"""
    n = ns(dur); t = np.arange(n) / SR; sw = 0.5 + 0.5 * np.sin(TAU * 2.1 * t)
    y = bp(r.standard_normal(n), 300, 1400) * sw ** 3 * 0.3 + mono(rattle(dur, r, 20))[:n] * 0.15
    return y * k


def crowd(dur, r, k=1.0, voices=8):
    """a village football crowd: chatter and the odd shout (no laughter)"""
    y = murmur(dur, r, voices) * 1.4
    for i in range(int(dur * 0.8)):
        h = mono(hurrah(r, r.uniform(120, 260), r.uniform(0.9, 1.2), kid=r.uniform() < 0.3)) * 0.18
        place_m(y, h, r.uniform(0, max(0.01, dur - 0.6)))
    return y * k


# ---------------------------------------------------------------- the track
def sfx_track():
    r = rng(2201); out = np.zeros((2, ns(DUR + 6)))
    P = lambda x, t, p=0.0, g=1.0: place(out, pan(mono(x), p), t, g)
    W = lambda x, t, g=1.0, a=0.5: place(out, widen(mono(x), r, 13, a), t, g)
    S = lambda x, t, g=1.0: place(out, x, t, g)  # already stereo
    IN = 1800  # heard from inside the shut angkot: the glass takes the top off

    # ---- ACT 1, bright day
    # P1 0-2.5 the match, a breeze; a FAR rumble at 1.25 (the first thunder)
    S(breeze(2.5, r, 0.6), 0.0, 0.4); P(bird_chirps(2.5, r, 0.5), 0.0, 0.3, 0.2); W(crowd(2.5, r), 0.0, 0.35)
    for tm in (0.4, 1.5, 2.2): P(kick(r, 0.8), tm, -0.2, 0.3)
    W(rumble(r, 3.8, 1.0, 1.0), 1.15, 0.6)
    # P2 2.5-4.7 Udin gets up (chair scrape 2.8), walks, slides the door open (3.75), climbs in (4.25)
    S(breeze(2.2, r, 0.5), 2.5, 0.3); W(crowd(2.2, r), 2.5, 0.22)
    P(bp(r.standard_normal(ns(0.25)), 300, 2500) * np.exp(-tt(0.25) / 0.08) * 0.3, 2.78, -0.2, 0.5)
    P(steps(0.95, r, 2.2), 2.82, -0.1, 0.5); P(door_slide(r, 0.3, close=False), 3.75, 0.0, 0.7); P(thud(r, 0.5), 4.25, 0.0, 0.4)
    # P3 4.7-7.05 the panes bang shut one by one
    S(breeze(2.35, r, 0.5), 4.7, 0.3); W(crowd(2.35, r), 4.7, 0.18)
    for tm in (4.86, 5.28, 5.81, 6.36): P(window_slam(r, 1.0), tm, 0.15, 0.85)
    # P4 7.05-9.45 the sunny pitch; two puzzled players; a far bank of cloud
    S(breeze(2.4, r, 0.7), 7.05, 0.4); P(bird_chirps(2.4, r, 0.6), 7.05, -0.3, 0.25); W(crowd(2.4, r), 7.05, 0.2)

    # ---- ACT 2: Agustusan
    # Q1 9.45-11.75 the kampung: flags snapping, birds, a mother and boy walking
    S(breeze(2.3, r, 0.8), 9.45, 0.45); P(bird_chirps(2.3, r, 0.8), 9.45, 0.3, 0.3); P(steps(2.3, r, 2.0), 9.45, 0.2, 0.25)
    # Q2 11.75-13.65 warming up by the goal: kicks, a shout
    W(crowd(1.9, r, 0.8, 4), 11.75, 0.3); P(kick(r), 12.1, 0.2, 0.5); P(kick(r, 0.8), 13.1, -0.2, 0.4)
    # Q3 13.65-15.6 the angkot comes down the road at the lens, toots, sweeps past, the team cheering out the windows
    n = ns(1.95); t = np.arange(n) / SR; near = 1 / (1 + ((t - 0.9) / 0.45) ** 2)
    W(van(1.95, r, 1.0, 2000) * (0.25 + 0.75 * near), 13.65, 0.6); W(bp(colored(n, r, 0.8), 200, 3000) * near * 0.5, 13.65, 0.3)
    P(beep(r, 520), 13.85, 0.0, 0.6); P(beep(r, 520), 14.1, 0.0, 0.6)
    for i in range(4): P(hurrah(r, r.uniform(130, 220), 1.0), 14.2 + i * 0.3, -0.3 + 0.2 * i, 0.3)
    # Q4 15.6-18.3 Dodi dribbles: quick kicks, running steps, the crowd lifting
    W(crowd(2.7, r, 1.2), 15.6, 0.35); P(steps(2.7, r, 4.5), 15.6, 0.0, 0.35)
    for tm in (15.8, 16.25, 16.7, 17.15, 17.6): P(kick(r, 0.6), tm, 0.0, 0.4)

    # ---- ACT 3: grey sky, the referee
    # R1 18.3-19.95 the match; thunder at 19.05, nearer
    W(crowd(1.65, r), 18.3, 0.35); S(breeze(1.65, r, 0.9), 18.3, 0.4); W(rumble(r, 3.5, 1.0, 0.6), 18.95, 0.75)
    # R2 19.95-24.4 Udin calls; Dodi trudges over (21.35-23.6), climbs in, the door rolls shut (23.95)
    W(crowd(4.45, r, 0.8), 19.95, 0.25); S(breeze(4.45, r, 0.8), 19.95, 0.35)
    P(steps(2.2, r, 2.0), 21.35, 0.1, 0.5); P(thud(r, 0.4), 23.7, 0.0, 0.35); P(door_slide(r, 0.32, close=True), 23.95, 0.0, 0.7)
    # R3 24.4-26.1 confused players; the ball rolls to a stop
    W(murmur(1.7, r, 5), 24.4, 0.35); S(breeze(1.7, r, 0.8), 24.4, 0.35)
    # R4 26.1-30.25 Bang Jaja: the whistle blasts at the angkot (28.15, 29.3)
    W(crowd(4.15, r, 0.6), 26.1, 0.2); S(breeze(4.15, r, 0.8), 26.1, 0.35)
    P(whistle(r, 0.95), 28.15, 0.0, 0.8); P(whistle(r, 0.55), 29.3, 0.0, 0.7)
    # R5 30.25-33.4 inside the shut angkot: the outside goes dull; Jaja's shouting muffled through the glass
    W(lp(colored(ns(3.15), r, 1.0), 400) * 0.1, 30.25, 0.4); W(lp(crowd(3.15, r, 0.6), IN), 30.25, 0.15)
    P(lp(mono(babble(2.7, r, 150, 1.0, rate=5.5, active=0.85)), 900) * 0.6, 30.35, -0.4, 0.22)
    # R6 33.4-35.55 knuckles on the glass (33.75, 34.02, 34.29)
    S(breeze(2.15, r, 0.6), 33.4, 0.25)
    for tm in (33.75, 34.02, 34.29): P(knock_glass(r), tm, -0.1, 0.9)
    # R7 35.55-39.5 he slaps the angkot's body (36.3, 36.85)
    S(breeze(3.95, r, 0.7), 35.55, 0.3); W(crowd(3.95, r, 0.5), 35.55, 0.15)
    P(slap_metal(r), 36.3, 0.1, 0.85); P(slap_metal(r, 0.9), 36.85, 0.1, 0.8)
    # R8 39.5-43.2 whip pan (40.05) to the beringin: cool shade, rustling leaves, people chatting under it
    W(whoosh(0.5, r, 0.25, 300, 3000), 39.95, 0.5)
    S(breeze(2.75, r, 0.9, bright=1400), 40.45, 0.5); P(murmur(2.75, r, 4), 40.45, -0.2, 0.3); P(bird_chirps(2.75, r, 0.6), 40.45, 0.4, 0.25)

    # ---- ACT 4: hot sun, the mocking
    # S1 43.2-45.2 a girl films it on her phone (record beep 43.45)
    W(cicadas(2.0, r), 43.2, 0.5); W(murmur(2.0, r, 5), 43.2, 0.3); P(np.sin(TAU * 1760 * tt(0.08)) * 0.12, 43.45, 0.2, 0.4)
    # S2 45.2-47.8 the clip spreads: likes popping, the crowd chattering
    W(cicadas(2.6, r), 45.2, 0.4); W(crowd(2.6, r, 0.9, 6), 45.2, 0.35)
    for i in range(12): P(pop(r), 45.3 + i * 0.19 + r.uniform(0, 0.06), 0.3, 0.5)
    # S3 47.8-51.0 inside: the oven. Muffled cicadas, the tin creaking in the heat, a fly
    W(lp(cicadas(3.2, r, 1.5), 3000), 47.8, 0.35); W(drone(3.2, r, 98, 0.5), 47.8, 0.25)
    for tm in (48.3, 49.4, 50.2): P(click(r) * 0.4, tm, r.uniform(-0.5, 0.5), 0.35)
    n = ns(3.2); fly = np.sin(phase(220 + 30 * smooth_noise(n, r, 4))) * (0.5 + 0.5 * smooth_noise(n, r, 1.5)) * 0.06; W(fly, 47.8, 0.4)
    # S4 51.0-53.5 sweat: drips, Dodi fanning himself (from 52.0)
    W(lp(cicadas(2.5, r, 1.5), 3000), 51.0, 0.35)
    for i in range(6): P(drip(r), 51.2 + i * 0.36, r.uniform(-0.3, 0.3), 0.5)
    for i in range(6): P(fan_swish(r), 52.05 + i * 0.22, -0.2, 0.45)
    # S5 53.5-57.0 under the beringin: leaves, coffee, cups clinking, chatter
    S(breeze(3.5, r, 0.9, bright=1400), 53.5, 0.45); P(murmur(3.5, r, 5), 53.5, 0.0, 0.4)
    for tm in (54.0, 54.9, 55.8, 56.4): P(clink(r), tm, r.uniform(-0.4, 0.4), 0.6)

    # ---- ACT 5: weeks pass
    # T1 57.0-61.25 three Sundays: each time a far strike on the sawah (57.7, 59.15, 60.5)
    W(crowd(4.25, r, 0.7), 57.0, 0.25); S(breeze(4.25, r, 0.8), 57.0, 0.35)
    for tm in (57.7, 59.15, 60.5): W(rumble(r, 2.6, 0.9, 0.85), tm + 0.25, 0.6)
    # T2 61.25-66.05 inside, Dodi whispering; kids outside (muffled)
    W(lp(colored(ns(4.8), r, 1.0), 400) * 0.08, 61.25, 0.4); W(lp(crowd(4.8, r, 0.5, 4), IN), 61.25, 0.15)
    # T3 66.05-67.7 silence on his face; a far rumble behind the glass at 67.15
    W(lp(rumble(r, 2.2, 0.8, 0.9), 600), 67.15, 0.45)

    # ---- ACT 6: the final, the storm
    # U1 67.7-69.5 the final: a bigger crowd, wind picking up
    W(crowd(1.8, r, 1.3, 10), 67.7, 0.4); S(breeze(1.8, r, 1.3, gust=0.4), 67.7, 0.45)
    # U2 69.5-71.75 play on; the sky SPLITS at 70.68; the rain hits like a wall
    W(crowd(1.2, r, 1.0, 8), 69.5, 0.35); P(kick(r), 69.8, 0.0, 0.4); S(breeze(2.25, r, 1.5, gust=0.5), 69.5, 0.5)
    W(big_crack(r, 5.0, 1.0), 70.66, 1.0)
    n = ns(1.1); W(rain(1.1, r, 1.0) * np.linspace(0, 1, n) ** 0.7, 70.65, 0.8)
    # U3 71.75-74.1 the downpour on the angkot (outside); thunder 73.35
    W(rain(2.35, r, 1.0), 71.75, 0.8); W(patter(2.35, r, 200, glass=False), 71.75, 0.4); W(thunder(r, 3.0, 0.4), 73.3, 0.55)
    # U4 74.1-76.0 everyone runs for the tree, splashing
    W(rain(1.9, r, 1.0), 74.1, 0.8); P(steps(1.9, r, 7.0, wet=1.0), 74.1, -0.1, 0.55); P(steps(1.9, r, 6.0, wet=1.0), 74.1, 0.2, 0.45)
    # U5 76.0-79.0 under the tree: the rain on the leaves; Jaja leans back; a rumble (76.9); the rain thins to a hush
    n = ns(3.0); W(leaves_rain(3.0, r) * np.interp(np.arange(n) / SR, [0, 2.6, 3.0], [1, 1, 0.35]), 76.0, 0.7)
    W(rumble(r, 2.6, 0.8, 0.5), 76.85, 0.5); W(drone(3.0, r, 46, 0.8), 76.0, 0.35)
    # U6 79.0-80.55 THE STRIKE: a tearing crack, bark bursting (79.3), Jaja crumpling down the trunk (79.55, 79.75), a ringing hush
    W(big_crack(r, 5.5, 1.5), 79.0, 1.0); W(wood_crack(r), 79.28, 0.9); W(timber_tear(r, 0.9), 79.3, 0.5)
    P(thud(r, 0.5), 79.55, 0.0, 0.3); P(thud(r, 0.8), 79.75, 0.0, 0.45)
    W(sizzle(1.2, r, [(0, 1.0), (1.2, 0.4)]), 79.6, 0.4); W(crackle(1.0, r, [(0, 1.0), (1.0, 0.2)], 120), 79.3, 0.35)
    W(ring_hush(1.6, r), 79.63, 0.9); W(rain(0.95, r, 0.5) * np.linspace(0, 1, ns(0.95)), 79.6, 0.6)
    # U7 80.55-82.6 Jaja carried to the angkot, the others running for it too: splashing steps, carriers and runners
    W(rain(2.05, r, 0.9), 80.55, 0.75); P(steps(2.05, r, 3.2, wet=1.0), 80.55, 0.0, 0.5); P(steps(2.05, r, 5.5, wet=1.0), 80.6, 0.3, 0.35)
    # U8 82.6-84.05 the last two duck into the angkot (82.85, 83.15), the door slides shut (83.55); the rain easing
    W(rain(1.45, r, 0.6), 82.6, 0.65); P(thud(r, 0.4), 82.85, -0.1, 0.3); P(thud(r, 0.4), 83.15, -0.1, 0.3); P(door_slide(r, 0.3, close=True), 83.55, 0.0, 0.65); W(sizzle(1.45, r, [(0, 0.5), (1.45, 0.3)]), 82.6, 0.3)
    # U9 84.05-86.45 the angkot, untouched: lighter rain drumming on its roof
    W(rain(2.4, r, 0.45), 84.05, 0.6); W(patter(2.4, r, 90, glass=False), 84.05, 0.4)

    # ---- ACT 7: the studio, why
    # V1 86.45-89.0 the diorama: low hum; BESI/KAYU tags pop on (86.75, 87.05) and get struck out (88.2, 88.4); far rumble
    W(drone(2.55, r, 55, 0.6), 86.45, 0.3); P(tag_pop(r), 86.75, -0.3, 0.7); P(tag_pop(r), 87.05, 0.3, 0.7)
    P(scribble(r, 0.35), 88.2, -0.3, 0.7); P(scribble(r, 0.35), 88.4, 0.3, 0.7); W(rumble(r, 2.0, 0.6, 0.7), 87.4, 0.4)
    # V2 89.0-92.25 height bars rise (89.7, 90.0); the leader crackles its way down (90.6-92.0)
    W(drone(3.25, r, 55, 0.6), 89.0, 0.3); P(rise(0.6, r, 220, 440), 89.7, -0.3, 0.6); P(rise(0.8, r, 220, 880), 90.0, 0.3, 0.6)
    W(crackle(1.5, r, [(0, 0.3), (1.4, 1.0), (1.5, 0.6)], 160), 90.6, 0.55)
    # V3 92.25-94.35 the strike into the crown (93.19)
    W(big_crack(r, 3.0, 0.9), 93.15, 0.8)
    # V4 94.35-96.65 the side flash to the man (95.05, 95.35)
    P(zap(0.25, r), 95.05, 0.2, 0.7); P(zap(0.2, r), 95.35, 0.2, 0.6); W(drone(2.3, r, 55, 0.5), 94.35, 0.25)
    # V5 96.65-98.6 current spreading through the ground: a pulsing electric hum
    n = ns(1.8); t = np.arange(n) / SR; W(lp(zap(1.8, r, 0.5), 1200) * (0.5 + 0.5 * np.sin(TAU * 3 * t)) * env(n, [(0, 0), (0.2, 1), (1.4, 1), (1.8, 0)]), 96.85, 0.6)

    # ---- after the storm, the field
    # V6 98.6-101.0 drips off the angkot's roof, frogs, a bird coming back
    S(breeze(2.4, r, 0.4), 98.6, 0.3)
    for i in range(7): P(drip(r), 98.7 + i * 0.32 + r.uniform(0, 0.1), r.uniform(-0.5, 0.5), 0.6)
    P(crickets(2.4, r, 2), 98.6, -0.3, 0.15); P(bird_chirps(2.4, r, 0.3), 99.4, 0.4, 0.2)
    # V7 101.0-103.3 the split tree: embers crackling, smoke, drips
    W(crackle(2.3, r, [(0, 0.5), (2.3, 0.5)], 40), 101.0, 0.4); W(sizzle(2.3, r, [(0, 0.4), (2.3, 0.3)]), 101.0, 0.3)
    for i in range(5): P(drip(r), 101.2 + i * 0.4, r.uniform(-0.4, 0.4), 0.5)

    # ---- ACT 8: next August
    # W1 103.3-106.5 golden afternoon: the match, the crowd ... the first rumble (104.75) and everyone stops
    n = ns(3.2); t = np.arange(n) / SR; W(crowd(3.2, r, 1.0, 9) * np.interp(t, [0, 1.4, 1.75, 3.2], [1, 1, 0.15, 0.1]), 103.3, 0.4)
    S(breeze(3.2, r, 0.6), 103.3, 0.35); P(bird_chirps(3.2, r, 0.5), 103.3, 0.3, 0.2); P(kick(r), 103.7, 0.0, 0.4); P(kick(r, 0.8), 104.3, 0.1, 0.4)
    W(rumble(r, 3.5, 1.1, 0.9), 104.7, 0.7)
    # W2 106.5-110.15 the whole team stampedes to the angkot, crams in; the angkot rocks; the door bangs shut (109.75)
    P(steps(2.4, r, 9.0), 106.5, -0.1, 0.6); P(steps(2.4, r, 8.0), 106.55, 0.2, 0.5)
    for i in range(6): P(thud(r, 0.6), 108.35 + i * 0.25 + r.uniform(0, 0.03), r.uniform(-0.3, 0.3), 0.35)  # one by one through the door
    W(creak_rock(1.4, r), 108.5, 0.5); P(door_slide(r, 0.25, close=True), 109.8, 0.0, 0.75)
    # W3 110.15-115.4 inside, packed: breathing, the springs; one tiny peep of the whistle at the end (114.55); fade
    W(lp(colored(ns(5.2), r, 1.0), 400) * 0.08, 110.15, 0.4); W(creak_rock(1.2, r, 0.5), 110.15, 0.3)
    P(whistle(r, 0.22, 0.6), 114.55, 0.1, 0.45)

    t = np.arange(out.shape[1]) / SR; out *= np.interp(t, [0, 0.01, 115.0, 115.35, DUR], [1, 1, 1, 0, 0])
    return out[:, : ns(DUR)]


def main(outdir):
    import os
    os.makedirs(outdir, exist_ok=True)
    sfx = sfx_track(); sfx *= dbg(-20.0 - integrated(sfx)); sfx = limit(sfx, 0.7)
    write_wav(f"{outdir}/petir_sfx.wav", sfx)
    print(f"sfx: {integrated(sfx):.1f} LUFS, max momentary {momentary_max(sfx):.1f}, true peak {true_peak(sfx):.1f} dBTP, {sfx.shape[1] / SR:.2f}s")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../out/petir/audio")

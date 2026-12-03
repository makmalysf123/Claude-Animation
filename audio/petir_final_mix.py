"""Final sound for "Petir di Lapangan" (115.4 s, film time = voice time, no edit).

voice: public/petir/voice/voice.wav (ElevenLabs take, original speed)
sfx:   out/petir/audio/petir_sfx.wav   (petir_audio.py)
music: out/petir/audio/petir_music.wav (petir_music.py; silent at the strike 78.95-80.6)
Levels as in the approved finals (voice loudest, effects small but above the music, music smallest):
effects 8 LU under the voice, ducked 4 dB while the narrator talks, peaks 3 dB under the voice's peak;
music 14 LU under the voice, ducked 5 dB while talking. Mix to -15 LUFS, limited at -2.2 dBTP.

    cd audio && ../.tools/py/bin/python3 petir_final_mix.py   -> out/petir/audio/{voice48,sfx_mix,music_mix,mix}.wav
"""
import json
import numpy as np
from scipy.signal import resample_poly
from dsp import SR, ns, dbg, integrated, true_peak, momentary_max, short_term, read_wav, write_wav
from ketindihan_audio import limit
from garam_music import duck_curve

D = "../out/petir/audio"; DUR = 115.4; N = ns(DUR)
v, sr = read_wav("../public/petir/voice/voice.wav")
v = v.mean(0) if v.ndim == 2 else v
if sr != SR: v = resample_poly(v, SR // 100, sr // 100) if (SR % 100 == 0 and sr % 100 == 0) else v
voice = np.zeros((2, N)); m = min(N, len(v)); voice[:, :m] = v[:m]
sfx, _ = read_wav(f"{D}/petir_sfx.wav"); mus, _ = read_wav(f"{D}/petir_music.wav")
fitn = lambda x: x[:, :N] if x.shape[1] >= N else np.pad(x, ((0, 0), (0, N - x.shape[1])))
sfx, mus = fitn(sfx), fitn(mus)
words = json.load(open("../src/videos/petir/words.json"))
if not words[-1].get("brk"): words[-1]["brk"] = True

lv = integrated(voice)
sfx *= dbg(lv - 8.0 - integrated(sfx))
sfx = sfx * duck_curve(words, N, depth_db=-4.0)
sfx = limit(sfx, dbg(true_peak(voice) - 3.0), 0.004, 0.08)
mus *= dbg(lv - 14.0 - integrated(mus))
mus = mus * duck_curve(words, N, depth_db=-5.0)

mix = voice + sfx + mus
g = dbg(-15.0 - integrated(mix)); mix = limit(mix * g, dbg(-2.2), 0.004, 0.1)
write_wav(f"{D}/voice48.wav", voice * g); write_wav(f"{D}/sfx_mix.wav", sfx * g); write_wav(f"{D}/music_mix.wav", mus * g); write_wav(f"{D}/mix.wav", mix)
for name, x in (("voice", voice * g), ("sfx", sfx * g), ("music", mus * g), ("mix", mix)):
    print(f"{name:6s} {integrated(x):6.1f} LUFS  short-term max {np.max(short_term(x)):6.1f}  momentary max {momentary_max(x):6.1f}  TP {true_peak(x):5.1f}")
st = {k: short_term(x) for k, x in (("v", voice * g), ("s", sfx * g), ("m", mus * g))}
for i in range(0, len(st["v"]), 100):
    print(f"{i / 10:5.1f}s  voice {st['v'][i]:6.1f}  sfx {st['s'][i]:6.1f}  music {st['m'][i]:6.1f}")
a, b = ns(79.0), ns(80.5)
print("music RMS at the strike:", float(np.sqrt(np.mean(mus[:, a:b] ** 2))), " sfx RMS there:", float(np.sqrt(np.mean(sfx[:, a:b] ** 2))))

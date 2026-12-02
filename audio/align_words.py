"""Word timings for any narration: TTS the transcript with edge-tts (exact word times), align it to the real voice
with DTW on MFCC features (10 ms hop), carry each word through, snap phrase starts to voice onsets.
Generalized from audio/pilot_caption_align.py. MEAN_COST helps tell which transcript a recording follows (lower = closer).

    .tools/py/bin/python3 audio/align_words.py <voice.wav> <transcript.txt> <out.json> <tmp_dir>
"""
import sys, re, json, asyncio, os, subprocess
import numpy as np, scipy.io.wavfile as w
from scipy.fft import dct
from scipy.signal import resample_poly

VIDEO = sys.argv[1]
TEXTF = sys.argv[2]
OUT = sys.argv[3]
TMP = sys.argv[4]
os.makedirs(TMP, exist_ok=True)
FF = os.path.abspath("node_modules/@remotion/compositor-darwin-arm64")
TEXT = open(TEXTF).read().strip()
WORDS = TEXT.split()


async def tts():
    import edge_tts
    c = edge_tts.Communicate(TEXT, "id-ID-ArdiNeural", boundary="WordBoundary"); wb = []
    with open(f"{TMP}/tts.mp3", "wb") as f:
        async for ch in c.stream():
            if ch["type"] == "audio": f.write(ch["data"])
            elif ch["type"] == "WordBoundary": wb.append((ch["text"], ch["offset"] / 1e7, (ch["offset"] + ch["duration"]) / 1e7))
    return wb


if not os.path.exists(f"{TMP}/tts_words.json"):
    wb = asyncio.run(tts()); json.dump(wb, open(f"{TMP}/tts_words.json", "w"))
    subprocess.run([f"{FF}/ffmpeg", "-v", "error", "-y", "-i", f"{TMP}/tts.mp3", "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le",
                    f"{TMP}/tts.wav"], check=True, env={**os.environ, "DYLD_LIBRARY_PATH": FF})
wb = json.load(open(f"{TMP}/tts_words.json"))
# edge-tts word boundaries drop punctuation; pair them with our words in order
tw = [x for x in wb if re.search(r"\w", x[0])]
assert len(tw) == len(WORDS), (len(tw), len(WORDS), [x[0] for x in tw][-5:])


def load16(p):
    sr, x = w.read(p); x = x.astype(float); x = x.mean(1) if x.ndim > 1 else x
    g = np.gcd(sr, 16000); return resample_poly(x, 16000 // g, sr // g) / 32768


HOP, WIN, NM = 160, 400, 40


def melfb():
    f = np.linspace(0, 8000, WIN // 2 + 1); mel = lambda h: 2595 * np.log10(1 + h / 700)
    pts = 700 * (10 ** (np.linspace(mel(80), mel(7600), NM + 2) / 2595) - 1); fb = np.zeros((NM, len(f)))
    for i in range(NM):
        a, b, c = pts[i], pts[i + 1], pts[i + 2]
        fb[i] = np.clip(np.minimum((f - a) / (b - a), (c - f) / (c - b)), 0, None)
    return fb


FB = melfb()


def feats(x):
    n = 1 + (len(x) - WIN) // HOP; idx = np.arange(WIN)[None] + HOP * np.arange(n)[:, None]
    fr = x[idx] * np.hanning(WIN); sp = np.abs(np.fft.rfft(fr, axis=1)) ** 2
    lm = np.log(sp @ FB.T + 1e-10); en = 10 * np.log10(sp.sum(1) + 1e-12)
    mf = dct(lm, type=2, axis=1, norm="ortho")[:, 1:14]
    mf = (mf - mf.mean(0)) / (mf.std(0) + 1e-9)
    d = np.gradient(mf, axis=0) * 2.0
    sil = (en < np.percentile(en, 97) - 38).astype(float)  # silence flag, weighted strongly below
    return np.hstack([mf, d, 4.0 * sil[:, None]]), sil


xa = load16(f"{TMP}/tts.wav"); xb = load16(VIDEO)
A, sa = feats(xa); B, sb = feats(xb)
print("frames tts", len(A), "voice", len(B))
# cost: euclidean distance between feature rows
C = np.sqrt(np.maximum(((A ** 2).sum(1)[:, None] + (B ** 2).sum(1)[None] - 2 * A @ B.T), 0)).astype(np.float32)
# DTW, row by row; within a row x_j = c_j + min(a_j, x_{j-1}) solved with a cumulative-min scan
n, m = C.shape; D = np.empty_like(C); D[0] = np.cumsum(C[0])
for i in range(1, n):
    a = np.minimum(D[i - 1], np.concatenate([[np.inf], D[i - 1][:-1]]))
    cs = np.cumsum(C[i]); prev = np.concatenate([[0.0], cs[:-1]])
    D[i] = cs + np.minimum.accumulate(a - prev)
i, j = n - 1, m - 1; path = [(i, j)]
while i > 0 or j > 0:
    if i == 0: j -= 1
    elif j == 0: i -= 1
    else:
        k = np.argmin([D[i - 1, j - 1], D[i - 1, j], D[i, j - 1]])
        i, j = (i - 1, j - 1) if k == 0 else (i - 1, j) if k == 1 else (i, j - 1)
    path.append((i, j))
path = np.array(path[::-1])
print('MEAN_COST', float(C[path[:,0], path[:,1]].mean()))
first = np.full(n, -1); last = np.full(n, -1)
for a, b in path:
    if first[a] < 0: first[a] = b
    last[a] = b


def tomov(t, end=False):
    k = min(n - 1, max(0, int(round(t * 100))))
    return (last[k] if end else first[k]) / 100


speech = 1 - sb  # 10 ms video frames that are not silent
out = []
for wd, (_, s, e) in zip(WORDS, tw):
    s2, e2 = tomov(s), tomov(e, True)
    k = int(s2 * 100)
    while k < len(speech) - 1 and speech[k] == 0 and k < int(e2 * 100): k += 1  # start on real sound
    rows = (path[:, 0] >= int(s * 100)) & (path[:, 0] <= int(e * 100))
    cw = float(C[path[rows, 0], path[rows, 1]].mean()) if rows.any() else 0.0
    out.append(dict(w=wd, s=round(k / 100, 3), e=round(float(max(e2, k / 100 + 0.08)), 3), c=round(cw, 2)))
    if re.search(r"[.,?!]$", wd): out[-1]["brk"] = True
# snap each phrase start to the nearest real voice onset (>= 0.12 s of silence before it) within 0.25 s
sp = np.asarray(speech); on = [k for k in range(12, len(sp)) if sp[k] and not sp[k - 12:k].any()]
snapped = 0
for i, o in enumerate(out):
    if i == 0 or out[i - 1].get("brk"):
        k = min(on, key=lambda q: abs(q / 100 - o["s"]))
        if abs(k / 100 - o["s"]) <= 0.25 and k / 100 < o["e"] - 0.05:
            o["s"] = round(k / 100, 3); snapped += 1
print("phrase starts snapped to voice onsets:", snapped)
for a, b in zip(out, out[1:]):  # keep order, no overlaps
    if b["s"] < a["s"] + 0.05: b["s"] = round(a["s"] + 0.05, 3)
    a["e"] = round(min(a["e"], b["s"]), 3) if b["s"] - a["e"] < 0.15 else a["e"]
out[-1]["brk"] = True; out[-1]["end"] = True
json.dump(out, open(OUT, "w"), ensure_ascii=False, indent=0)
print(len(out), "words; last", out[-1])
for o in out:
    print(f"{o['s']:6.2f}-{o['e']:6.2f} {o['w']}{' |' if o.get('brk') else ''}")

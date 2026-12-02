// node scripts/vsheet.mjs <video> <out.png> <startFrame> <count> [cols=6] [w=270]  (run from the project root)
// Tiles consecutive frames of a real video (row-major, frame number = start + index) with a yellow
// bar in each tile's corner whose length encodes the index, so order is unmistakable.
// env STRIDE=n: take every n-th frame (tile i = frame start + i*n), e.g. STRIDE=15 = one tile per half second.
import { spawnSync } from "node:child_process";
const [vid, out, s0, c0, cols0, w0] = process.argv.slice(2);
const STRIDE = +(process.env.STRIDE || 1), start = +s0, count = +c0, cols = +(cols0 || 6), W = +(w0 || 270), H = Math.round(W * 16 / 9);
const cwd = process.cwd(), lib = cwd + "/node_modules/@remotion/compositor-darwin-arm64";
const ff = lib + "/ffmpeg", env = { ...process.env, DYLD_LIBRARY_PATH: lib };
const r = spawnSync(ff, ["-v", "error", "-i", vid, "-ss", String(start / 30), "-frames:v", String(count * STRIDE), "-vf", `scale=${W}:${H}:flags=area`, "-pix_fmt", "rgb24", "-c:v", "rawvideo", "-f", "image2pipe", "-"], { maxBuffer: 1 << 30, env, cwd });
if (r.status) { console.error(String(r.stderr)); process.exit(1); }
const fs = W * H * 3, n = Math.ceil(Math.floor(r.stdout.length / fs) / STRIDE), rows = Math.ceil(n / cols), G = 4;
const TW = cols * (W + G), TH = rows * (H + G), img = Buffer.alloc(TW * TH * 3, 40);
for (let i = 0; i < n; i++) { const ox = (i % cols) * (W + G), oy = Math.floor(i / cols) * (H + G);
  for (let y = 0; y < H; y++) r.stdout.copy(img, ((oy + y) * TW + ox) * 3, (i * STRIDE * fs) + y * W * 3, (i * STRIDE * fs) + (y + 1) * W * 3);
  for (let y = 4; y < 10; y++) for (let x = 4; x < 4 + 6 * (i + 1) && x < W - 4; x++) { const p = ((oy + y) * TW + ox + x) * 3; img[p] = 255; img[p + 1] = 230; img[p + 2] = 0; } }
import("node:zlib").then(({ deflateSync }) => import("node:fs").then(({ writeFileSync }) => {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(TW, 0); ih.writeUInt32BE(TH, 4); ih[8] = 8; ih[9] = 2;
  const raw = Buffer.alloc((TW * 3 + 1) * TH); for (let y = 0; y < TH; y++) img.copy(raw, y * (TW * 3 + 1) + 1, y * TW * 3, (y + 1) * TW * 3);
  writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
  console.log(out, n, "frames from", start); }));

// node scripts/motion_scan.mjs <video> <cutFramesCSV> [thr=18]  (run from the project root; cut = first frame of each new shot)
// Per-frame mean abs luma difference (96x170 gray). Prints runs of frames inside shots (not at cuts) whose
// difference is above thr: fast pans, pass-bys, strobing. Also prints per-shot max.
import { spawnSync } from "node:child_process";
const [vid, cutsCsv, thr0] = process.argv.slice(2); const thr = +(thr0 || 18), W = 96, H = 170;
const cwd = process.cwd(), lib = cwd + "/node_modules/@remotion/compositor-darwin-arm64";
const r = spawnSync(lib + "/ffmpeg", ["-v", "error", "-i", vid, "-vf", `scale=${W}:${H}:flags=area,format=gray`, "-c:v", "rawvideo", "-f", "image2pipe", "-"], { maxBuffer: 1 << 30, env: { ...process.env, DYLD_LIBRARY_PATH: lib }, cwd });
const fs = W * H, N = Math.floor(r.stdout.length / fs), d = new Float64Array(N);
for (let i = 1; i < N; i++) { let s = 0; for (let p = 0; p < fs; p++) s += Math.abs(r.stdout[i * fs + p] - r.stdout[(i - 1) * fs + p]); d[i] = s / fs; }
const cuts = cutsCsv.split(",").map(Number), isCut = (f) => cuts.includes(f);
let run = [];
const flush = () => { if (run.length) console.log(`frames ${run[0]}-${run[run.length - 1]} (${(run[0] / 30).toFixed(2)}s) diffs ${run.map((f) => d[f].toFixed(0)).join(" ")}`); run = []; };
for (let i = 1; i < N; i++) { if (!isCut(i) && d[i] > thr) run.push(i); else if (run.length && i - run[run.length - 1] > 1) flush(); }
flush();
const all = [0, ...cuts, N]; for (let k = 0; k + 1 < all.length; k++) { let m = 0, mf = 0, sum = 0; for (let f = all[k] + 1; f < all[k + 1]; f++) { sum += d[f]; if (d[f] > m) { m = d[f]; mf = f; } } console.log(`shot ${k} ${all[k]}-${all[k + 1] - 1}: mean ${(sum / Math.max(1, all[k + 1] - all[k] - 1)).toFixed(1)} max ${m.toFixed(1)} at ${mf}`); }

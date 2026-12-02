// node scripts/glbbox.mjs <file.glb> : native size of a model (all meshes, node transforms applied). Measure BEFORE putting
// props on it: mdl() scales by one axis, so a table scaled by length can end up 0.47 m high (Cipularang warung v1).
import { readFileSync } from "node:fs";
const b = readFileSync(process.argv[2]); const jl = b.readUInt32LE(12); const J = JSON.parse(b.slice(20, 20 + jl).toString());
const mul = (a, c) => { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * c[j * 4 + k]; return r; };
const trs = (n) => { if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1]; };
const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
const walk = (i, M) => { const n = J.nodes[i]; const W = mul(M, trs(n)); if (n.mesh != null) for (const p of J.meshes[n.mesh].primitives) { const a = J.accessors[p.attributes.POSITION];
    for (let c = 0; c < 8; c++) { const v = [c & 1 ? a.max[0] : a.min[0], c & 2 ? a.max[1] : a.min[1], c & 4 ? a.max[2] : a.min[2]]; for (let k = 0; k < 3; k++) { const w = W[k] * v[0] + W[4 + k] * v[1] + W[8 + k] * v[2] + W[12 + k]; mn[k] = Math.min(mn[k], w); mx[k] = Math.max(mx[k], w); } } }
  (n.children || []).forEach((c) => walk(c, W)); };
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; (J.scenes[J.scene || 0].nodes).forEach((i) => walk(i, I));
const sz = mx.map((v, k) => v - mn[k]); console.log(process.argv[2].split("/").pop(), "min", mn.map((v) => v.toFixed(3)).join(","), "max", mx.map((v) => v.toFixed(3)).join(","), "size", sz.map((v) => v.toFixed(3)).join(","));

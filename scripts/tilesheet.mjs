// Tile stills that already exist into one contact sheet (no re-render). usage:
//   node scripts/tilesheet.mjs <dir> <prefix> <frame,frame,...> <out.jpg> [cols] [cellW] [cellH]
import fs from "node:fs";
import path from "node:path";
const TMP = process.env.REMOTION_TMP || path.resolve("tmp");
fs.mkdirSync(TMP, { recursive: true }); process.env.TEMP = process.env.TMP = process.env.TMPDIR = TMP;
const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition } = await import("@remotion/renderer");
const [dir, prefix, frames, out, cols = "6", cw = "270", ch = "480"] = process.argv.slice(2);
// The image folder is copied into the bundle, and the bundle is written under tmp/. A folder inside tmp/ would copy
// itself into itself until the disk is full (this filled 59 GB on 2026-11-24), so refuse it.
if (path.resolve(dir).startsWith(path.resolve(process.env.REMOTION_TMP || "tmp")) || path.resolve(dir).startsWith(path.resolve(process.env.TMPDIR || "tmp"))) { console.error("tilesheet: the image folder must not be inside tmp/ (it would copy itself forever)"); process.exit(1); }
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve(dir) , symlinkPublicDir: true }); // link, not copy: keeps each temp bundle small
const inputProps = { prefix, frames: frames.split(",").map(Number), cols: Number(cols), cellW: Number(cw), cellH: Number(ch) };
const sc = await selectComposition({ serveUrl, id: "ContactSheet", inputProps });
await renderStill({ composition: sc, serveUrl, frame: 0, output: path.resolve(out), imageFormat: "jpeg", jpegQuality: 85, inputProps });
console.log("sheet", out);

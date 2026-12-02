// tile existing stills <dir>/<prefix><frame>.jpg into sheets of 12 using the project's ContactSheet comp
import fs from "node:fs"; import path from "node:path";
const TMP = path.resolve("tmp"); fs.mkdirSync(TMP, { recursive: true }); process.env.TEMP = process.env.TMP = process.env.TMPDIR = TMP;
const { bundle } = await import("@remotion/bundler"); const { renderStill, selectComposition } = await import("@remotion/renderer");
const [dir, prefix, list, tag] = process.argv.slice(2); const frames = list.split(",").map(Number);
const url = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve(dir) });
for (let i = 0; i < frames.length; i += 12) { const fr = frames.slice(i, i + 12); const inputProps = { prefix, frames: fr };
  const sc = await selectComposition({ serveUrl: url, id: "ContactSheet", inputProps });
  await renderStill({ composition: sc, serveUrl: url, frame: 0, output: path.join(dir, `${tag}_${i / 12}.jpg`), imageFormat: "jpeg", jpegQuality: 85, inputProps }); console.log("sheet", i / 12); }

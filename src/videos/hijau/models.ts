// Assets for "Baju Operasi Hijau" (Kenapa Dokter Bedah Nggak Pakai Baju Putih?): Poly Haven CC0 models downloaded for
// this film (public/hijau/ph/models, credits in public/hijau/CREDITS.md) plus props already in the project
// (public/pilot/ph, public/wayan/ph: clock, clipboard, plants, chairs, frames). Same normalising as the other films:
// each model is centred on x/z, stands on y = 0 and is scaled to a real size.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { clone as skClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { staticFile } from "remotion";

const hj = (n: string) => `hijau/ph/models/${n}/${n}.gltf`, pp = (n: string) => `pilot/ph/models/${n}/${n}.gltf`, pw = (n: string) => `wayan/ph/models/${n}/${n}.gltf`;
/** [file under public/, axis, metres]; axis "h" = height, "l" = longest horizontal side */
const LIST: Record<string, [string, "h" | "l", number]> = {
  trolley: [hj("tool_cart"), "h", 0.92], scart: [hj("industrial_storage_cart"), "h", 1.0], stool: [hj("metal_stool_01"), "h", 0.62], cabinet: [hj("vintage_cabinet_01"), "h", 2.0],
  wheelchair: [hj("wheelchair_01"), "h", 0.95], mbox: [hj("medical_box"), "l", 0.36], hlamp: [hj("hanging_industrial_lamp"), "h", 0.9], cagelamp: [hj("caged_hanging_light"), "l", 0.6],
  ladder: [hj("wooden_ladder"), "h", 1.6], bed: [hj("old_bed_frame"), "l", 1.95], tub: [hj("wooden_bucket_02"), "l", 0.5], can: [hj("can_rusted"), "h", 0.2],
  shelves: [hj("steel_frame_shelves_01"), "h", 1.9], fluo: [hj("mounted_fluorescent_lights"), "l", 1.2], jug: [hj("metal_jug"), "h", 0.26],
  clock: [pp("wall_clock"), "l", 0.36], clipboard: [pp("clipboard"), "l", 0.32], plant: [pp("potted_plant_02"), "h", 1.3], chair: [pw("dining_chair_02"), "h", 0.95],
  bucket: [pw("wooden_bucket_01"), "h", 0.32], frame1: [pw("hanging_picture_frame_01"), "l", 0.7], frame2: [pw("hanging_picture_frame_02"), "l", 0.6], fancy: [pw("fancy_picture_frame_01"), "l", 0.8],
  bin: [pw("metal_trash_can"), "h", 0.45], tray: [`hijau/pp/tray_b.glb`, "l", 0.44], sidetable: [pp("side_table_01"), "h", 0.6], drawers: [pp("drawer_cabinet"), "h", 0.95], ceil_lamp: [pp("modern_ceiling_lamp_01"), "l", 0.55],
};
const KEEP: Record<string, RegExp> = { clock: /^wall_clock$/ };
// surgical instruments from Poly Pizza (public/hijau/pp, credits in public/hijau/CREDITS.md): [file, length m, tip at the
// wide end?]. Each is turned so its long axis is +Y with the tip at y = 0, its flat side in the XY plane (thin along Z).
const pz = (n: string) => `hijau/pp/${n}.glb`;
const TOOLS: Record<string, [string, number, boolean]> = {
  scalpel: [pz("scalpel"), 0.17, false], forceps: [pz("tweezers_g"), 0.16, true], scissors: [pz("scissors_sk"), 0.18, false],
  clamp: [pz("scissors_rc"), 0.17, false], syringe: [pz("syringe"), 0.15, false],
};
export type ToolName = keyof typeof TOOLS;
const TOOLBANK: Record<string, THREE.Object3D> = {};
const STEEL = () => new THREE.MeshStandardMaterial({ color: "#a2aab0", metalness: 0.75, roughness: 0.3, envMapIntensity: 0.9, side: THREE.DoubleSide });
const normTool = (o: THREE.Object3D, len: number, wideTip: boolean, steel: boolean) => {
  o.updateMatrixWorld(true); const b0 = new THREE.Box3().setFromObject(o), s0 = b0.getSize(V3()).toArray();
  const ord = [0, 1, 2].sort((i, j) => s0[j] - s0[i]); // long, mid, thin
  const pts = (W: THREE.Object3D) => { W.updateMatrixWorld(true); const out: THREE.Vector3[] = []; W.traverse((x) => { const me = x as THREE.Mesh; if (!me.isMesh) return; const pa = me.geometry.getAttribute("position"); for (let i = 0; i < pa.count; i++) out.push(V3().fromBufferAttribute(pa, i).applyMatrix4(me.matrixWorld)); }); return out; };
  const basis = (flip: boolean) => { const img: THREE.Vector3[] = []; img[ord[0]] = V3(0, flip ? -1 : 1, 0); img[ord[1]] = V3(flip ? -1 : 1, 0, 0); img[ord[2]] = V3(0, 0, 1);
    const m = new THREE.Matrix4().makeBasis(img[0], img[1], img[2]); if (m.determinant() < 0) { img[ord[2]] = V3(0, 0, -1); m.makeBasis(img[0], img[1], img[2]); } return m; };
  const W = new THREE.Group(); W.add(o); W.matrixAutoUpdate = false; W.matrix.copy(basis(false));
  let P = pts(W); const ys = P.map((p) => p.y), y0 = Math.min(...ys), y1 = Math.max(...ys), L = y1 - y0;
  const width = (lo: number, hi: number) => { const q = P.filter((p) => p.y >= lo && p.y <= hi); if (!q.length) return 0; const xs = q.map((p) => p.x); return Math.max(...xs) - Math.min(...xs); };
  const wBot = width(y0, y0 + 0.15 * L), wTop = width(y1 - 0.15 * L, y1), tipTop = wideTip ? wTop > wBot : wTop < wBot;
  if (tipTop) { W.matrix.copy(basis(true)); P = pts(W); }
  const bb = new THREE.Box3().setFromPoints(P), c = bb.getCenter(V3()); const S = new THREE.Group(); S.add(W); W.matrix.premultiply(new THREE.Matrix4().makeTranslation(-c.x, -bb.min.y, -c.z));
  const k = len / (bb.max.y - bb.min.y); S.scale.setScalar(k); S.userData.thick = (bb.max.z - bb.min.z) * k; S.userData.len = len;
  // some downloads have no normals (the Poly by Google tweezers): lighting then gives NaN pixels that bloom smears over
  // whole cards, so build them; thin one-sided parts are drawn from both sides
  o.traverse((x) => { const me = x as THREE.Mesh; if (!me.isMesh) return; if (!me.geometry.getAttribute("normal")) me.geometry.computeVertexNormals(); me.castShadow = true; me.receiveShadow = true;
    if (steel) me.material = STEEL(); else (Array.isArray(me.material) ? me.material : [me.material]).forEach((q) => (q.side = THREE.DoubleSide)); });
  return S;
};
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** a fresh copy of an instrument: long axis +Y, tip at the origin, flat side facing +Z */
export const toolMdl = (n: ToolName) => skClone(TOOLBANK[n]);
const ALPHA: Record<string, [string, RegExp]> = { plant: ["pilot/ph/models/potted_plant_02/textures/potted_plant_02_leaves_alpha_1k.jpg", /leaves/] };
const TEX = ["square_tiled_wall", "terrazzo_tiles", "floor_tiles_02", "plastered_wall", "white_plaster_02", "rounded_square_tiled_wall", "marble_01", "laminate_floor_02", "concrete_floor_02"] as const;
export type TexName = (typeof TEX)[number];
const texDir = (n: TexName) => (["marble_01", "laminate_floor_02", "concrete_floor_02"].includes(n) ? `pilot/ph/tex/${n}` : `hijau/ph/tex/${n}`);
type PbrSet = { map?: THREE.Texture; normalMap?: THREE.Texture; roughnessMap?: THREE.Texture };
const BANK: Record<string, THREE.Object3D> = {}, PBR: Partial<Record<TexName, PbrSet>> = {};
let SKY: THREE.DataTexture | null = null;

let P: Promise<void> | null = null;
export const loadHijau = () => (P ??= (() => {
  const L = new GLTFLoader(), TL = new THREE.TextureLoader();
  const texP = TEX.flatMap((n) => (["map:diff", "normalMap:nor", "roughnessMap:rough"] as const).map((kf) => {
    const [k, f] = kf.split(":") as [keyof PbrSet, string];
    return TL.loadAsync(staticFile(`${texDir(n)}/${f}.jpg`)).then((t) => { t.colorSpace = k === "map" ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 16; t.wrapS = t.wrapT = THREE.RepeatWrapping; (PBR[n] ??= {})[k] = t; });
  }));
  const skyP = new RGBELoader().loadAsync(staticFile("pilot/ph/hdri/sky_cloud.hdr")).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; SKY = t as THREE.DataTexture; });
  const mdlP = Object.entries(LIST).map(([n, [f, ax, m]]) => L.loadAsync(staticFile(f)).then((g) => {
    const o = g.scene; const keep = KEEP[n]; if (keep) { const drop: THREE.Object3D[] = []; o.traverse((x) => { if ((x as THREE.Mesh).isMesh) { let p: THREE.Object3D | null = x, ok = false; while (p) { if (keep.test(p.name)) ok = true; p = p.parent; } if (!ok) drop.push(x); } }); drop.forEach((x) => x.removeFromParent()); }
    o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    const k = m / (ax === "h" ? s.y : Math.max(s.x, s.z)); const W = new THREE.Group(); o.position.set(-c.x, -b.min.y, -c.z); W.add(o); W.scale.setScalar(k);
    o.traverse((x) => { const me = x as THREE.Mesh; if (!me.isMesh) return; me.castShadow = me.receiveShadow = true; const ms = Array.isArray(me.material) ? me.material : [me.material];
      ms.forEach((q) => { const sm = q as THREE.MeshStandardMaterial; if (sm.isMeshStandardMaterial) { if (sm.metalness > 0.5 && !sm.metalnessMap) sm.metalness = 0.3; if (sm.map) sm.map.anisotropy = 8; } }); });
    o.traverse((x) => { const me = x as THREE.Mesh; if (me.isMesh && !me.geometry.getAttribute("normal")) me.geometry.computeVertexNormals(); });
    if (n === "tray") o.traverse((x) => { const me = x as THREE.Mesh; if (me.isMesh) me.material = new THREE.MeshStandardMaterial({ color: "#cfd4d8", metalness: 0.8, roughness: 0.28 }); });
    BANK[n] = W;
    const am = ALPHA[n]; if (am) return TL.loadAsync(staticFile(am[0])).then((t) => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; o.traverse((x) => { const me = x as THREE.Mesh; if (!me.isMesh) return; const q = me.material as THREE.MeshStandardMaterial; if (!am[1].test(q.name)) return; Object.assign(q, { alphaMap: t, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide }); q.needsUpdate = true; }); });
  }));
  const toolP = Object.entries(TOOLS).map(([n, [f, len, wide]]) => L.loadAsync(staticFile(f)).then((g) => { TOOLBANK[n] = normTool(g.scene, len, wide, n !== "syringe"); }));
  return Promise.all([...texP, skyP, ...mdlP, ...toolP]);
})().then(() => undefined));
export const hijauReady = () => Object.keys(BANK).length === Object.keys(LIST).length && Object.keys(TOOLBANK).length === Object.keys(TOOLS).length && !!SKY && Object.keys(PBR).length === TEX.length;
/** a fresh copy of a model; `s` multiplies the normalised size */
export const mdl = (n: string, s = 1) => { const o = skClone(BANK[n]); o.scale.multiplyScalar(s); return o; };
/** fresh copies of a photo texture set, repeated (u, v) times */
export const pbr = (n: TexName, u = 1, v = u) => { const s = PBR[n]!, o: PbrSet = {}; for (const k of ["map", "normalMap", "roughnessMap"] as const) { const t = s[k]; if (!t) continue; const c = t.clone(); c.repeat.set(u, v); c.needsUpdate = true; o[k] = c; } return o; };
export const skyTex = () => SKY!;

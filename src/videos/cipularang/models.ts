// Downloaded models + photo textures for "Gigi Rendah di KM 100" (Tol Cipularang). Nothing new was downloaded: every
// file is already in the project (credits in each folder's CREDITS.md: public/pilot, public/garam, public/ladakh,
// public/plester, public/wayan). The trucks are built in code (truck.ts) because the project has no truck model.
// Same normalising as the other films: each model is centred on x/z, stands on y = 0 and is scaled to a real size.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as skClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { staticFile } from "remotion";

/** [file under public/, axis, metres]; axis "h" = height, "l" = longest horizontal side */
const LIST: Record<string, [string, "h" | "l", number]> = {
  pickup: ["garam/models/pickup.glb", "l", 4.9], bus: ["pilot/models/bus.glb", "l", 12], cow: ["ladakh/models/cow.glb", "l", 2.1],
  banana: ["garam/models/banana.glb", "h", 4.2], coco: ["garam/models/coco_palm.glb", "h", 10], coco2: ["garam/models/coco_palm2.glb", "h", 11],
  bushes: ["garam/models/bushes.glb", "l", 2.4], fern: ["garam/models/fern.glb", "h", 0.8], grassg: ["garam/models/grass.glb", "h", 0.45], rocks: ["garam/models/rocks.glb", "l", 1.6],
  poplar: ["ladakh/models/poplar.glb", "h", 13], bush: ["pilot/models/bush.glb", "l", 1.8], palm: ["pilot/models/palm.glb", "h", 8], house: ["garam/models/house.glb", "h", 5.5],
  cone: ["pilot/models/cone.glb", "h", 0.7], streetlight: ["pilot/models/streetlight.glb", "h", 9], phone: ["pilot/models/phone.glb", "l", 0.15],
  cup: ["ladakh/models/cup.glb", "h", 0.095], kettle: ["ladakh/models/kettle.glb", "h", 0.26], table: ["garam/models/table.glb", "l", 1.6], stand: ["garam/models/stand.glb", "h", 2.6],
  shelves: ["garam/models/shelves.glb", "h", 1.6], sack: ["garam/models/sack.glb", "h", 0.62], cbox: ["wayan/ph/models/cardboard_box_01/cardboard_box_01.gltf", "l", 0.5],
  crate: ["wayan/ph/models/wooden_crate_01/wooden_crate_01.gltf", "l", 0.6], clipboard: ["pilot/ph/models/clipboard/clipboard.gltf", "l", 0.32],
  building: ["pilot/models/building.glb", "h", 14], building2: ["pilot/models/building2.glb", "h", 30], scooter: ["plester/models/scooter_matic.glb", "l", 1.85],
  cloud_1: ["pilot/models/cloud_1.glb", "l", 1], cloud_2: ["pilot/models/cloud_2.glb", "l", 1], bucket: ["ladakh/models/bucket.glb", "h", 0.32],
};
const BANK: Record<string, THREE.Object3D> = {};
const TEX_NAMES = ["asphalt_02", "gravel_concrete_03", "sandy_gravel_02", "leafy_grass", "aerial_grass_rock", "brown_mud_dry", "concrete_floor_02", "metal_plate", "painted_plaster_wall", "fabric_pattern_07"] as const;
export type PbrName = (typeof TEX_NAMES)[number];
type PbrSet = { map?: THREE.Texture; normalMap?: THREE.Texture; roughnessMap?: THREE.Texture; aoMap?: THREE.Texture };
const PBR: Partial<Record<PbrName, PbrSet>> = {};
/** fresh copies of a photo texture set, repeated (u, v) times over the mesh UVs */
export const pbr = (n: PbrName, u = 1, v = u) => { const s = PBR[n]!, o: PbrSet = {}; for (const k of ["map", "normalMap", "roughnessMap", "aoMap"] as const) { const t = s[k]; if (!t) continue; const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(u, v); c.needsUpdate = true; o[k] = c; } return o; };
let P: Promise<void> | null = null;
/** animation clips that came with each model (the cow's Walk / Gallop) */
export const CLIPS: Record<string, THREE.AnimationClip[]> = {};
export const loadModels = () => (P ??= (() => {
  const L = new GLTFLoader(), TL = new THREE.TextureLoader();
  const texP = TEX_NAMES.flatMap((n) => (["map:diff", "normalMap:nor", "roughnessMap:rough", "aoMap:ao"] as const).map((kf) => { const [k, f] = kf.split(":") as [keyof PbrSet, string];
    if (n === "fabric_pattern_07" && k === "map") return Promise.resolve();
    return TL.loadAsync(staticFile(`pilot/ph/tex/${n}/${f}.jpg`)).then((t) => { t.colorSpace = k === "map" ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 16; t.wrapS = t.wrapT = THREE.RepeatWrapping; (PBR[n] ??= {})[k] = t; }); }));
  return Promise.all([...texP, ...Object.entries(LIST).map(([n, [f, ax, m]]) => L.loadAsync(staticFile(f)).then((g) => {
    const o = g.scene; o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    const k = m / (ax === "h" ? s.y : Math.max(s.x, s.z)); const W = new THREE.Group(); o.position.set(-c.x, -b.min.y, -c.z); W.add(o); W.scale.setScalar(k);
    o.traverse((x) => { const me = x as THREE.Mesh; if (me.isMesh) { me.castShadow = me.receiveShadow = true; const ms = Array.isArray(me.material) ? me.material : [me.material]; ms.forEach((q) => { const sm = q as THREE.MeshStandardMaterial; if (sm.isMeshStandardMaterial) { if (sm.metalness > 0.5 && !sm.metalnessMap) sm.metalness = 0.3; if (sm.map) sm.map.anisotropy = 8; } }); } });
    if (/^(pickup)$/.test(n)) o.traverse((x) => { const me = x as THREE.Mesh; if (!me.isMesh) return; const sw = (q: THREE.Material) => { const sm = q as THREE.MeshStandardMaterial; if (!sm.isMeshStandardMaterial) return q; const l = sm.color.getHSL({ h: 0, s: 0, l: 0 }).l;
      const p = new THREE.MeshPhysicalMaterial({ color: sm.color, map: sm.map, roughness: l < 0.08 ? 0.75 : 0.3, metalness: 0, clearcoat: l < 0.08 ? 0 : 1, clearcoatRoughness: 0.12 }); p.name = sm.name; return p; };
      me.material = Array.isArray(me.material) ? me.material.map(sw) : sw(me.material); });
    BANK[n] = W; CLIPS[n] = g.animations;
  }))]);
})().then(() => undefined));
export const hasModels = () => Object.keys(BANK).length === Object.keys(LIST).length && Object.keys(PBR).length === TEX_NAMES.length;
/** a fresh copy of a model (scaled, standing on the ground); `s` multiplies the normalised size */
export const mdl = (n: string, s = 1) => { const o = skClone(BANK[n]); o.scale.multiplyScalar(s); return o; };
/** every mesh of a model as [geometry, material, matrix relative to the model root] (for instancing) */
export const parts = (n: string) => { const o = BANK[n]; o.updateMatrixWorld(true); const inv = o.matrixWorld.clone().invert(), out: [THREE.BufferGeometry, THREE.Material, THREE.Matrix4][] = [];
  o.traverse((x) => { const me = x as THREE.Mesh; if (me.isMesh) out.push([me.geometry, me.material as THREE.Material, inv.clone().multiply(me.matrixWorld)]); }); return { list: out, scale: o.scale.x }; };
/** recolour materials by name (clones them, so other copies keep their colours) */
export const recolor = (o: THREE.Object3D, map: Record<string, string>, rough = 0.6) => {
  const done = new Map<THREE.Material, THREE.Material>();
  o.traverse((x) => { const me = x as THREE.Mesh; if (!me.isMesh) return;
    const swap = (q: THREE.Material) => { if (done.has(q)) return done.get(q)!; const c = (q as THREE.MeshStandardMaterial).clone(); const col = map[q.name]; if (col) c.color.set(col); if (c.isMeshStandardMaterial && col) c.roughness = Math.min(c.roughness, rough); done.set(q, c); return c; };
    me.material = Array.isArray(me.material) ? me.material.map(swap) : swap(me.material); });
  return o;
};
/** hide meshes whose material name matches (e.g. a figure bundled inside a vehicle model) */
export const hideMat = (o: THREE.Object3D, re: RegExp) => { o.traverse((x) => { const me = x as THREE.Mesh; if (!me.isMesh) return; const ms = Array.isArray(me.material) ? me.material : [me.material]; if (ms.some((q) => re.test(q.name))) me.visible = false; }); return o; };

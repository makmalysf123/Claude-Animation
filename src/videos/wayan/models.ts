// Assets for "Telepon Pak Wayan": downloaded models already in the project (credits in each folder's CREDITS.md):
// public/pilot/ (Poly Pizza + scanned Poly Haven props, photo textures, HDR sky), public/garam/models/ (coconut palms,
// fishing boat), public/plester/models/ (Quaternius town houses, scooters, umbrella). v2 (2026-11-27) adds Poly Haven
// CC0 props in public/wayan/ph/models/ (restaurant, villa, office clutter; list in public/wayan/CREDITS.md).
// Same normalising as the other films: each model is centred on x/z, stands on y = 0 and is scaled to a real size.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { clone as skClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { staticFile } from "remotion";

const ph = (n: string) => `pilot/ph/models/${n}/${n}.gltf`, pw = (n: string) => `wayan/ph/models/${n}/${n}.gltf`;
/** [file under public/, axis, metres]; axis "h" = height, "l" = longest horizontal side */
const LIST: Record<string, [string, "h" | "l", number]> = {
  phone: ["pilot/models/phone.glb", "l", 0.15], desk: ["pilot/models/desk.glb", "l", 1.5], chair: ["pilot/models/chair_exec.glb", "h", 1.1],
  coffee: ["pilot/models/coffee.glb", "h", 0.12], laptop: [ph("classic_laptop"), "l", 0.34], streetlight: ["pilot/models/streetlight.glb", "h", 7.5],
  bush: ["pilot/models/bush.glb", "l", 1.6], building: ["pilot/models/building.glb", "h", 14], building2: ["pilot/models/building2.glb", "h", 30],
  plant_big: [ph("potted_plant_02"), "h", 1.3], plant_small: [ph("potted_plant_04"), "h", 0.22], clock: [ph("wall_clock"), "l", 0.34],
  notepads: [ph("office_notepads"), "l", 0.2], stationery: [ph("stationery_supplies"), "l", 0.2], binder: [ph("binder_notebook"), "l", 0.3],
  books: [ph("book_encyclopedia_set_01"), "l", 0.4], drawers: [ph("drawer_cabinet"), "h", 0.95], lamp_ceiling: [ph("modern_ceiling_lamp_01"), "l", 0.6], desklamp: [ph("desk_lamp_arm_01"), "h", 0.5],
  coco: ["garam/models/coco_palm.glb", "h", 8.5], coco2: ["garam/models/coco_palm2.glb", "h", 10], boat: ["garam/models/boat.glb", "l", 6.2],
  town_a: ["plester/models/town_a.glb", "h", 9.5], town_c: ["plester/models/town_c.glb", "h", 10], town_d: ["plester/models/town_d.glb", "h", 10.5], town_h: ["plester/models/town_h.glb", "h", 10],
  chandelier: [pw("Chandelier_01"), "l", 0.85], dchair: [pw("dining_chair_02"), "h", 0.98], wine: [pw("wine_bottles_01"), "h", 0.32], candles: [pw("brass_candleholders"), "h", 0.5],
  goblets: [pw("brass_goblets"), "h", 0.17], frame1: [pw("fancy_picture_frame_01"), "l", 0.95], frame2: [pw("fancy_picture_frame_02"), "l", 0.75], mirror: [pw("ornate_mirror_01"), "h", 1.3],
  vase: [pw("ceramic_vase_01"), "h", 0.34], plant1: [pw("potted_plant_01"), "h", 1.15], cake: [pw("strawberry_chocolate_cake"), "l", 0.24], daybed: [pw("vintage_day_bed"), "l", 2.0],
  patio: [pw("outdoor_table_chair_set_01"), "l", 1.7], ctable: [pw("coffee_table_round_01"), "h", 0.49], lantern_w: [pw("wooden_lantern_01"), "h", 0.55], lantern: [pw("Lantern_01"), "h", 0.38],
  firepit: [pw("stone_fire_pit"), "l", 1.3], pachira: [pw("pachira_aquatica_01"), "h", 1.7], calathea: [pw("calathea_orbifolia_01"), "h", 0.75], pillows: [pw("throw_pillows_01"), "l", 0.55],
  teaset: [pw("tea_set_01"), "l", 0.6], trash: [pw("metal_trash_can"), "h", 0.45], cbox: [pw("cardboard_box_01"), "l", 0.45], pframe: [pw("standing_picture_frame_01"), "h", 0.17],
  stapler: [pw("vintage_stapler"), "l", 0.15], hframe1: [pw("hanging_picture_frame_01"), "l", 0.85], hframe2: [pw("hanging_picture_frame_02"), "l", 0.65], extinguisher: [pw("korean_fire_extinguisher_01"), "h", 0.55],
  sofa: [pw("Sofa_01"), "l", 1.8], mtable: [pw("modern_coffee_table_01"), "l", 1.1], shrub: [pw("shrub_01"), "h", 1.1], fern: [pw("fern_02"), "h", 0.6], planter: [pw("planter_box_01"), "l", 1.0],
  lounge: [pw("mid_century_lounge_chair"), "h", 1.1],
  // v3 (Bali market + a real coffee cup): Poly Haven CC0
  bananas: [pw("bananas"), "l", 0.32], basket1: [pw("wicker_basket_01"), "l", 0.5], basket2: [pw("wicker_basket_02"), "l", 0.45], bowl1: [pw("wooden_bowl_01"), "l", 0.3],
  bowl2: [pw("wooden_bowl_02"), "l", 0.26], elephant: [pw("carved_wooden_elephant"), "h", 0.3], cplate: [pw("carved_wooden_plate"), "l", 0.34], lime: [pw("food_lime_01"), "l", 0.06],
  lychee: [pw("food_lychee_01"), "l", 0.035], apple: [pw("food_apple_01"), "l", 0.08], pears: [pw("food_pears_asian_01"), "l", 0.2], crate: [pw("wooden_crate_01"), "l", 0.55],
  diya: [pw("brass_diya_lantern"), "h", 0.3], bucket: [pw("wooden_bucket_01"), "h", 0.35], cup: [pw("tea_set_01"), "h", 0.072], saucer: [pw("tea_set_01"), "l", 0.15],
  stalls: ["plester/models/market_stalls.glb", "h", 2.6], cart: ["plester/models/vendor_cart.glb", "h", 2.2],
  scooter: ["plester/models/scooter_matic.glb", "l", 1.85], scooter2: ["plester/models/scooter_vespa.glb", "l", 1.8], umbrella: ["plester/models/umbrella.glb", "h", 2.5], palm: ["plester/models/palm.glb", "h", 7],
};
/** keep only the meshes under nodes whose name matches (one cup + its saucer out of the tea set) */
const KEEP: Record<string, RegExp> = { clock: /^wall_clock$/, cup: /^tea_set_01_cup_small_01$/, saucer: /^tea_set_01_saucer_circular_03$/ };
const ALPHA: Record<string, [string, RegExp]> = { plant_big: ["pilot/ph/models/potted_plant_02/textures/potted_plant_02_leaves_alpha_1k.jpg", /leaves/] };
const TEX = ["laminate_floor_02", "painted_plaster_wall", "fabric_pattern_07", "dirty_carpet", "concrete_floor_02", "asphalt_02", "sandy_gravel_02", "marble_01"] as const;
export type TexName = (typeof TEX)[number];
type PbrSet = { map?: THREE.Texture; normalMap?: THREE.Texture; roughnessMap?: THREE.Texture };
const BANK: Record<string, THREE.Object3D> = {}, PBR: Partial<Record<TexName, PbrSet>> = {};
let SKY: THREE.DataTexture | null = null;

let P: Promise<void> | null = null;
export const loadWayan = () => (P ??= (() => {
  const L = new GLTFLoader(), TL = new THREE.TextureLoader();
  const texP = TEX.flatMap((n) => (["map:diff", "normalMap:nor", "roughnessMap:rough"] as const).map((kf) => {
    const [k, f] = kf.split(":") as [keyof PbrSet, string];
    if (n === "fabric_pattern_07" && k === "map") return Promise.resolve();
    return TL.loadAsync(staticFile(`pilot/ph/tex/${n}/${f}.jpg`)).then((t) => { t.colorSpace = k === "map" ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 16; t.wrapS = t.wrapT = THREE.RepeatWrapping; (PBR[n] ??= {})[k] = t; });
  }));
  const skyP = new RGBELoader().loadAsync(staticFile("pilot/ph/hdri/sky_sun.hdr")).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; SKY = t as THREE.DataTexture; });
  const mdlP = Object.entries(LIST).map(([n, [f, ax, m]]) => L.loadAsync(staticFile(f)).then((g) => {
    const o = g.scene; const keep = KEEP[n]; if (keep) { const drop: THREE.Object3D[] = []; o.traverse((x) => { if ((x as THREE.Mesh).isMesh) { let p: THREE.Object3D | null = x, ok = false; while (p) { if (keep.test(p.name)) ok = true; p = p.parent; } if (!ok) drop.push(x); } }); drop.forEach((x) => x.removeFromParent()); }
    o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    const k = m / (ax === "h" ? s.y : Math.max(s.x, s.z)); const W = new THREE.Group(); o.position.set(-c.x, -b.min.y, -c.z); W.add(o); W.scale.setScalar(k);
    o.traverse((x) => { const me = x as THREE.Mesh; if (!me.isMesh) return; me.castShadow = me.receiveShadow = true; const ms = Array.isArray(me.material) ? me.material : [me.material];
      ms.forEach((q) => { const sm = q as THREE.MeshStandardMaterial; if (sm.isMeshStandardMaterial) { if (sm.metalness > 0.5 && !sm.metalnessMap) sm.metalness = 0.3; if (sm.map) sm.map.anisotropy = 8; } }); });
    BANK[n] = W;
    const am = ALPHA[n]; if (am) return TL.loadAsync(staticFile(am[0])).then((t) => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; o.traverse((x) => { const me = x as THREE.Mesh; if (!me.isMesh) return; const q = me.material as THREE.MeshStandardMaterial; if (!am[1].test(q.name)) return; Object.assign(q, { alphaMap: t, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide }); q.needsUpdate = true; }); });
  }));
  return Promise.all([...texP, skyP, ...mdlP]);
})().then(() => undefined));
export const wayanReady = () => Object.keys(BANK).length === Object.keys(LIST).length && !!SKY && Object.keys(PBR).length === TEX.length;
/** a fresh copy of a model; `s` multiplies the normalised size */
export const mdl = (n: string, s = 1) => { const o = skClone(BANK[n]); o.scale.multiplyScalar(s); return o; };
/** fresh copies of a photo texture set, repeated (u, v) times */
export const pbr = (n: TexName, u = 1, v = u) => { const s = PBR[n]!, o: PbrSet = {}; for (const k of ["map", "normalMap", "roughnessMap"] as const) { const t = s[k]; if (!t) continue; const c = t.clone(); c.repeat.set(u, v); c.needsUpdate = true; o[k] = c; } return o; };
export const skyTex = () => SKY!;

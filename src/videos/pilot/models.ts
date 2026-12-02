// Downloaded 3D models for "Pilot Tukang Banting" (public/pilot/models/), loaded once before the film renders.
// The models and their licences are listed in public/pilot/models/CREDITS.md.
// Same normalising as the Ladakh film: each model is centred on x/z, stands on y = 0, is scaled to a real size, and has
// shadows on. `mdl(name)` returns a fresh clone, and `recolor` changes material colours by name.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { clone as skClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
const ph = (n: string) => `ph/models/${n}/${n}.gltf`;

/** for each model: [file, axis, metres]. The axis is "h" (height) or "l" (longest horizontal side). */
const LIST: Record<string, [string, "h" | "l", number]> = {
  plane: ["plane2.glb", "l", 36], plane_b: ["plane.glb", "l", 36],
  seat: ["seat.glb", "h", 1.12], panel: ["panel.glb", "l", 0.5], throttle: ["throttle.glb", "l", 0.42], tire: ["tire.glb", "h", 1.15],
  suitcase: ["suitcase.glb", "h", 0.72], carryon: ["carryon.glb", "h", 1.0], coffee: ["coffee.glb", "h", 0.13], phone: ["phone.glb", "l", 0.15],
  desk: ["desk.glb", "l", 1.8], chair_exec: ["chair_exec.glb", "h", 1.15], laptop: ["laptop.glb", "l", 0.34], letter: ["letter.glb", "l", 0.22],
  counter: ["counter.glb", "l", 1.2], cooler: ["cooler.glb", "h", 1.1],
  firetruck: ["firetruck.glb", "l", 10], ambulance: ["ambulance.glb", "l", 6], bus: ["bus.glb", "l", 12], stairs: ["stairs.glb", "h", 3.4],
  streetlight: ["streetlight.glb", "h", 9], cone: ["cone.glb", "h", 0.5], building: ["building.glb", "h", 12], building2: ["building2.glb", "h", 28],
  palm: ["palm.glb", "h", 9], palm2: ["palm2.glb", "h", 11], bush: ["bush.glb", "l", 1.6], cloud_1: ["cloud_1.glb", "l", 1], cloud_2: ["cloud_2.glb", "l", 1],
  // Poly Haven (CC0, public/pilot/ph/models/): scanned, realistic props
  grass: [ph("grass_medium_01"), "h", 0.3], armchair: [ph("modern_arm_chair_01"), "h", 0.82], plant_big: [ph("potted_plant_02"), "h", 1.35], plant_small: [ph("potted_plant_04"), "h", 0.22],
  books: [ph("book_encyclopedia_set_01"), "l", 0.42], shelves: [ph("wooden_display_shelves_01"), "h", 2.0], desk_lamp: [ph("desk_lamp_arm_01"), "h", 0.5], wall_clock: [ph("wall_clock"), "l", 0.34],
  stationery: [ph("stationery_supplies"), "l", 0.22], binder: [ph("binder_notebook"), "l", 0.3], notepads: [ph("office_notepads"), "l", 0.2], clipboard: [ph("clipboard"), "l", 0.32],
  sofa: [ph("sofa_02"), "l", 2.0], side_table: [ph("side_table_01"), "h", 0.52], coffee_cart: [ph("CoffeeCart_01"), "h", 0.95], laptop_ph: [ph("classic_laptop"), "l", 0.34],
  desk_metal: [ph("metal_office_desk"), "l", 1.6], ceiling_lamp: [ph("modern_ceiling_lamp_01"), "l", 0.6], drawers: [ph("drawer_cabinet"), "h", 1.0],
};
const BANK: Record<string, THREE.Object3D> = {};
const ALPHA: Record<string, [string, RegExp]> = { grass: ["ph/models/grass_medium_01/textures/grass_medium_01_alpha_1k.jpg", /grass/], plant_big: ["ph/models/potted_plant_02/textures/potted_plant_02_leaves_alpha_1k.jpg", /leaves/] };
// ---- Poly Haven photo textures (2k: colour, normal, roughness, AO) and HDR skies ----
const TEX_NAMES = ["leafy_grass", "aerial_grass_rock", "asphalt_02", "concrete_floor_02", "laminate_floor_02", "painted_plaster_wall", "dirty_carpet", "fabric_pattern_07", "metal_plate", "marble_01", "sandy_gravel_02", "brown_mud_dry", "gravel_concrete_03"] as const;
export type PbrName = (typeof TEX_NAMES)[number];
type PbrSet = { map?: THREE.Texture; normalMap?: THREE.Texture; roughnessMap?: THREE.Texture; aoMap?: THREE.Texture };
const PBR: Partial<Record<PbrName, PbrSet>> = {};
export type SkyName = "sky_sun" | "sky_cloud" | "sky_dark";
/** an HDR sky: the texture, where its sun is (unit vector, three's equirect convention) and the mean colour just above the horizon */
export type SkyHdr = { tex: THREE.DataTexture; env: THREE.DataTexture; sun: THREE.Vector3; horizon: THREE.Color; mean: number };
const SKY: Partial<Record<SkyName, SkyHdr>> = {};
const fromHalf = THREE.DataUtils.fromHalfFloat;
const scanSky = (tex: THREE.DataTexture): SkyHdr => {
  const { width: w, height: h, data } = tex.image as unknown as { width: number; height: number; data: Uint16Array }; let best = -1, bx = 0, by = 0; const hz = [0, 0, 0]; let hn = 0, sum = 0, sn = 0;
  const px = (x: number, y: number) => { const i = (y * w + x) * 4; return [fromHalf(data[i]), fromHalf(data[i + 1]), fromHalf(data[i + 2])]; };
  for (let y = 0; y < h / 2; y += 2) for (let x = 0; x < w; x += 2) { const [r, g, b] = px(x, y); const l = 0.2126 * r + 0.7152 * g + 0.0722 * b; if (l > best) { best = l; bx = x; by = y; } if (y > h * 0.1 && l < 50) { sum += l; sn++; } }
  for (let y = Math.round(h * 0.47); y < h * 0.49; y++) for (let x = 0; x < w; x += 4) { const [r, g, b] = px(x, y); if (r + g + b < 30) { hz[0] += r; hz[1] += g; hz[2] += b; hn++; } }
  const u = (bx + 0.5) / w, v = 1 - (by + 0.5) / h, th = (u - 0.5) * Math.PI * 2, ph = (v - 0.5) * Math.PI;
  // lighting copy: 1024 x 512, box-filtered, the sun clipped (the directional light is the sun; leaving it in the
  // environment too makes every rough surface glare white at grazing angles)
  const EW = 1024, EH = 512, f = w / EW, cap = 4 * (sum / sn), ed = new Uint16Array(EW * EH * 4), toH = THREE.DataUtils.toHalfFloat;
  for (let y = 0; y < EH; y++) for (let x = 0; x < EW; x++) { const acc = [0, 0, 0]; for (let j = 0; j < f; j += 2) for (let i = 0; i < f; i += 2) { const [r, g, b] = px(x * f + i, y * f + j); acc[0] += r; acc[1] += g; acc[2] += b; } const k = 4 / (f * f); const o = (y * EW + x) * 4;
    for (let c = 0; c < 3; c++) ed[o + c] = toH(Math.min(cap, acc[c] * k)); ed[o + 3] = toH(1); }
  const env = new THREE.DataTexture(ed, EW, EH, THREE.RGBAFormat, THREE.HalfFloatType); env.mapping = THREE.EquirectangularReflectionMapping; env.flipY = tex.flipY; env.magFilter = env.minFilter = THREE.LinearFilter; env.colorSpace = THREE.LinearSRGBColorSpace; env.needsUpdate = true;
  return { tex, env, sun: new THREE.Vector3(Math.cos(th) * Math.cos(ph), Math.sin(ph), Math.sin(th) * Math.cos(ph)), horizon: new THREE.Color(hz[0] / hn, hz[1] / hn, hz[2] / hn), mean: sum / sn };
};
/** fresh copies of a photo texture set, repeated (u, v) times over the mesh UVs */
export const pbr = (n: PbrName, u = 1, v = u) => { const s = PBR[n]!, o: PbrSet = {}; for (const k of ["map", "normalMap", "roughnessMap", "aoMap"] as const) { const t = s[k]; if (!t) continue; const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(u, v); c.needsUpdate = true; o[k] = c; } return o; };
export const sky = (n: SkyName) => SKY[n]!;
let P: Promise<void> | null = null;
export const loadModels = () => (P ??= (() => {
  const L = new GLTFLoader(), TL = new THREE.TextureLoader(), HL = new RGBELoader();
  const texP = TEX_NAMES.flatMap((n) => (["map:diff", "normalMap:nor", "roughnessMap:rough", "aoMap:ao"] as const).map((kf) => { const [k, f] = kf.split(":") as [keyof PbrSet, string];
    if (n === "fabric_pattern_07" && k === "map") return Promise.resolve();
    return TL.loadAsync(staticFile(`pilot/ph/tex/${n}/${f}.jpg`)).then((t) => { t.colorSpace = k === "map" ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 16; t.wrapS = t.wrapT = THREE.RepeatWrapping; (PBR[n] ??= {})[k] = t; }); }));
  const skyP = (["sky_sun", "sky_cloud", "sky_dark"] as SkyName[]).map((n) => HL.loadAsync(staticFile(`pilot/ph/hdri/${n}.hdr`)).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; SKY[n] = scanSky(t as THREE.DataTexture); }));
  return Promise.all([...texP, ...skyP, ...Object.entries(LIST).map(([n, [f, ax, m]]) => L.loadAsync(f.startsWith("ph/") ? staticFile(`pilot/${f}`) : staticFile(`pilot/models/${f}`)).then((g) => {
    const o = g.scene; o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    const k = m / (ax === "h" ? s.y : Math.max(s.x, s.z)); const W = new THREE.Group(); o.position.set(-c.x, -b.min.y, -c.z); W.add(o); W.scale.setScalar(k);
    o.traverse((x) => { const me = x as THREE.Mesh; if (me.isMesh) { me.castShadow = me.receiveShadow = true; const ms = Array.isArray(me.material) ? me.material : [me.material]; ms.forEach((q) => { const sm = q as THREE.MeshStandardMaterial; if (sm.isMeshStandardMaterial) { if (sm.metalness > 0.5 && !sm.metalnessMap) sm.metalness = 0.3; if (sm.map) sm.map.anisotropy = 8; } }); } });
    // vehicles: glossy car paint (clear coat) instead of flat plastic, so they reflect the sky like real ones
    if (/^(firetruck|ambulance|bus|stairs)$/.test(n)) o.traverse((x) => { const me = x as THREE.Mesh; if (!me.isMesh) return; const sw = (q: THREE.Material) => { const sm = q as THREE.MeshStandardMaterial; if (!sm.isMeshStandardMaterial) return q; const l = sm.color.getHSL({ h: 0, s: 0, l: 0 }).l;
      const p = new THREE.MeshPhysicalMaterial({ color: sm.color, map: sm.map, roughness: l < 0.08 ? 0.75 : 0.28, metalness: 0, clearcoat: l < 0.08 ? 0 : 1, clearcoatRoughness: 0.1 }); p.name = sm.name; return p; };
      me.material = Array.isArray(me.material) ? me.material.map(sw) : sw(me.material); });
    BANK[n] = W;
    // the glTF jpg colour maps lost their alpha: put the separate Poly Haven alpha mask back (cut-out leaves and blades)
    const am = ALPHA[n]; if (am) return TL.loadAsync(staticFile(`pilot/${am[0]}`)).then((t) => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; o.traverse((x) => { const me = x as THREE.Mesh; if (!me.isMesh) return; const q = me.material as THREE.MeshStandardMaterial; if (!am[1].test(q.name)) return; Object.assign(q, { alphaMap: t, alphaTest: 0.5, transparent: false, depthWrite: true, side: THREE.DoubleSide }); q.needsUpdate = true; }); });
  }))]);
})().then(() => undefined));
export const hasModels = () => Object.keys(BANK).length === Object.keys(LIST).length && Object.keys(SKY).length === 3 && Object.keys(PBR).length === TEX_NAMES.length;
/** a fresh copy of a model (scaled, standing on the ground); `s` multiplies the normalised size */
export const mdl = (n: string, s = 1) => { const o = skClone(BANK[n]); o.scale.multiplyScalar(s); return o; };
/** each mesh of a model as its own geometry in model metres, re-centred on x/z and standing on y = 0 (for instancing) */
export const parts = (n: string) => { const W = BANK[n]; W.updateMatrixWorld(true); const out: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
  W.traverse((x) => { const me = x as THREE.Mesh; if (!me.isMesh) return; const g = me.geometry.clone().applyMatrix4(me.matrixWorld); g.computeBoundingBox(); const b = g.boundingBox!; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); out.push({ geo: g, mat: Array.isArray(me.material) ? me.material[0] : me.material }); });
  return out; };
/** the normalised size of a model in metres (x, y, z) */
export const mdlSize = (n: string) => new THREE.Box3().setFromObject(BANK[n]).getSize(new THREE.Vector3());
/** new colours by material name. Materials are cloned, so other copies keep theirs; "*" recolours every material. */
export const recolor = (o: THREE.Object3D, map: Record<string, string>, rough = 0.85) => {
  const done = new Map<THREE.Material, THREE.Material>();
  o.traverse((x) => { const me = x as THREE.Mesh; if (!me.isMesh) return;
    const swap = (q: THREE.Material) => { if (done.has(q)) return done.get(q)!; const c = (q as THREE.MeshStandardMaterial).clone(); const col = map[q.name] ?? map["*"]; if (col) c.color.set(col); if (c.isMeshStandardMaterial) c.roughness = Math.max(c.roughness, rough); done.set(q, c); return c; };
    me.material = Array.isArray(me.material) ? me.material.map(swap) : swap(me.material); });
  return o;
};
/** every mesh's material swapped by a function of the old one (for tints that keep the texture) */
export const remat = (o: THREE.Object3D, f: (m: THREE.MeshStandardMaterial, mesh: THREE.Mesh) => THREE.Material) => {
  const done = new Map<THREE.Material, THREE.Material>();
  o.traverse((x) => { const me = x as THREE.Mesh; if (!me.isMesh) return; const sw = (q: THREE.Material) => { if (!done.has(q)) done.set(q, f((q as THREE.MeshStandardMaterial).clone(), me)); return done.get(q)!; };
    me.material = Array.isArray(me.material) ? me.material.map(sw) : sw(me.material); });
  return o;
};

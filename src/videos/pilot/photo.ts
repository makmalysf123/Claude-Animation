// Photo (scanned) materials laid in world space for "Pilot Tukang Banting": ground, runway paint, office floors.
import * as THREE from "three";
import { canvasTex } from "../ketindihan2/sets";
import { fbm } from "../../lib/world2/textures";
import { pbr, PbrName } from "./models";

/** mowing stripes, very large and soft (multiplies the grass colour at distance) */
export const mowT = (() => { const t = canvasTex(256, 256, (g) => { for (let y = 0; y < 256; y++) { const v = 228 + 27 * (Math.floor(y / 32) % 2) + 10 * Math.sin(y * 0.3); g.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`; g.fillRect(0, y, 256, 1); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
// ---------------- photo materials (Poly Haven scans) ----------------
/** soft large-scale noise (grey ~0.5): hides tiling and breaks up big flat areas */
export const noiseT = (() => { const t = canvasTex(256, 256, (g) => { for (let y = 0; y < 256; y += 2) for (let x = 0; x < 256; x += 2) { const n = fbm(x, y, 256, 4, 4); const v = 128 + 90 * n; g.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`; g.fillRect(x, y, 2, 2); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
type PhotoOpts = THREE.MeshStandardMaterialParameters & { macro?: THREE.Texture; macroTile?: number; macroK?: number; macroAvg?: number; mow?: boolean; normalK?: number };
/** a scanned material laid in WORLD space (x, z): one tile every `tile` metres whatever the mesh size; the colour map is
 *  sampled twice (second copy turned and scaled) and blended by noise so the repeat does not show; `macro` tints at a
 *  large scale (e.g. aerial grass patches, slab joints) */
export const photoMat = (n: PbrName, tile: number, o: PhotoOpts = {}) => {
  const { macro, macroTile = 60, macroK = 0, macroAvg = 0.5, mow = false, normalK = 1, ...mp } = o;
  const m = new THREE.MeshStandardMaterial({ ...pbr(n), roughness: 1, envMapIntensity: 0.3, ...mp }); m.normalScale.setScalar(normalK);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTile: { value: tile }, uNoise: { value: noiseT }, uMacro: { value: macro ?? noiseT }, uMT: { value: macroTile }, uMK: { value: macroK }, uMA: { value: macroAvg }, uMow: { value: mowT } });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTile; varying vec3 vWq;").replace("#include <uv_vertex>", `#include <uv_vertex>
vec3 wq_ = (modelMatrix * vec4(position, 1.0)).xyz; vec2 wu_ = vec2(wq_.x, -wq_.z) / uTile; vWq = wq_;
#ifdef USE_MAP
vMapUv = wu_;
#endif
#ifdef USE_NORMALMAP
vNormalMapUv = wu_;
#endif
#ifdef USE_ROUGHNESSMAP
vRoughnessMapUv = wu_;
#endif
#ifdef USE_AOMAP
vAoMapUv = wu_;
#endif`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uNoise, uMacro, uMow; uniform float uMT, uMK, uMA, uTile; varying vec3 vWq;").replace("#include <map_fragment>", `#ifdef USE_MAP
vec4 ta_ = texture2D(map, vMapUv); vec2 r_ = mat2(0.8, -0.6, 0.6, 0.8) * vMapUv * 0.41 + 0.37; vec4 tb_ = texture2D(map, r_);
float m_ = smoothstep(0.38, 0.62, texture2D(uNoise, vWq.xz / (uTile * 9.0)).r); diffuseColor *= mix(ta_, tb_, m_);
#endif
diffuseColor.rgb *= mix(vec3(1.0), texture2D(uMacro, vWq.xz / uMT).rgb / uMA, uMK);
${mow ? "diffuseColor.rgb *= texture2D(uMow, vec2(vWq.x*0.0021+vWq.z*0.0003, vWq.z*0.0105)).rgb;" : ""}`);
  };
  m.customProgramCacheKey = () => `photo-${n}-${mow}`;
  return m;
};

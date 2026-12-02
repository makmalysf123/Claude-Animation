// The mechanism cutaway of "Pilot Tukang Banting" (film 66.5 - 78 s): a long block of runway cut open on its near side,
// so the layers show (water film, asphalt wearing course, binder course, crushed-stone base, soil). The REAL airliner
// rolls along it, its outer left main wheel running just behind the cut, so the water under the tyre is seen in profile:
// riding on a wedge of water (aquaplaning), then a firm touchdown that punches through to the asphalt.
// Also here: water SHEETS (curved curtains with flowing streaks, not thin squirts) and glassy droplets, used by the
// cutaway and by the main-gear close-up on the wet runway.
import * as THREE from "three";
import { canvasTex } from "../ketindihan2/sets";
import { hash } from "../../lib/acting";
import { pbr, PbrName } from "./models";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------- water sheets + droplets ----------------
/** streaks of water running from the root (v = 0) to the torn edge (v = 1), where they break into drops (white = water) */
const streakT = (() => { const t = canvasTex(512, 512, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, 512, 512); g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(0, 0, 512, 330); g.filter = "blur(2.5px)";
  for (let i = 0; i < 150; i++) { const x = hash(i * 1.7) * 512, w = 2 + hash(i * 2.3) * 7, a = 0.12 + 0.38 * hash(i * 3.1), brk = 300 + hash(i * 4.7) * 200;
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(brk / 512, `rgba(255,255,255,${a * 0.8})`); gr.addColorStop(Math.min(1, brk / 512 + 0.08), "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(x - w / 2, 0, w, 512);
    for (let k = 0; k < 6; k++) { const y = brk + k * 24 + hash(i * 9 + k) * 20; if (y > 510) break; g.fillStyle = `rgba(255,255,255,${a * (1 - k / 6)})`; g.beginPath(); g.ellipse(x + (hash(i + k) - 0.5) * 8, y, w * 0.7 + 1, w * 1.2 + 1.5, 0, 0, 7); g.fill(); } }
  g.filter = "none"; g.globalCompositeOperation = "destination-in"; const e = g.createLinearGradient(0, 0, 512, 0); e.addColorStop(0, "rgba(0,0,0,0)"); e.addColorStop(0.18, "rgba(0,0,0,1)"); e.addColorStop(0.82, "rgba(0,0,0,1)"); e.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = e; g.fillRect(0, 0, 512, 512);
}); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; return t; })();
/** curved curtains of water thrown from a point; per frame: begin(), add(...) for each, end() */
export class Sheets {
  ms: THREE.Mesh[] = []; n = 0; NI = 18; NJ = 22;
  constructor(parent: THREE.Object3D, max = 8) {
    for (let k = 0; k < max; k++) { const geo = new THREE.PlaneGeometry(1, 1, this.NJ, this.NI); const a = streakT.clone(); a.needsUpdate = true;
      const m = new THREE.MeshStandardMaterial({ color: "#dfeaf3", emissive: "#a9bccc", emissiveIntensity: 0.32, roughness: 0.12, metalness: 0, envMapIntensity: 1.4, transparent: true, alphaMap: a, depthWrite: false, side: THREE.DoubleSide });
      const me = new THREE.Mesh(geo, m); me.frustumCulled = false; me.renderOrder = 6; me.visible = false; parent.add(me); this.ms.push(me); }
  }
  begin() { this.n = 0; }
  /** o: root on the water; out: horizontal unit direction of the throw; len: how far it reaches; h: how high it
   *  rises; spread: fan angle (rad); k: opacity 0..1; flow: scroll phase (water running outward); lean: how much the
   *  sheet leans back (along -back) as it rises */
  add(o: THREE.Vector3, out: THREE.Vector3, len: number, h: number, spread: number, k: number, flow: number, back = V(0, 0, 0), lean = 0) {
    if (k <= 0.01 || this.n >= this.ms.length) return; const me = this.ms[this.n++], P = me.geometry.attributes.position as THREE.BufferAttribute, up = V(0, 1, 0);
    for (let i = 0; i <= this.NI; i++) for (let j = 0; j <= this.NJ; j++) { const s = i / this.NI, a = (j / this.NJ - 0.5) * spread, d = out.clone().applyAxisAngle(up, a);
      const r = len * (0.15 + 0.85 * s), hh = h * Math.sin(Math.min(1, s * 1.15) * Math.PI * 0.82) * (1 - 0.35 * Math.abs(j / this.NJ - 0.5) * 2), wob = 0.04 * len * Math.sin(s * 9 + j * 0.7 + flow * 6);
      const p = o.clone().addScaledVector(d, r + wob).addScaledVector(up, hh).addScaledVector(back, lean * s * s * len); P.setXYZ(i * (this.NJ + 1) + j, p.x, p.y, p.z); }
    P.needsUpdate = true; me.geometry.computeVertexNormals(); const m = me.material as THREE.MeshStandardMaterial; m.opacity = 0.75 * k; m.alphaMap!.offset.y = -flow; me.visible = true;
  }
  end() { for (let i = this.n; i < this.ms.length; i++) this.ms[i].visible = false; }
}
/** small glassy water drops (instanced spheres that catch the light) */
export class Beads {
  im: THREE.InstancedMesh; n = 0; m4 = new THREE.Matrix4(); q = new THREE.Quaternion();
  constructor(parent: THREE.Object3D, max = 900) {
    this.im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: "#e6f0f8", emissive: "#b8cad8", emissiveIntensity: 0.55, roughness: 0.05, metalness: 0, envMapIntensity: 2, transparent: true, opacity: 0.7, depthWrite: false }), max);
    this.im.frustumCulled = false; this.im.renderOrder = 6; this.im.count = 0; parent.add(this.im);
  }
  begin() { this.n = 0; }
  /** a drop at p, radius r, stretched along its velocity v (motion) */
  add(p: THREE.Vector3, r: number, v?: THREE.Vector3) { if (this.n >= this.im.instanceMatrix.count) return; let s = V(r, r, r);
    if (v && v.lengthSq() > 0.01) { this.q.setFromUnitVectors(V(0, 1, 0), v.clone().normalize()); s = V(r, r * (1 + Math.min(3, v.length() * 0.25)), r); } else this.q.identity();
    this.im.setMatrixAt(this.n++, this.m4.compose(p, this.q, s)); }
  end() { this.im.count = this.n; this.im.instanceMatrix.needsUpdate = true; }
}

// ---------------- rain ripples on standing water ----------------
/** a tiling normal map of rain rings (each cell of an 8 x 8 grid gets a ring at a hashed time) plus a soft swell */
export class Ripples {
  N = 256; data = new Uint8Array(256 * 256 * 4); tex: THREE.DataTexture; h = new Float32Array(256 * 256);
  constructor() { this.tex = new THREE.DataTexture(this.data, this.N, this.N, THREE.RGBAFormat); this.tex.wrapS = this.tex.wrapT = THREE.RepeatWrapping; this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; this.tex.needsUpdate = true; }
  at(t: number) { const N = this.N, h = this.h; h.fill(0);
    for (let c = 0; c < 26; c++) { const per = 0.55 + hash(c * 7.1) * 0.5, ph = ((t + hash(c * 3.3) * per) / per), slot = Math.floor(ph), a = ph - slot; const cx = hash(c * 1.9 + slot * 5.3) * N, cy = hash(c * 2.7 + slot * 3.9) * N, R = 4 + a * 44, amp = (1 - a) * (1 - a);
      const x0 = Math.floor(cx - R - 6), x1 = Math.ceil(cx + R + 6), y0 = Math.floor(cy - R - 6), y1 = Math.ceil(cy + R + 6);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const d = Math.hypot(x - cx, y - cy) - R; if (Math.abs(d) > 6) continue; const xi = ((x % N) + N) % N, yi = ((y % N) + N) % N; h[yi * N + xi] += amp * Math.cos((d / 6) * Math.PI * 1.5) * Math.exp(-(d * d) / 18); } }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, sw = 0.25 * Math.sin((x + t * 20) * 0.07) * Math.sin((y - t * 14) * 0.05);
      const dx = h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)] + sw * 0.0, dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x] + sw * 0.0, k = 1.6, nx = -dx * k, ny = -dy * k, l = Math.hypot(nx, ny, 1);
      this.data[i * 4] = ((nx / l) * 0.5 + 0.5) * 255; this.data[i * 4 + 1] = ((ny / l) * 0.5 + 0.5) * 255; this.data[i * 4 + 2] = (1 / l) * 0.5 * 255 + 127; this.data[i * 4 + 3] = 255; }
    this.tex.needsUpdate = true; }
}

// ---------------- the cut block ----------------
export const CUT = { x0: -96, x1: -8, zf: 27, depth: 10, top: 0.62 };
export const WATER = 0.035; // the water film, drawn ~4x real so it reads on screen
/** layers top-down: [name, top y, bottom y, scan, tint, tile metres] */
const LAYERS: [string, number, number, PbrName, string, number][] = [
  ["wearing", 0.62, 0.5, "gravel_concrete_03", "#b4b2b0", 0.45], ["binder", 0.5, 0.38, "gravel_concrete_03", "#e2dcd4", 0.7],
  ["base", 0.38, 0.14, "sandy_gravel_02", "#d8d2c4", 0.9], ["soil", 0.14, -0.4, "brown_mud_dry", "#b89880", 1.4],
];
type Track = { x: number; z0: number; z1: number; r: number; lift: number; mode: "ride" | "contact" | "none"; v: number; sheetK?: number };
/** the block + the water film (its top and its cut face are rebuilt each frame from the tyres' positions) */
export class Cutaway {
  g = new THREE.Group(); top!: THREE.Mesh; face!: THREE.Mesh; rip = new Ripples(); nx = 900; nz = 24; x0 = CUT.x0 + 4; x1 = CUT.x1 - 4;
  constructor(parent: THREE.Object3D) {
    parent.add(this.g); const L = CUT.x1 - CUT.x0, cxm = (CUT.x0 + CUT.x1) / 2, zc = CUT.zf + CUT.depth / 2;
    // layers: the cut face gets the scans at true scale; sides and back are plain
    for (const [, yt, yb, scan, tint, tile] of LAYERS) { const h = yt - yb, P = pbr(scan, L / tile, h / tile), side = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.95 });
      const front = new THREE.MeshStandardMaterial({ ...P, color: tint, roughness: 1, envMapIntensity: 0.4 }); front.normalScale = new THREE.Vector2(1.6, 1.6);
      const b = new THREE.Mesh(new THREE.BoxGeometry(L, h, CUT.depth), [side, side, side, side, side, front]); // +x -x +y -y +z -z
      b.position.set(cxm, (yt + yb) / 2, zc); b.receiveShadow = true; b.castShadow = true; this.g.add(b); }
    // a soft key from the camera side so the cut face (and the tyre) read in the storm light, plus a cool top rim
    const key = new THREE.DirectionalLight("#fff1e2", 2.2); key.position.set(cxm + 14, 6, CUT.zf - 16); key.target.position.set(cxm, 0.3, CUT.zf + 2); this.g.add(key, key.target);
    const rim = new THREE.DirectionalLight("#bcd4ff", 1.4); rim.position.set(cxm - 20, 10, CUT.zf + 30); rim.target.position.set(cxm, 0, CUT.zf); this.g.add(rim, rim.target);
    // the dug ground in front of the cut (hides the bright wet runway that would sit there)
    const pit = new THREE.Mesh(new THREE.PlaneGeometry(L + 40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ ...pbr("brown_mud_dry", (L + 40) / 2.5, 16), color: "#3e342c", roughness: 1, envMapIntensity: 0.05 }));
    pit.position.set(cxm, 0.09, CUT.zf - 20 - 0.01); pit.receiveShadow = true; this.g.add(pit);
    // the -z face is index 5 in BoxGeometry (px, nx, py, ny, pz, nz): the camera looks at it from -z
    // the top: wet asphalt scan
    const at = new THREE.MeshStandardMaterial({ ...pbr("asphalt_02", L / 3.5, CUT.depth / 3.5), color: "#6a6c70", roughness: 0.55, envMapIntensity: 0.9 }); const tp = new THREE.Mesh(new THREE.PlaneGeometry(L, CUT.depth).rotateX(-Math.PI / 2), at); tp.position.set(cxm, CUT.top + 0.001, zc); tp.receiveShadow = true; this.g.add(tp);
    // a thin painted edge line along the near side (so the top reads as a runway)
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.3).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ ...pbr("asphalt_02", L / 3.5, 0.1), color: "#e8e6e0", roughness: 0.8 })); pl.position.set(cxm, CUT.top + 0.003, CUT.zf + 1.6); this.g.add(pl);
    // water: the top surface (a grid) and the cut face (a strip), both rebuilt each frame
    const wm = new THREE.MeshPhysicalMaterial({ color: "#5d84a6", roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.0, transparent: true, opacity: 0.62, envMapIntensity: 1.8, normalMap: this.rip.tex, normalScale: new THREE.Vector2(0.7, 0.7), depthWrite: false, side: THREE.DoubleSide });
    const tg = new THREE.PlaneGeometry(1, 1, this.nx, this.nz); const uv = tg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (this.x1 - this.x0) / 1.6, uv.getY(i) * CUT.depth / 1.6);
    this.top = new THREE.Mesh(tg, wm); this.top.frustumCulled = false; this.top.renderOrder = 5; this.g.add(this.top);
    const gt = canvasTex(4, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "rgba(240,250,255,0.95)"); gr.addColorStop(0.07, "rgba(200,228,245,0.75)"); gr.addColorStop(0.16, "rgba(110,170,210,0.5)"); gr.addColorStop(0.8, "rgba(70,130,180,0.55)"); gr.addColorStop(1, "rgba(40,80,120,0.75)"); g.fillStyle = gr; g.fillRect(0, 0, 4, 64); });
    const fm = new THREE.MeshStandardMaterial({ map: gt, roughness: 0.05, transparent: true, emissive: "#3a76a8", emissiveIntensity: 0.25, emissiveMap: gt, envMapIntensity: 1.2, depthWrite: false, side: THREE.DoubleSide });
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, this.nx, 1), fm); this.face.frustumCulled = false; this.face.renderOrder = 5; this.g.add(this.face);
  }
  /** the water surface height above the asphalt at (x, z) given the tyres: a riding tyre floats on a thin layer with a
   *  bow wave heaped in front; a tyre in contact has no water under it and leaves a squeezed, slowly refilling track */
  depth(x: number, z: number, T: Track[], t: number) { const base = WATER * (1 + 0.07 * Math.sin(x * 3.1 + t * 4) * Math.sin(z * 2.3 - t * 3)); let d = base;
    for (const w of T) { if (w.mode === "none") continue; const e = THREE.MathUtils.smoothstep(z, w.z0 - 0.2, w.z0) * (1 - THREE.MathUtils.smoothstep(z, w.z1, w.z1 + 0.2)); if (e <= 0) continue;
      const dx = x - w.x, under = Math.abs(dx) < w.r ? w.r - Math.sqrt(w.r * w.r - dx * dx) : 1e3, surf = w.lift + under;
      const bow = (w.mode === "ride" ? 0.085 : 0.06) * Math.min(1, w.v / 3) * Math.exp(-((dx - w.r * 0.9) ** 2) / 0.06) * (dx > 0 ? 1 : 0.25);
      let dd = base + bow; if (w.mode === "contact" && dx < 0) dd = base * (0.08 + 0.92 * Math.min(1, -dx / (1.5 + w.v * 0.5)));
      dd = Math.min(dd, surf); if (w.mode === "ride") dd = Math.max(dd, Math.min(surf, w.lift + 0.001)); d = d * (1 - e) + Math.max(0, dd) * e; }
    return d; }
  /** rebuild the water for this frame */
  at(t: number, T: Track[]) { this.rip.at(t);
    const P = this.top.geometry.attributes.position as THREE.BufferAttribute, F = this.face.geometry.attributes.position as THREE.BufferAttribute, nx = this.nx, nz = this.nz;
    for (let r = 0; r <= nz; r++) for (let i = 0; i <= nx; i++) { const x = this.x0 + (this.x1 - this.x0) * (i / nx), z = CUT.zf + 0.001 + (CUT.depth - 0.002) * (r / nz) ** 1.6; P.setXYZ(r * (nx + 1) + i, x, CUT.top + this.depth(x, z, T, t), z); }
    P.needsUpdate = true; this.top.geometry.computeVertexNormals();
    for (let i = 0; i <= nx; i++) { const x = this.x1 - (this.x1 - this.x0) * (i / nx), d = this.depth(x, CUT.zf + 0.001, T, t); F.setXYZ(i, x, CUT.top + d, CUT.zf - 0.001); F.setXYZ(nx + 1 + i, x, CUT.top + 0.0005, CUT.zf - 0.001); }
    F.needsUpdate = true; this.face.geometry.computeVertexNormals(); }
}
export type { Track };

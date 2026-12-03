// The wider world around the Petir field (user notes on v1: "not only sawah", "only 2-3 houses", "add forest, houses,
// mountains"). Everything is instanced so hundreds of houses and trees stay cheap:
//   - kampung houses (painted walls with windows and a door, gable tile/zinc roofs) in rows south of the road, clusters
//     east and west of the field, a village just past the hedge north-west, and village islands out in the sawah;
//   - tree groves (round tropical canopies) around every village, along the field edges and in belts on the horizon;
//   - low green hills behind the sawah, and big volcano-shaped mountains far away (own haze colour, no scene fog).
// All positions come from a seeded hash, so every frame is the same.
import * as THREE from "three";
import { canvasTex } from "../ketindihan2/sets";
import { hash } from "../../lib/acting";
import { NOINK } from "../bridge/ink";

export type SceneryLook = { dark: number; haze: [string, string]; hillCol: string };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------- textures ----------------
const facadeT = canvasTex(256, 128, (g) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 128);
  g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(0, 112, 256, 16); // plinth
  const win = (x: number) => { g.fillStyle = "#5a4630"; g.fillRect(x - 3, 34, 46, 50); g.fillStyle = "#2a3a4c"; g.fillRect(x, 37, 40, 44); g.fillStyle = "#5a4630"; g.fillRect(x + 18, 37, 4, 44); g.fillRect(x, 57, 40, 3); g.fillStyle = "rgba(200,220,240,0.35)"; g.fillRect(x + 3, 40, 12, 14); };
  win(26); win(190); g.fillStyle = "#6a4426"; g.fillRect(108, 40, 40, 88); g.fillStyle = "#8a5a32"; g.fillRect(112, 44, 32, 84); g.fillStyle = "#e8c050"; g.fillRect(138, 86, 4, 4); });
const roofT = canvasTex(128, 128, (g) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 16) { g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(0, y, 128, 3); for (let x = (y / 16) % 2 ? 0 : 8; x < 128; x += 16) { g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(x, y, 2, 16); } } });
roofT.wrapS = roofT.wrapT = THREE.RepeatWrapping;

/** a gable roof prism: base 1 x 1 at y = 0, ridge along x at y = 1 (flat-shaded) */
const gable = () => { const p = [-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5, -0.5, 1, 0, 0.5, 1, 0].map((v) => v);
  const P = (i: number) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]; const tris = [[0, 4, 5], [0, 5, 1], [3, 2, 5], [3, 5, 4], [0, 3, 4], [1, 5, 2]];
  const uvs: Record<number, [number, number]> = { 0: [0, 0], 1: [1, 0], 2: [1, 0], 3: [0, 0], 4: [0, 1], 5: [1, 1] };
  const pos: number[] = [], uv: number[] = []; tris.forEach((t) => t.forEach((i) => { pos.push(...P(i)); uv.push(...uvs[i]); }));
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals(); return geo; };

type House = { x: number; z: number; yaw: number; w: number; d: number; h: number };
const WALLS = ["#f4f0e6", "#f2e6c8", "#e8eef0", "#d8e8d0", "#f0d8c8", "#e0e8f4", "#f6f2d8", "#e4d8ec"];
const ROOFS = ["#a8442a", "#b8562e", "#94402c", "#7a3a2a", "#8a8e94", "#6a6e74", "#a04a34"];

export class Scenery {
  g = new THREE.Group();
  constructor(o: { road: number; avoid: (x: number, z: number) => boolean; look: SceneryLook }) {
    const houses: House[] = [], trees: [number, number, number][] = [], L = o.look, ok = (x: number, z: number) => !o.avoid(x, z);
    const add = (x: number, z: number, yaw: number, s = 1) => { if (!ok(x, z)) return; houses.push({ x, z, yaw, w: (6 + 3 * hash(x * 0.37 + z)) * s, d: (5 + 2 * hash(z * 0.53 - x)) * s, h: (2.9 + 0.6 * hash(x + z * 1.7)) * s }); };
    const grove = (cx: number, cz: number, rx: number, rz: number, n: number, seed: number) => { for (let i = 0; i < n; i++) { const a = hash(seed + i * 1.31) * Math.PI * 2, r = Math.sqrt(hash(seed + i * 2.17)); const x = cx + Math.cos(a) * rx * r, z = cz + Math.sin(a) * rz * r; if (ok(x, z)) trees.push([x, z, 0.75 + 0.7 * hash(seed + i * 3.7)]); } };
    const R = o.road;
    // south kampung: rows behind the road houses (the road houses themselves are the downloaded models in field.ts)
    for (let row = 0; row < 6; row++) for (let i = 0; i < 26; i++) { if (hash(row * 31 + i * 7) < 0.18) continue; const x = -250 + i * 19 + 6 * hash(i + row * 9), z = R + 34 + row * 17 + 4 * hash(i * 3 + row); add(x, z, Math.PI + (hash(i * 5 + row) - 0.5) * 0.3); }
    grove(0, R + 60, 260, 60, 260, 11);
    // east and west kampung clusters beside the field
    for (const sx of [-1, 1]) { for (let row = 0; row < 5; row++) for (let i = 0; i < 8; i++) { const x = sx * (112 + row * 16 + 4 * hash(i * 2 + row)), z = -36 + i * 13 + 3 * hash(i + row * 5); add(x, z, sx * Math.PI / 2 + (hash(i + row) - 0.5) * 0.3); }
      grove(sx * 150, 10, 60, 70, 160, 20 + sx); grove(sx * 70, 40, 14, 22, 26, 25 + sx); }
    // a village just past the hedge (north-west) and one north-east, so the aerial over the pitch shows houses, not only sawah
    for (const [vx, vz, n, sd] of [[-70, -80, 44, 3], [60, -88, 36, 7], [-150, -70, 22, 13], [0, -108, 34, 17], [135, -76, 26, 19], [-20, -150, 30, 23]] as [number, number, number, number][]) {
      for (let i = 0; i < n; i++) { const a = hash(sd + i * 1.7) * Math.PI * 2, r = 6 + 26 * Math.sqrt(hash(sd + i * 2.3)); add(vx + Math.cos(a) * r * 1.4, vz + Math.sin(a) * r * 0.8, hash(sd + i) * 6); }
      grove(vx, vz, 56, 32, 30, sd * 10); }
    // village islands out in the sawah, each in its grove of trees
    for (let k = 0; k < 9; k++) { const vx = -520 + k * 130 + 40 * hash(k * 3.3), vz = -230 - 260 * hash(k * 5.9), n = 8 + Math.floor(10 * hash(k * 7.1));
      for (let i = 0; i < n; i++) { const a = hash(k * 50 + i * 1.7) * Math.PI * 2, r = 5 + 22 * Math.sqrt(hash(k * 50 + i * 2.3)); add(vx + Math.cos(a) * r, vz + Math.sin(a) * r * 0.7, hash(k + i) * 6, 0.9); }
      grove(vx, vz, 46, 30, 60, 100 + k); }
    // tree belts along the far edges (the horizon reads as forest, not an empty line)
    for (let i = 0; i < 520; i++) { const u = hash(i * 1.93); const side = i % 4; let x: number, z: number;
      if (side === 0) { x = -900 + 1800 * u; z = -880 - 120 * hash(i * 3.1); } else if (side === 1) { x = -900 + 1800 * u; z = 260 + 140 * hash(i * 3.1); } else { x = (side === 2 ? -1 : 1) * (430 + 160 * hash(i * 3.1)); z = -800 + 1060 * u; }
      if (ok(x, z)) trees.push([x, z, 1.4 + 1.2 * hash(i * 5.3)]); }
    // a few lone trees on the dikes
    for (let i = 0; i < 60; i++) { const x = -500 + 1000 * hash(i * 2.9), z = -70 - 600 * hash(i * 4.3); if (ok(x, z)) trees.push([x, z, 0.9 + 0.5 * hash(i)]); }
    this.build(houses, trees);
    this.hills(L); this.mountains(L);
  }
  private build(H: House[], T: [number, number, number][]) { const d = new THREE.Object3D(), col = new THREE.Color();
    const wallM = new THREE.MeshStandardMaterial({ map: facadeT, roughness: 0.9 }), roofM = new THREE.MeshStandardMaterial({ map: roofT, roughness: 0.75, side: THREE.DoubleSide });
    const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wallM, H.length), roofs = new THREE.InstancedMesh(gable(), roofM, H.length);
    H.forEach((h, i) => { d.position.set(h.x, h.h / 2, h.z); d.rotation.set(0, h.yaw, 0); d.scale.set(h.w, h.h, h.d); d.updateMatrix(); walls.setMatrixAt(i, d.matrix); walls.setColorAt(i, col.set(WALLS[Math.floor(hash(h.x * 1.1 + h.z) * WALLS.length)]));
      d.position.set(h.x, h.h - 0.02, h.z); d.scale.set(h.w * 1.12, 1.6 + 0.5 * hash(h.z), h.d * 1.25); d.updateMatrix(); roofs.setMatrixAt(i, d.matrix); roofs.setColorAt(i, col.set(ROOFS[Math.floor(hash(h.z * 1.3 - h.x) * ROOFS.length)])); });
    for (const m of [walls, roofs]) { m.castShadow = true; m.receiveShadow = true; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; this.g.add(m); }
    // trees: a trunk and two overlapping round canopies, greens varied
    const trunkM = new THREE.MeshStandardMaterial({ color: "#5a4030", roughness: 1 }), leafM = new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true });
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.32, 1, 6), trunkM, T.length), crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), leafM, T.length * 2);
    const greens = ["#3e6a2e", "#4a7a34", "#35602a", "#567f3a", "#2f5626", "#5a8a40"];
    T.forEach(([x, z, s], i) => { const h = 4.5 * s; d.position.set(x, h / 2, z); d.rotation.set(0, 0, 0); d.scale.set(s, h, s); d.updateMatrix(); trunks.setMatrixAt(i, d.matrix);
      for (let k = 0; k < 2; k++) { const r = (2.6 + 1.4 * hash(x + k * 3.1)) * s; d.position.set(x + (k ? 1.2 : -0.8) * s, h + r * (k ? 0.35 : 0.6), z + (k ? -0.6 : 0.7) * s); d.rotation.set(0, hash(z + k) * 6, 0); d.scale.set(r, r * 0.78, r); d.updateMatrix(); crowns.setMatrixAt(i * 2 + k, d.matrix); crowns.setColorAt(i * 2 + k, col.set(greens[Math.floor(hash(x * 0.7 + z * 1.3 + k) * greens.length)])); } });
    for (const m of [trunks, crowns]) { m.castShadow = true; m.receiveShadow = true; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; this.g.add(m); } }
  /** low green hills behind the sawah and beside the kampung (scene fog hazes them) */
  private hills(L: SceneryLook) { const m = new THREE.MeshStandardMaterial({ color: L.hillCol, roughness: 1, flatShading: true }), geo = new THREE.IcosahedronGeometry(1, 3);
    const P: [number, number, number, number, number][] = [[-700, -1050, 360, 70, 220], [-250, -1120, 300, 55, 260], [180, -1080, 420, 85, 240], [620, -1000, 320, 60, 220], [-950, -500, 260, 50, 360], [950, -420, 300, 65, 320], [-800, 600, 300, 55, 260], [700, 650, 360, 70, 240]];
    P.forEach(([x, z, rx, h, rz], i) => { const o = new THREE.Mesh(geo, m); o.position.set(x, -h * 0.15, z); o.scale.set(rx, h, rz); o.rotation.y = hash(i) * 3; o.receiveShadow = false; this.g.add(o); }); }
  /** volcano-shaped mountains far away: a concave lathe, gently noised, vertex-coloured haze (no scene fog) */
  private mountains(L: SceneryLook) { const [base, top] = L.haze.map((c) => new THREE.Color(c));
    const mk = (H: number, Rb: number, seed: number) => { const prof: THREE.Vector2[] = []; for (let i = 0; i <= 24; i++) { const u = i / 24; prof.push(new THREE.Vector2(Math.max(0.02, Rb * Math.pow(1 - u, 1.7) + Rb * 0.04), u * H)); }
      const geo = new THREE.LatheGeometry(prof.reverse(), 72), pa = geo.attributes.position as THREE.BufferAttribute, cols: number[] = [], c = new THREE.Color();
      for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), a = Math.atan2(z, x), n = 1 + 0.08 * Math.sin(a * 5 + seed) + 0.05 * Math.sin(a * 11 + seed * 2) + 0.04 * Math.sin(y / H * 18 + a * 3);
        pa.setXYZ(i, x * n, y, z * n); c.copy(base).lerp(top, Math.min(1, y / H * 1.3)); cols.push(c.r, c.g, c.b); }
      geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
      const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); o.layers.set(NOINK); o.renderOrder = -4; return o; };
    const P: [number, number, number, number][] = [[-900, -2500, 620, 1700], [-150, -2750, 480, 1500], [700, -2450, 700, 1900], [1400, -2200, 420, 1300], [-1900, -1700, 520, 1500], [2300, -600, 460, 1500], [-2400, 700, 520, 1600], [-300, 2600, 560, 1700], [1300, 2400, 480, 1500]];
    P.forEach(([x, z, h, r], i) => { const o = mk(h, r, i * 1.7); o.position.set(x, -20, z); this.g.add(o); }); }
}
void V;

// The fancy restaurant of "Telepon Pak Wayan" v2 (user note 2026-11-27: "the last scene in a fancy restaurant, mind
// the object detail, glitches, colour"): a high room with dark wood panelling, damask walls, three brass chandeliers,
// gilded frames and an ornate mirror, tall windows onto the night bay, round tables with white cloths, dining chairs,
// candles, wine and the anniversary cake. Downloaded Poly Haven props (chandeliers, chairs, candleholders, goblets,
// wine bottles, cake, frames, mirror, vases, plants); every lamp and flame shimmers.
//   the couple's table at the origin: Wayan at -x, his wife at +x (like the Bali table), the windows at -z
import * as THREE from "three";
import { canvasTex } from "../ketindihan2/sets";
import { hash } from "../../lib/acting";
import { NOINK } from "../bridge/ink";
import { mdl, pbr } from "./models";
import { glow, clothT, nightSkyT } from "./bali";
import { flick, shim } from "./life";

type V3 = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const shad = <T extends THREE.Object3D>(o: T, cast = true) => { o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
const at = <T extends THREE.Object3D>(g: THREE.Object3D, o: T, p: V3, ry = 0) => { o.position.set(...p); o.rotation.y = ry; g.add(o); return o; };
const box = (g: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, p: V3, ry = 0) => at(g, shad(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)), p, ry);
const cyl = (g: THREE.Object3D, r0: number, r1: number, h: number, m: THREE.Material, p: V3, seg = 24) => at(g, shad(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m)), p);

export const R_TABLE_H = 0.76, R_SEAT_H = 0.47;
export const R_SEAT_W: [number, number] = [-0.437, -0.521], R_SEAT_I: [number, number] = [0.437, -0.521], R_SEAT_YAW = 0.698; // v3: far side of the table (see bali.ts)
/** the other tables (x, z) — two diners each, at -x / +x of the table */
export const R_TABLES: [number, number][] = [[-3.0, -2.2], [3.1, -2.4], [-3.2, 2.0], [3.0, 2.2], [0.2, 3.6]];
const ROOM = { x0: -7, x1: 7, z0: -6, z1: 6, h: 4.2 };

const damaskT = canvasTex(256, 256, (g) => { g.fillStyle = "#5a1e24"; g.fillRect(0, 0, 256, 256); g.fillStyle = "rgba(200,150,90,0.16)";
  for (const [cx, cy] of [[64, 64], [192, 192], [192, 64], [64, 192]] as [number, number][]) { g.save(); g.translate(cx, cy); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.ellipse(0, 22, 9, 22, 0, 0, 7); g.fill(); } g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill(); g.restore(); } });
damaskT.wrapS = damaskT.wrapT = THREE.RepeatWrapping;
const cityT = canvasTex(1024, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#0a1430"); gr.addColorStop(0.6, "#1a2a50"); gr.addColorStop(1, "#06080e"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 90; i++) { const x = hash(i * 1.7) * 1024, w = 10 + 30 * hash(i * 2.3), h = 30 + 90 * hash(i * 3.1); g.fillStyle = "#0a0c14"; g.fillRect(x, 200 - h, w, h + 56);
    for (let k = 0; k < 18; k++) if (hash(i * 31 + k) > 0.55) { g.fillStyle = `rgba(255,${200 + 40 * hash(k * 3 + i) | 0},140,${0.5 + 0.5 * hash(i + k * 7)})`; g.fillRect(x + 2 + hash(k * 5 + i) * (w - 4), 200 - h + 4 + hash(k * 9 + i) * (h - 8), 2, 3); } }
  for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(255,${190 + 50 * hash(i * 4.1) | 0},130,0.7)`; g.fillRect(hash(i * 6.7) * 1024, 210 + 40 * hash(i * 8.3), 2, 1); } });

export class Resto {
  root = new THREE.Group(); sunDir = V(-0.2, 0.9, 0.35).normalize(); night = true;
  private lamps: { l: THREE.PointLight; base: number; g?: THREE.Sprite; go: number; fire?: boolean }[] = []; glasses: THREE.Group[] = []; // [Wayan's, his wife's]
  constructor() { this.room(); this.decor(); this.tables(); this.lights(); }
  private room() {
    const g = this.root, { x0, x1, z0, z1, h } = ROOM, W = x1 - x0, D = z1 - z0;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ ...pbr("laminate_floor_02", 5, 5), color: "#6a4228", roughness: 0.35 })); fl.receiveShadow = true; g.add(fl);
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(9, 8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ ...pbr("fabric_pattern_07", 3, 3), color: "#5a1a22", roughness: 1 })); rug.position.y = 0.004; rug.receiveShadow = true; g.add(rug);
    const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), std("#2a1a12", { roughness: 0.7 })); ce.position.y = h; g.add(ce);
    for (let x = x0 + 1; x < x1; x += 2) box(g, 0.14, 0.18, D, std("#3a2416", { roughness: 0.5 }), [x, h - 0.09, 0]); // coffered beams
    const dam = new THREE.MeshStandardMaterial({ map: damaskT, roughness: 0.9 }); dam.map!.repeat.set(10, 3);
    const panel = new THREE.MeshStandardMaterial({ ...pbr("laminate_floor_02", 4, 1), color: "#4a2a18", roughness: 0.45 }), gold = std("#b8903a", { roughness: 0.3, metalness: 0.8 });
    // back wall (+z) and side walls: wood wainscot to 1.1 m, gold rail, damask above
    for (const [w, p, ry] of [[W, [0, 0, z1], Math.PI], [D, [x0, 0, 0], Math.PI / 2], [D, [x1, 0, 0], -Math.PI / 2]] as [number, V3, number][]) {
      const G = new THREE.Group(); G.position.set(...p); G.rotation.y = ry; g.add(G); box(G, w, 1.1, 0.06, panel, [0, 0.55, 0]); box(G, w, 0.05, 0.09, gold, [0, 1.12, 0.01]);
      const up = new THREE.Mesh(new THREE.PlaneGeometry(w, h - 1.15), dam); up.position.set(0, 1.15 + (h - 1.15) / 2, 0.031); G.add(up); box(G, w, 0.16, 0.1, std("#3a2416", { roughness: 0.5 }), [0, h - 0.08, 0.02]);
      for (let x = -w / 2 + 0.8; x < w / 2; x += 1.6) box(G, 0.04, 0.8, 0.02, std("#3a2214", { roughness: 0.5 }), [x, 0.55, 0.04]); }
    // the window wall (-z): tall arched-looking windows onto the night city and the bay
    const city = new THREE.Mesh(new THREE.PlaneGeometry(60, 15), new THREE.MeshBasicMaterial({ map: cityT, fog: false })); city.position.set(0, 3, z0 - 18); g.add(city);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), new THREE.MeshBasicMaterial({ map: nightSkyT, fog: false })); sky.position.set(0, 14, z0 - 22); g.add(sky);
    const bay = new THREE.Mesh(new THREE.PlaneGeometry(80, 18).rotateX(-Math.PI / 2), std("#0a1426", { roughness: 0.15, metalness: 0.4 })); bay.position.set(0, -2, z0 - 9); g.add(bay);
    const frameM = std("#2a1a10", { roughness: 0.45 });
    box(g, W, 0.5, 0.2, panel, [0, 0.25, z0]); box(g, W, 0.6, 0.2, frameM, [0, h - 0.3, z0]);
    for (let x = x0; x <= x1 + 0.01; x += 2.33) box(g, 0.35, h, 0.25, frameM, [x, h / 2, z0]);
    for (let x = x0 + 1.16; x < x1; x += 2.33) { box(g, 1.98, 0.05, 0.08, gold, [x, 2.5, z0 + 0.02]); box(g, 0.05, 3.1, 0.06, frameM, [x, 2.05, z0 + 0.02]); }
    const glass = new THREE.MeshPhysicalMaterial({ color: "#a8b8d0", transparent: true, opacity: 0.12, roughness: 0.02, depthWrite: false }); const gl = new THREE.Mesh(new THREE.PlaneGeometry(W, h), glass); gl.position.set(0, h / 2, z0 + 0.04); g.add(gl);
    // heavy curtains at the window posts
    const curt = new THREE.MeshStandardMaterial({ ...pbr("fabric_pattern_07", 1, 4), color: "#6a1a24", roughness: 1 });
    for (const x of [x0 + 0.4, -2.33, 2.33, x1 - 0.4]) for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, h - 0.4, 10, 1, true), curt); c.scale.set(1, 1, 0.45); c.position.set(x + s * 0.28, (h - 0.4) / 2, z0 + 0.3); g.add(shad(c)); }
  }
  private decor() {
    const g = this.root, { x0, x1, z1 } = ROOM;
    const wallArt = (n: string, p: V3, ry: number, s = 1) => { const f = mdl(n, s); const G = new THREE.Group(); G.add(f); G.position.set(...p); G.rotation.y = ry; g.add(G); };
    wallArt("mirror", [0, 2.0, z1 - 0.12], Math.PI, 1.1); wallArt("frame1", [-3.6, 2.4, z1 - 0.1], Math.PI, 1.2); wallArt("frame2", [3.6, 2.4, z1 - 0.1], Math.PI, 1.3);
    wallArt("frame1", [x0 + 0.1, 2.4, -1.5], Math.PI / 2, 1.0); wallArt("frame2", [x0 + 0.1, 2.4, 2.5], Math.PI / 2, 1.1); wallArt("frame2", [x1 - 0.1, 2.4, -1.5], -Math.PI / 2, 1.1); wallArt("frame1", [x1 - 0.1, 2.4, 2.5], -Math.PI / 2, 1.0);
    // a sideboard under the mirror with wine, vases, candles; big plants in the corners
    box(g, 2.6, 0.9, 0.5, std("#3a2214", { roughness: 0.4 }), [0, 0.45, z1 - 0.3]); box(g, 2.7, 0.04, 0.55, std("#c8b890", { roughness: 0.2 }), [0, 0.92, z1 - 0.3]);
    at(g, mdl("wine", 1.1), [-0.8, 0.94, z1 - 0.3]); at(g, mdl("vase", 1.0), [0.8, 0.94, z1 - 0.3]); at(g, mdl("candles", 0.8), [0.1, 0.94, z1 - 0.3]);
    for (const [x, z, n] of [[x0 + 0.6, z1 - 0.6, "pachira"], [x1 - 0.6, z1 - 0.6, "pachira"], [x0 + 0.6, -5.3, "plant1"], [x1 - 0.6, -5.3, "plant1"], [-5.4, z1 - 0.5, "calathea"], [5.4, z1 - 0.5, "calathea"]] as [number, number, string][]) at(g, mdl(n, n === "pachira" ? 1.3 : 1.2), [x, 0, z], hash(x + z) * 6);
    // wall sconces between the frames (a small shade + warm glow)
    for (const [x, z, ry] of [[-1.9, z1 - 0.1, 0], [1.9, z1 - 0.1, 0], [x0 + 0.1, 0.5, 1], [x1 - 0.1, 0.5, 1]] as [number, number, number][]) {
      const p: V3 = ry ? [x + (x < 0 ? 0.18 : -0.18), 2.3, z] : [x, 2.3, z - 0.18]; cyl(g, 0.07, 0.11, 0.16, std("#f0dcb0", { emissive: "#ffb060", emissiveIntensity: 0.6 }), p, 16);
      const l = new THREE.PointLight("#ffb468", 1.2, 4, 1.6); l.position.set(p[0], p[1] + 0.05, p[2]); g.add(l); this.lamps.push({ l, base: 1.2, g: glow(g, "#ffc070", 0.7, p, 0.7), go: 0.7 }); }
  }
  private table(x: number, z: number, main: boolean, seed: number) {
    const g = this.root, H = R_TABLE_H, wood = std("#2a1a10", { roughness: 0.4 });
    cyl(g, 0.06, 0.06, H, wood, [x, H / 2, z], 12); cyl(g, 0.3, 0.32, 0.04, wood, [x, 0.02, z], 24);
    const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.66, 0.6, 56, 1, true), new THREE.MeshStandardMaterial({ map: clothT, roughness: 0.85, side: THREE.DoubleSide })); cloth.position.set(x, H - 0.3, z); g.add(shad(cloth));
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.561, 56).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: clothT, roughness: 0.85 })); top.position.set(x, H + 0.001, z); g.add(shad(top));
    for (const s of [-1, 1]) { const ch = mdl("dchair", 1); at(g, ch, [x + s * 0.514, 0, z - 0.613], -s * 0.698); } // dining chairs on the far side, facing the table (the model faces +z)
    const y = H + 0.002, plate = std("#fbfaf6", { roughness: 0.2 }), rim = std("#c8a050", { roughness: 0.3, metalness: 0.8 }), silver = std("#d8d8dc", { roughness: 0.18, metalness: 0.9 });
    for (const s of [-1, 1]) { const px = x + s * 0.22, pz = z - 0.26, fx = -s * 0.643, fz = 0.766, ry = Math.atan2(fx, fz);
      cyl(g, 0.15, 0.12, 0.016, plate, [px, y + 0.008, pz], 40); cyl(g, 0.152, 0.152, 0.004, rim, [px, y + 0.002, pz], 40); // charger plate with a gold rim
      cyl(g, 0.11, 0.09, 0.012, plate, [px, y + 0.022, pz], 32); // dinner plate on top
      for (const k of [-0.185, -0.215, 0.185]) box(g, 0.012, 0.004, 0.2, silver, [px + k * fz, y + 0.003, pz - k * fx], ry);
      const nap = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.11, 4), std(main ? "#f6f2ea" : "#e8d8c8", { roughness: 0.9 })); nap.position.set(px, y + 0.085, pz); g.add(shad(nap)); }
    at(g, mdl("candles", 0.38), [x - 0.02, y, z + 0.3], 0.3);
    if (main) at(g, mdl("cake", 1), [x + 0.13, y, z + 0.02]);
    else { at(g, mdl("goblets", 0.9), [x + 0.05, y, z + 0.18], hash(seed) * 6); if (seed % 2) at(g, mdl("wine", 0.7), [x - 0.2, y, z + 0.2], 1.2); }
    // candle flames: little flickering lights
    for (let k = 0; k < 2; k++) { const p: V3 = [x - 0.07 + k * 0.1, y + 0.2, z + 0.3], l = new THREE.PointLight("#ffb060", 0.22, 2.2, 1.6); l.position.set(p[0], p[1] + 0.15, p[2]); g.add(l); this.lamps.push({ l, base: 0.22, g: glow(g, "#ffb860", 0.14, p, 0.9), go: 0.9, fire: true }); }
  }
  private tables() {
    this.table(0, 0, true, 0); R_TABLES.forEach(([x, z], i) => this.table(x, z, false, i + 1));
    // the couple's crystal wine glasses (lathe glass, red wine): groups the film lifts for the toast
    const prof = [V(0, 0, 0), V(0.035, 0, 0), V(0.035, 0.004, 0), V(0.006, 0.01, 0), V(0.005, 0.1, 0), V(0.03, 0.13, 0), V(0.042, 0.18, 0), V(0.038, 0.22, 0)].map((p) => new THREE.Vector2(p.x, p.y));
    const glass = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.02, transmission: 1, thickness: 0.004, ior: 1.5, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
    for (const s of [-1, 1]) { const G = new THREE.Group(); G.position.set(s * 0.38, R_TABLE_H + 0.002, 0.02); this.root.add(G); this.glasses.push(G);
      G.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 32), glass)); const wine = new THREE.Mesh(new THREE.SphereGeometry(0.036, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std("#5a0a18", { roughness: 0.1, emissive: "#1a0206" })); wine.position.y = 0.165; G.add(wine);
      const top = new THREE.Mesh(new THREE.CircleGeometry(0.036, 24).rotateX(-Math.PI / 2), std("#6a0e1e", { roughness: 0.05 })); top.position.y = 0.165; G.add(top); }
  }
  private lights() {
    const g = this.root;
    g.add(new THREE.HemisphereLight("#6a5a6a", "#2a1810", 0.55));
    const key = new THREE.DirectionalLight("#ffd8a8", 0.7); key.position.set(-2, 8, 4); key.target.position.set(0, 0.8, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.03; g.add(key, key.target);
    for (const [x, z] of [[0, 0], [-3.1, -0.2], [3.1, 0.2]] as [number, number][]) { const c = mdl("chandelier", 1.15); at(g, c, [x, ROOM.h - 1.05, z]); box(g, 0.02, 0.4, 0.02, std("#8a6a2a", { metalness: 0.8, roughness: 0.3 }), [x, ROOM.h - 0.2, z]);
      const l = new THREE.PointLight("#ffc888", 9, 9, 1.4); l.position.set(x, ROOM.h - 0.95, z); g.add(l); this.lamps.push({ l, base: 9, g: glow(g, "#ffd090", 1.6, [x, ROOM.h - 0.9, z], 0.55), go: 0.55 }); }
  }
  update(t: number) { this.lamps.forEach((L, i) => { const k = L.fire ? flick(t, i) : shim(t, i, 0.05); L.l.intensity = L.base * k; if (L.g) L.g.material.opacity = L.go * Math.min(1.25, k); }); }
}

// The haulage firm's yards (Bandung and Jakarta): a warehouse with a raised loading dock and roller doors, pallets of
// boxes, a small office booth, light poles, a fence with a gate, and a warung kopi by the gate (stall, bench, kettle,
// hanging sachets, parked scooters). Same sky/sun looks as the toll road. Ground y = 0, the dock face at z = DOCK_Z.
import * as THREE from "three";
import { canvasTex } from "../ketindihan2/sets";
import { hash } from "../../lib/acting";
import { NOINK } from "../bridge/ink";
import { mdl, pbr } from "./models";
import { TOL, LookName, skyTex, V, V3, std, shad, glow } from "./road";

export const DOCK_Z = -14, DOCK_H = 1.3, BAYS = [-12, -4, 4, 12];
/** warung kopi spot (bench centre) and the stall */
export const WARUNG: V3 = [24, 0, 6];
/** the warung table (centre x/z, top height, half width along x, half length along z), bench height, canopy [x0,x1,z0,z1], stall */
export const W_TABLE = { x: WARUNG[0] - 0.1, z: WARUNG[2] - 0.2, top: 0.74, hw: 0.64, hl: 1.25 }, W_BENCH_H = 0.45;
export const W_CANOPY = [WARUNG[0] - 1.7, WARUNG[0] + 1.6, WARUNG[2] - 2.0, WARUNG[2] + 1.5];
export const W_STALL: V3 = [WARUNG[0] + 2.4, 0, WARUNG[2] + 1.3], W_STALL_ROT = Math.PI;
const box = (g: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, p: V3, rot: V3 = [0, 0, 0]) => { const o = shad(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); o.position.set(...p); o.rotation.set(...rot); g.add(o); return o; };
const ribT = canvasTex(512, 256, (g) => { g.fillStyle = "#d8d4c8"; g.fillRect(0, 0, 512, 256); for (let x = 0; x < 512; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, "rgba(0,0,0,0.18)"); gr.addColorStop(0.5, "rgba(255,255,255,0.25)"); gr.addColorStop(1, "rgba(0,0,0,0.18)"); g.fillStyle = gr; g.fillRect(x, 0, 16, 256); }
  g.fillStyle = "#2a5aa8"; g.fillRect(0, 190, 512, 26); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(90,70,50,${0.05 + 0.08 * hash(i)})`; g.fillRect(hash(i * 3) * 512, 200 + hash(i * 5) * 56, 30 + 60 * hash(i * 7), 4); } });
ribT.wrapS = ribT.wrapT = THREE.RepeatWrapping;
const doorT = canvasTex(256, 256, (g) => { g.fillStyle = "#b8bcc4"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 10) { g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(0, y, 256, 2); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(0, y + 3, 256, 1); } g.fillStyle = "#2a2a2e"; g.fillRect(110, 236, 36, 10); });

export type DepotOpts = { look: LookName; city: "BANDUNG" | "JAKARTA"; shadowAt?: V3; shadowSize?: number };
export class Depot {
  root = new THREE.Group(); sunDir = V(0, 1, 0); sun!: THREE.DirectionalLight;
  constructor(public o: DepotOpts) { this.sky(); this.ground(); this.warehouse(); this.yard(); this.warung(); }
  update() {}
  private sky() { const L = TOL[this.o.look], R = this.root;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(7600, 48, 24), new THREE.MeshBasicMaterial({ map: skyTex(L), side: THREE.BackSide, fog: false, depthWrite: false })); sky.layers.set(NOINK); sky.renderOrder = -5; R.add(sky);
    this.sunDir.set(Math.cos(L.elev) * Math.sin(L.az), Math.sin(L.elev), -Math.cos(L.elev) * Math.cos(L.az)).normalize();
    if (L.disc) { const sp = glow(R, L.disc, (L.discS ?? 100) * 2, [0, 0, 0], 1); sp.position.copy(this.sunDir.clone().multiplyScalar(7000)); sp.material.fog = false; }
    R.add(new THREE.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2]));
    const sun = new THREE.DirectionalLight(L.sun, L.sunI), at = V(...(this.o.shadowAt ?? [0, 0, -6])), S = this.o.shadowSize ?? 22; sun.position.copy(at).addScaledVector(this.sunDir, 120); sun.target.position.copy(at); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
    Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 20, far: 300 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3; R.add(sun, sun.target); this.sun = sun;
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, r = 1300 + 700 * hash(i * 3.3), h = 120 + 300 * hash(i * 5.1); const m = new THREE.Mesh(new THREE.ConeGeometry(r * 0.45, h, 18, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(L.mount).multiplyScalar(0.8 + 0.3 * hash(i * 7)), fog: true })); m.position.set(Math.cos(a) * r * 2, h / 2 - 40, Math.sin(a) * r * 2); m.layers.set(NOINK); R.add(m); }
    for (let i = 0; i < 10; i++) { const c = mdl(i % 2 ? "cloud_1" : "cloud_2", 70 + 80 * hash(i * 2.7)); const a = hash(i * 1.3) * Math.PI * 2, r = 900 + 1200 * hash(i * 4.4); c.position.set(Math.cos(a) * r, 280 + 300 * hash(i * 3.3), Math.sin(a) * r);
      c.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.material = new THREE.MeshBasicMaterial({ color: L.clouds, transparent: true, opacity: 0.85, fog: false }); m.layers.set(NOINK); } }); R.add(c); } }
  private ground() { const R = this.root, conc = new THREE.MeshStandardMaterial({ ...pbr("concrete_floor_02", 24, 24), color: "#b4b0a8", roughness: 0.9 });
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), conc); gr.receiveShadow = true; R.add(gr);
    const grass = new THREE.MeshStandardMaterial({ ...pbr("leafy_grass", 40, 40), color: "#7a9a5a", roughness: 1 }); const gg = new THREE.Mesh(new THREE.RingGeometry(80, 1400, 48, 1).rotateX(-Math.PI / 2), grass); gg.position.y = -0.02; gg.receiveShadow = true; R.add(gg);
    // oil stains and painted bay lines
    const stain = canvasTex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 60); q.addColorStop(0, "rgba(20,16,12,0.55)"); q.addColorStop(1, "rgba(20,16,12,0)"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: stain, transparent: true, depthWrite: false })); m.position.set(BAYS[i % 4] + (hash(i) - 0.5) * 3, 0.01, DOCK_Z + 4 + hash(i * 3) * 10); m.scale.set(1.5 + 2 * hash(i * 5), 1, 1 + 1.5 * hash(i * 7)); R.add(m); }
    const paint = new THREE.MeshStandardMaterial({ color: "#f0c030", roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }); for (const x of [-16, -8, 0, 8, 16]) box(R, 0.15, 0.005, 16, paint, [x, 0.004, DOCK_Z + 8.5]); }
  private warehouse() { const R = this.root, wall = new THREE.MeshStandardMaterial({ map: ribT, roughness: 0.6, metalness: 0.2 }); ribT.repeat.set(10, 1);
    const W = 44, H = 9, D = 24, z = DOCK_Z - 4 - D / 2;
    const shell = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), [wall, wall, std("#8a8a8e"), std("#8a8a8e"), wall, wall]); shell.position.set(0, H / 2, z); shad(shell); R.add(shell);
    const roof = shad(new THREE.Mesh(new THREE.CylinderGeometry(D * 0.62, D * 0.62, W + 1, 3, 1).rotateZ(Math.PI / 2), std("#7a8088", { metalness: 0.4, roughness: 0.5 }))); roof.scale.set(1, 0.22, 1); roof.position.set(0, H + 0.4, z); R.add(roof);
    // the dock: a raised concrete platform with yellow-black edge, rubber bumpers, steps; roller doors (two open)
    const dock = box(R, W - 2, DOCK_H, 4, new THREE.MeshStandardMaterial({ ...pbr("concrete_floor_02", 8, 2), color: "#c8c4bc", roughness: 0.9 }), [0, DOCK_H / 2, DOCK_Z - 2]); void dock;
    const edge = canvasTex(512, 32, (g) => { for (let x = 0; x < 512; x += 32) { g.fillStyle = (x / 32) % 2 ? "#111" : "#f2c230"; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 0); g.lineTo(x + 16, 32); g.lineTo(x - 16, 32); g.fill(); } }); edge.wrapS = THREE.RepeatWrapping; edge.repeat.set(20, 1);
    const em = new THREE.Mesh(new THREE.PlaneGeometry(W - 2, 0.25), new THREE.MeshStandardMaterial({ map: edge, roughness: 0.6 })); em.position.set(0, DOCK_H - 0.13, DOCK_Z + 0.005); R.add(em);
    for (const x of BAYS) { for (const s of [-1, 1]) box(R, 0.35, 0.5, 0.25, std("#141416", { roughness: 0.9 }), [x + s * 1.3, DOCK_H - 0.4, DOCK_Z + 0.12]);
      const open = x === -4 || x === 4; if (open) { const hole = box(R, 3.6, 3.8, 0.1, std("#141210", { roughness: 1 }), [x, DOCK_H + 1.9, DOCK_Z - 3.95]); void hole;
        for (let k = 0; k < 6; k++) { const b = mdl(k % 3 ? "cbox" : "crate", 1.6 + 0.4 * hash(k + x)); b.position.set(x - 1.2 + (k % 3) * 1.2, DOCK_H, DOCK_Z - 5 - Math.floor(k / 3) * 1.3); b.rotation.y = hash(k * 3 + x) * 0.4; R.add(b); }
        const pl = new THREE.PointLight("#ffd8a0", 6, 12, 1.6); pl.position.set(x, DOCK_H + 3.4, DOCK_Z - 5); R.add(pl); }
      else { const d = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.8), new THREE.MeshStandardMaterial({ map: doorT, roughness: 0.45, metalness: 0.4 })); d.position.set(x, DOCK_H + 1.9, DOCK_Z - 3.99 + 0.02); R.add(d); }
      box(R, 4.0, 0.25, 0.15, std("#2a2a30"), [x, DOCK_H + 3.95, DOCK_Z - 3.92]);
      const lamp = box(R, 0.6, 0.25, 0.4, std("#3a3a40"), [x, DOCK_H + 4.6, DOCK_Z - 3.75]); void lamp; glow(R, "#fff0d0", 1.4, [x, DOCK_H + 4.45, DOCK_Z - 3.5], 0.7); }
    // the front wall above the dock (doors cut out visually by the dark panels), the firm's sign
    const sign = canvasTex(1600, 300, (g) => { g.fillStyle = "#1a3a7a"; g.fillRect(0, 0, 1600, 300); g.fillStyle = "#f2c230"; g.fillRect(0, 250, 1600, 30); g.fillStyle = "#ffffff"; g.font = "900 130px 'Arial Black', Arial"; g.textAlign = "center"; g.fillText("CV LINA EKSPEDISI", 800, 160); g.font = "bold 70px Arial"; g.fillText(`GUDANG ${this.o.city}`, 800, 238); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(16, 3), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.5, emissive: "#ffffff", emissiveMap: sign, emissiveIntensity: 0.05 })); sg.position.set(0, H - 1.6, DOCK_Z - 3.97 + 0.04); R.add(sg);
    // pallets with boxes and sacks on the dock
    const pal = std("#a87a4a", { roughness: 0.9 }); for (let i = 0; i < 6; i++) { const x = -18 + i * 7.2 + (hash(i) - 0.5) * 1.5; if (BAYS.some((b) => Math.abs(b - x) < 2.4)) continue; box(R, 1.2, 0.14, 1.0, pal, [x, DOCK_H + 0.07, DOCK_Z - 1.6]);
      for (let k = 0; k < 6; k++) { const b = mdl(i % 2 ? "cbox" : "sack", i % 2 ? 1.0 : 1.0); b.position.set(x + ((k % 2) - 0.5) * 0.55, DOCK_H + 0.14 + Math.floor(k / 2) * (i % 2 ? 0.42 : 0.3), DOCK_Z - 1.6 + (hash(k + i * 6) - 0.5) * 0.3); b.rotation.y = hash(k * 7 + i) * 0.5; R.add(b); } }
    // the office booth on the right end, a window lit warm
    const ob = box(R, 4.5, 3.0, 4.0, new THREE.MeshStandardMaterial({ ...pbr("painted_plaster_wall", 2, 2), color: "#e8e0d0", roughness: 1 }), [W / 2 + 3.2, 1.5, DOCK_Z + 1]); void ob;
    box(R, 5.0, 0.18, 4.6, std("#5a6a7a"), [W / 2 + 3.2, 3.08, DOCK_Z + 1]); const win = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.0, 0.7), toneMapped: false })); win.position.set(W / 2 + 3.2, 1.75, DOCK_Z + 3.01); R.add(win);
    box(R, 0.9, 2.1, 0.05, std("#6a4a2a"), [W / 2 + 4.5, 1.05, DOCK_Z + 3.02]); }
  private yard() { const R = this.root;
    for (const [x, z] of [[-24, 4], [24, -6], [-8, 18], [14, 20]] as [number, number][]) { const l = mdl("streetlight"); l.position.set(x, 0, z); l.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; R.add(l); }
    // fence with a gate gap, trees beyond, a far row of warehouses (Jakarta) or hills (Bandung)
    const fence = std("#6a6e72", { metalness: 0.5, roughness: 0.5 }); for (let x = -40; x <= 40; x += 2.5) { if (x > 14 && x < 22) continue; box(R, 0.08, 2.2, 0.08, fence, [x, 1.1, 30]); } box(R, 54, 0.06, 0.06, fence, [-13, 2.1, 30]); box(R, 18, 0.06, 0.06, fence, [31, 2.1, 30]);
    for (let i = 0; i < 26; i++) { const x = -60 + i * 4.8 + hash(i) * 3, z = 36 + hash(i * 3) * 18; const n = this.o.city === "BANDUNG" ? ["banana", "coco", "poplar", "bush"][i % 4] : ["coco", "bush", "palm", "bushes"][i % 4]; const t = mdl(n, 0.8 + 0.4 * hash(i * 5)); t.position.set(x, 0, z); t.rotation.y = hash(i * 7) * 6; R.add(t); }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const t = mdl(i % 2 ? "coco" : "banana", 0.9 + 0.3 * hash(i + s * 9)); t.position.set(s * (32 + hash(i * 2) * 6), 0, -30 + i * 9); R.add(t); }
    if (this.o.city === "JAKARTA") for (let i = 0; i < 10; i++) { const b = mdl(i % 3 ? "building" : "building2", 0.7 + 0.5 * hash(i)); b.position.set(-90 + i * 20, 0, -120 - hash(i * 3) * 60); R.add(b); } }
  /** v2 (2026-11-29): everything stands on something. v1 had a canopy smaller than its poles, cups 0.3 m above a
   *  shrunken table, and a sachet board hanging in the air. Measured with glbbox: table.glb 1.42 x 0.82 x 2.78 native. */
  private warung() { const R = this.root, T = W_TABLE, wood = std("#8a6a4a", { roughness: 0.85 }), dark = std("#5a3e26", { roughness: 0.9 });
    // the long table (height 0.74), a bench along each side
    const tb = mdl("table", T.top / 0.4743); tb.position.set(T.x, 0, T.z); R.add(tb);
    for (const sx of [-1, 1]) { const bxx = T.x + sx * (T.hw + 0.32); box(R, 0.34, 0.06, T.hl * 2 - 0.1, wood, [bxx, W_BENCH_H - 0.03, T.z]);
      for (const lz of [-1, 1]) box(R, 0.28, W_BENCH_H - 0.06, 0.06, dark, [bxx, (W_BENCH_H - 0.06) / 2, T.z + lz * (T.hl - 0.25)]); }
    // cups, a kettle and a jar of sugar on the table top
    for (const [cx, cz] of [[0.3, -0.9], [0.15, -0.55]] as [number, number][]) { const c = mdl("cup"); c.position.set(T.x + cx, T.top, T.z + cz); c.rotation.y = cx * 4; R.add(c); }
    const kt = mdl("kettle", 0.9); kt.position.set(T.x + 0.25, T.top, T.z - 0.15); kt.rotation.y = 2.2; R.add(kt);
    // the canopy: striped tarp on a pole at each corner, a valance on every edge, all at height CH
    const [x0, x1, z0, z1] = W_CANOPY, CH = 2.45, cxm = (x0 + x1) / 2, czm = (z0 + z1) / 2;
    const awn = canvasTex(512, 64, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#f4f0e6" : "#2a7ac8"; g.fillRect(i * 32, 0, 32, 64); } });
    const tarp = new THREE.MeshStandardMaterial({ map: awn, roughness: 0.85, side: THREE.DoubleSide });
    const top = shad(new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.03, z1 - z0), tarp)); top.position.set(cxm, CH + 0.12, czm); R.add(top);
    const val = canvasTex(512, 64, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#f4f0e6" : "#2a7ac8"; g.fillRect(i * 32, 0, 32, 44); g.beginPath(); g.arc(i * 32 + 16, 44, 16, 0, Math.PI); g.fill(); } });
    const vm = new THREE.MeshStandardMaterial({ map: val, roughness: 0.85, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 });
    for (const [w, px, pz, ry] of [[z1 - z0, x0, czm, Math.PI / 2], [z1 - z0, x1, czm, Math.PI / 2], [x1 - x0, cxm, z0, 0], [x1 - x0, cxm, z1, 0]] as [number, number, number, number][]) {
      const v = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.28), vm); v.position.set(px, CH - 0.01, pz); v.rotation.y = ry; R.add(v); }
    for (const px of [x0, x1]) for (const pz of [z0, z1]) box(R, 0.07, CH + 0.12, 0.07, wood, [px, (CH + 0.12) / 2, pz]); // corner poles, ground to tarp
    for (const pz of [z0, z1]) box(R, x1 - x0, 0.06, 0.06, wood, [cxm, CH + 0.08, pz]); for (const px of [x0, x1]) box(R, 0.06, 0.06, z1 - z0, wood, [px, CH + 0.08, czm]); // frame
    // renceng: strips of coffee sachets hanging from the back beam (strings visible)
    const strip = (k: number) => canvasTex(32, 224, (g) => { const cols = ["#d82a2a", "#f2c230", "#2a6ab0", "#2a8a4a", "#8a3aa8", "#f27a1a"]; g.fillStyle = "#e8e4da"; g.fillRect(14, 0, 4, 224);
      for (let r = 0; r < 6; r++) { g.fillStyle = cols[(k * 2 + r) % 6]; g.fillRect(2, 10 + r * 35, 28, 31); g.fillStyle = "rgba(255,255,255,0.75)"; g.fillRect(6, 18 + r * 35, 20, 6); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(2, 10 + r * 35, 28, 3); } });
    for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.98), new THREE.MeshStandardMaterial({ map: strip(k), roughness: 0.4, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 }));
      m.position.set(x1 - 0.02, CH + 0.05 - 0.49, z0 + 0.6 + k * (z1 - z0 - 1.2) / 5); m.rotation.y = Math.PI / 2 + (hash(k) - 0.5) * 0.3; R.add(m); }
    // the stall (rombong) behind the table, its counter toward the benches; a bucket and a crate of bottles by it
    const st = mdl("stand", 1.0); st.position.set(...W_STALL); st.rotation.y = W_STALL_ROT; R.add(st);
    const bk = mdl("bucket"); bk.position.set(x1 + 0.35, 0, z0 + 0.3); R.add(bk);
    for (let k = 0; k < 3; k++) { const sc = mdl("scooter"); sc.position.set(x0 - 1.6 - k * 1.1, 0, z0 - 1.2); sc.rotation.y = 0.2 + k * 0.1; R.add(sc); }
    // a bulb hanging on its cord under the tarp (warm, off in daylight)
    box(R, 0.01, 0.3, 0.01, dark, [cxm + 0.2, CH - 0.03, T.z]); const bl = new THREE.PointLight("#ffd0a0", 3, 7, 1.6); bl.position.set(cxm + 0.2, CH - 0.25, T.z); R.add(bl); glow(R, "#fff0c8", 0.35, [cxm + 0.2, CH - 0.22, T.z], 0.8); }
}

// The angkot of "Petir di Lapangan", built in code (the project has no minibus model): a green cab-over microbus
// (Carry-style), right-hand drive, sliding side door on the LEFT (the kerb side in Indonesia), two long padded benches
// in the back facing each other, sliding windows, a route board, a sticker on the back glass. Local frame: front = -z,
// x to the right, y up, ground at y = 0. Everything that moves is set from the film each frame (pure functions of t).
import * as THREE from "three";
import { canvasTex, LiveTex } from "../ketindihan2/sets";
import { hash } from "../../lib/acting";
import { NOINK } from "../bridge/ink";
import { pbr } from "./models";

export type V3 = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
export const shad = <T extends THREE.Object3D>(o: T, cast = true) => { o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
export const box = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material | THREE.Material[], at: V3, r: V3 = [0, 0, 0]) => { const o = shad(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); o.position.set(...at); o.rotation.set(...r); p.add(o); return o; };
export const cyl = (p: THREE.Object3D, r0: number, r1: number, h: number, m: THREE.Material, at: V3, r: V3 = [0, 0, 0], n = 16) => { const o = shad(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n), m)); o.position.set(...at); o.rotation.set(...r); p.add(o); return o; };
const emit = (c: string, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });

// ---------------- dimensions (metres) ----------------
export const AW = 1.68, ZF = -2.15, ZB = 2.15, SILL = 0.42, FLOOR = 0.6, BELT = 1.28, WTOP = 2.12, ROOF = 2.3, WR = 0.31; // tall cabin: seated card heads sit inside the window band (v1 heads hit the frame)
export const AXF = -1.45, AXB = 1.35;
/** the side door gap (left side): z range */
export const DOOR: [number, number] = [-0.95, -0.05];
/** bench tops (seat surface) and where people sit: right bench (Udin), left bench (Dodi) */
export const SEAT_Y = 1.0;
export const SEAT_R = { x: 0.56, z0: -0.9, z1: 2.0 }, SEAT_L = { x: -0.56, z0: 0.08, z1: 2.0 };
export const DRIVER: V3 = [0.4, SEAT_Y, -1.42], FRONT_P: V3 = [-0.4, SEAT_Y, -1.42];

const paintT = (base: string, stripe: string) => canvasTex(1024, 256, (g) => { g.fillStyle = base; g.fillRect(0, 0, 1024, 256); g.fillStyle = stripe; g.fillRect(0, 150, 1024, 22); g.fillStyle = "#f4f2ea"; g.fillRect(0, 178, 1024, 8);
  g.font = "900 64px 'Arial Black', Arial"; g.fillStyle = "#f4f2ea"; g.strokeStyle = "#1a3a24"; g.lineWidth = 8; g.lineJoin = "round"; g.textAlign = "center";
  g.strokeText("05  TERMINAL - SUKAMAJU", 512, 112); g.fillText("05  TERMINAL - SUKAMAJU", 512, 112); g.font = "900 34px Arial"; g.fillStyle = "#1a2a1a"; g.fillText("B 1705 UD", 900, 236); });
const routeT = canvasTex(512, 96, (g) => { g.fillStyle = "#f4f2ea"; g.fillRect(0, 0, 512, 96); g.fillStyle = "#c81e28"; g.fillRect(0, 0, 96, 96); g.fillStyle = "#fff"; g.font = "900 64px 'Arial Black', Arial"; g.textAlign = "center"; g.fillText("05", 48, 72);
  g.fillStyle = "#14281a"; g.font = "900 46px 'Arial Black', Arial"; g.fillText("SUKAMAJU", 300, 66); });
const stickerT = canvasTex(512, 160, (g) => { g.clearRect(0, 0, 512, 160); g.font = "900 40px 'Arial Black', Arial"; g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = 7; g.strokeStyle = "#14100e";
  g.fillStyle = "#ffd23a"; g.strokeText("PULANG MALU,", 256, 62); g.fillText("PULANG MALU,", 256, 62); g.fillStyle = "#ffffff"; g.strokeText("NGGAK PULANG RINDU", 256, 120); g.fillText("NGGAK PULANG RINDU", 256, 120); });
const vinylT = canvasTex(256, 256, (g) => { g.fillStyle = "#6a1e22"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(0,0,0,0.45)"; g.lineWidth = 3; for (let x = 32; x < 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  g.strokeStyle = "rgba(255,200,190,0.18)"; g.lineWidth = 2; for (let x = 36; x < 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${0.04 * hash(i)})`; g.fillRect(hash(i * 3) * 256, hash(i * 7) * 256, 3, 3); } });
vinylT.wrapS = vinylT.wrapT = THREE.RepeatWrapping;
const tyreT = canvasTex(128, 32, (g) => { g.fillStyle = "#18181a"; g.fillRect(0, 0, 128, 32); g.fillStyle = "#0a0a0c"; for (let x = 0; x < 128; x += 8) { g.fillRect(x, 0, 4, 13); g.fillRect(x + 4, 19, 4, 13); } });
tyreT.wrapS = THREE.RepeatWrapping; tyreT.repeat.set(8, 1);

/** a sliding window slot: a fixed pane at the back half and a sliding pane that closes the front half */
type Slot = { side: number; z0: number; z1: number; slide: THREE.Mesh; fixed: THREE.Mesh };

export type AngkotOpts = { paint?: string; stripe?: string; interior?: boolean };
export class Angkot {
  g = new THREE.Group(); body = new THREE.Group(); wheels: THREE.Group[] = []; slots: Slot[] = []; door = new THREE.Group(); glassM: THREE.MeshPhysicalMaterial; wetTex = new LiveTex(512, 256); wetM: THREE.MeshBasicMaterial;
  head: THREE.MeshBasicMaterial[] = []; cabLight: THREE.PointLight; paintM: THREE.MeshPhysicalMaterial; wetPanes: THREE.Mesh[] = [];
  constructor(o: AngkotOpts = {}) {
    this.g.add(this.body);
    this.paintM = new THREE.MeshPhysicalMaterial({ color: o.paint ?? "#2e9e5a", roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });
    this.glassM = new THREE.MeshPhysicalMaterial({ color: "#c0d4dc", roughness: 0.03, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
    this.wetM = new THREE.MeshBasicMaterial({ map: this.wetTex.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, opacity: 1 });
    this.cabLight = new THREE.PointLight("#ffe8cc", 0, 4, 2); this.cabLight.position.set(0, 1.75, 0.6); this.body.add(this.cabLight);
    this.shell(o); this.windows(); this.front(); this.rear(); this.wheelsBuild(); if (o.interior !== false) this.interior();
    this.wet(0, 0, 0);
  }
  private shell(o: AngkotOpts) { const B = this.body, P = this.paintM, side = new THREE.MeshPhysicalMaterial({ map: paintT(o.paint ?? "#2e9e5a", o.stripe ?? "#f2c230"), roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 });
    const dark = std("#1a1c1e", { roughness: 0.6 }), L = ZB - ZF, cz = (ZF + ZB) / 2;
    // lower body sides (below the belt) with the painted route + stripe; the left side leaves the door gap
    for (const s of [-1, 1]) { const x = s * (AW / 2);
      if (s > 0) { const p = box(B, 0.05, BELT - SILL, L, [P, P, P, P, side, side], [x, (BELT + SILL) / 2, cz]); p.rotation.y = 0; const f = new THREE.Mesh(new THREE.PlaneGeometry(L, BELT - SILL), side); f.position.set(x + 0.027, (BELT + SILL) / 2, cz); f.rotation.y = Math.PI / 2; B.add(f); }
      else { for (const [a, b] of [[ZF, DOOR[0]], [DOOR[1], ZB]] as [number, number][]) { box(B, 0.05, BELT - SILL, b - a, P, [x, (BELT + SILL) / 2, (a + b) / 2]); }
        const f = new THREE.Mesh(new THREE.PlaneGeometry(ZB - DOOR[1], BELT - SILL), side); f.position.set(x - 0.027, (BELT + SILL) / 2, (DOOR[1] + ZB) / 2); f.rotation.y = -Math.PI / 2;
        const uv = f.geometry.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setX(i, 0.08 + 0.62 * uv.getX(i)); B.add(f); }
      box(B, 0.06, 0.06, L + 0.02, dark, [x, SILL - 0.02, cz]); // rocker trim
      box(B, 0.05, 0.08, L, P, [x, WTOP + 0.04, cz]); // above the windows
      // wheel arches (dark)
      for (const z of [AXF, AXB]) { const a = shad(new THREE.Mesh(new THREE.CylinderGeometry(WR + 0.07, WR + 0.07, 0.08, 24, 1, false, Math.PI * 0.5, Math.PI), std("#141416", { side: THREE.DoubleSide }))); a.rotation.z = Math.PI / 2; a.position.set(x + s * 0.005, WR + 0.03, z); B.add(a); } }
    // the floor pan, the roof, a roof rack, the gutter line
    box(B, AW - 0.04, 0.08, L, dark, [0, SILL, cz]);
    const roof = box(B, AW + 0.02, 0.14, L + 0.02, P, [0, ROOF - 0.07, cz]); void roof;
    for (const s of [-1, 1]) box(B, 0.03, 0.03, L - 0.6, std("#b8bcc2", { metalness: 0.8, roughness: 0.3 }), [s * 0.66, ROOF + 0.06, cz + 0.1]);
    for (let i = 0; i < 4; i++) box(B, 1.34, 0.025, 0.03, std("#b8bcc2", { metalness: 0.8, roughness: 0.3 }), [0, ROOF + 0.06, -1.1 + i * 0.8]);
    for (let i = 0; i < 4; i++) cyl(B, 0.012, 0.012, 0.06, std("#b8bcc2", { metalness: 0.8, roughness: 0.3 }), [0.66, ROOF + 0.03, -1.1 + i * 0.8]);
    // the sliding door (left): a panel + window, its rail; door.position.z slides it back
    const dw = DOOR[1] - DOOR[0], dz = (DOOR[0] + DOOR[1]) / 2; this.door.position.set(-AW / 2 - 0.035, 0, dz); B.add(this.door);
    box(this.door, 0.05, BELT - SILL - 0.02, dw, P, [0, (BELT + SILL) / 2, 0]); box(this.door, 0.06, 0.05, dw, dark, [0, BELT, 0]); box(this.door, 0.06, 0.05, dw, dark, [0, WTOP, 0]);
    box(this.door, 0.06, WTOP - BELT, 0.05, dark, [0, (WTOP + BELT) / 2, -dw / 2 + 0.025]); box(this.door, 0.06, WTOP - BELT, 0.05, dark, [0, (WTOP + BELT) / 2, dw / 2 - 0.025]);
    const dg = new THREE.Mesh(new THREE.PlaneGeometry(dw - 0.08, WTOP - BELT - 0.06), this.glassM); dg.rotation.y = Math.PI / 2; dg.position.set(0, (WTOP + BELT) / 2, 0); dg.renderOrder = 4; this.door.add(dg);
    const dwm = new THREE.Mesh(dg.geometry, this.wetM); dwm.rotation.y = -Math.PI / 2; dwm.position.set(-0.004, (WTOP + BELT) / 2, 0); dwm.renderOrder = 5; dwm.layers.set(NOINK); this.door.add(dwm); this.wetPanes.push(dwm);
    box(this.door, 0.03, 0.04, 0.18, std("#d8dade", { metalness: 0.9, roughness: 0.2 }), [-0.04, 1.05, dw / 2 - 0.16]);
    box(B, 0.03, 0.03, ZB - DOOR[1], std("#3a3a3e", { metalness: 0.6 }), [-AW / 2 - 0.02, BELT - 0.04, (DOOR[1] + ZB) / 2]); // door rail, behind the gap only
  }
  /** pillar + slots; each window slot has two panes (fixed back half, sliding front half) */
  private windows() { const B = this.body, dark = std("#141416", { roughness: 0.5 });
    const right: [number, number][] = [[-2.0, -1.2], [-1.12, -0.12], [-0.04, 0.96], [1.04, 2.0]], left: [number, number][] = [[-2.0, -1.2], [0.03, 1.0], [1.06, 2.0]];
    const pill = (x: number, z: number) => box(B, 0.06, WTOP - BELT, 0.07, this.paintM, [x, (WTOP + BELT) / 2, z]);
    for (const [s, list] of [[1, right], [-1, left]] as [number, [number, number][]][]) { const x = s * (AW / 2);
      box(B, 0.06, 0.04, ZB - ZF - 0.1, dark, [x, WTOP, 0]);
      if (s > 0) box(B, 0.06, 0.04, ZB - ZF - 0.1, dark, [x, BELT, 0]); else for (const [a, b] of [[ZF + 0.05, DOOR[0]], [DOOR[1], ZB - 0.05]] as [number, number][]) box(B, 0.06, 0.04, b - a, dark, [x, BELT, (a + b) / 2]); // no bar across the doorway
      const zs = new Set<number>(); list.forEach(([a, b]) => { zs.add(a - 0.04); zs.add(b + 0.04); }); zs.forEach((z) => { if (s < 0 && z > DOOR[0] - 0.1 && z < DOOR[1] + 0.06) return; pill(x, z); }); if (s < 0) { pill(x, DOOR[0] - 0.08); pill(x, DOOR[1] + 0.05); pill(x, -1.16); }
      for (const [a, b] of list) { const h = WTOP - BELT - 0.06, m = (a + b) / 2, half = (b - a) / 2;
        const mk = (z: number, off: number) => { const g = new THREE.Mesh(new THREE.PlaneGeometry(half + 0.03, h), this.glassM); g.rotation.y = Math.PI / 2; g.position.set(x + s * off, (WTOP + BELT) / 2, z); g.renderOrder = 4; B.add(g);
          const w = new THREE.Mesh(g.geometry, this.wetM); w.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; w.position.set(x + s * (off + 0.004), (WTOP + BELT) / 2, z); w.renderOrder = 5; w.layers.set(NOINK); B.add(w); this.wetPanes.push(w); g.userData.wet = w; return g; };
        const fixed = mk(m + half / 2, 0.0), slide = mk(m - half / 2, -0.012); const fr = box(B, 0.03, h, 0.03, dark, [x - s * 0.012, (WTOP + BELT) / 2, m - 0.015]); void fr;
        this.slots.push({ side: s, z0: a, z1: b, slide, fixed }); } }
    // windscreen (raked) + its wet overlay, rear glass
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(AW - 0.14, WTOP - BELT + 0.04), this.glassM); ws.position.set(0, (WTOP + BELT) / 2 + 0.02, ZF + 0.12); ws.rotation.x = -0.14; ws.renderOrder = 4; B.add(ws);
    const wsw = new THREE.Mesh(ws.geometry, this.wetM); wsw.position.copy(ws.position).add(V(0, 0, -0.006)); wsw.rotation.set(-0.14, Math.PI, 0); wsw.renderOrder = 5; wsw.layers.set(NOINK); B.add(wsw); this.wetPanes.push(wsw);
  }
  /** open01 per slot (0 = closed, 1 = the sliding pane pushed back over the fixed one); `which` filters slots by index */
  setWin(open: number | ((i: number, s: Slot) => number)) { this.slots.forEach((S, i) => { const k = typeof open === "number" ? open : open(i, S), half = (S.z1 - S.z0) / 2, m = (S.z0 + S.z1) / 2;
    S.slide.position.z = m - half / 2 + k * half * 0.92; (S.slide.userData.wet as THREE.Mesh).position.z = S.slide.position.z; }); }
  /** the side door: 0 closed, 1 slid fully back */
  setDoor(k: number) { const dz = (DOOR[0] + DOOR[1]) / 2; this.door.position.z = dz + k * (DOOR[1] - DOOR[0] + 0.05); this.door.position.x = -AW / 2 - 0.035 - 0.07 * Math.min(1, k * 6); }
  private front() { const B = this.body, P = this.paintM, chrome = new THREE.MeshStandardMaterial({ color: "#e4e6ea", roughness: 0.15, metalness: 1 }), dark = std("#16161a", { roughness: 0.5 });
    box(B, AW, BELT - SILL, 0.06, P, [0, (BELT + SILL) / 2, ZF + 0.03]);
    box(B, AW - 0.04, 0.12, 0.08, P, [0, WTOP + 0.06, ZF + 0.18], [-0.14, 0, 0]);
    for (const s of [-1, 1]) box(B, 0.07, WTOP - BELT + 0.06, 0.07, P, [s * (AW / 2 - 0.035), (WTOP + BELT) / 2 + 0.02, ZF + 0.12], [-0.14, 0, 0]);
    box(B, 0.9, 0.24, 0.02, std("#202226", { roughness: 0.4, metalness: 0.4 }), [0, 0.86, ZF - 0.005]); for (let i = 0; i < 4; i++) box(B, 0.86, 0.02, 0.02, chrome, [0, 0.77 + i * 0.06, ZF - 0.015]);
    box(B, AW + 0.06, 0.14, 0.12, std("#2a2a2e", { roughness: 0.5 }), [0, 0.52, ZF - 0.04]);
    for (const s of [-1, 1]) { const hm = emit("#fff6e0", 0.25); this.head.push(hm); box(B, 0.24, 0.16, 0.03, hm, [s * 0.6, 0.88, ZF - 0.01]); box(B, 0.28, 0.2, 0.025, chrome, [s * 0.6, 0.88, ZF + 0.002]); box(B, 0.1, 0.06, 0.03, emit("#ffa020", 0.6), [s * 0.6, 0.73, ZF - 0.01]);
      // mirrors on stalks
      cyl(B, 0.012, 0.012, 0.26, dark, [s * (AW / 2 + 0.1), 1.35, ZF + 0.2], [0, 0, s * 1.1]); box(B, 0.04, 0.2, 0.14, dark, [s * (AW / 2 + 0.2), 1.42, ZF + 0.2], [0, s * 0.3, 0]); }
    // route board above the windscreen (inside the glass) + a little roof sign
    const rb = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.17), new THREE.MeshStandardMaterial({ map: routeT, roughness: 0.6 })); rb.position.set(0, WTOP - 0.07, ZF + 0.2); rb.rotation.set(-0.14, Math.PI, 0); B.add(rb);
    const rb2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.17), new THREE.MeshStandardMaterial({ map: routeT, roughness: 0.6 })); rb2.position.set(0, WTOP - 0.07, ZF + 0.22); rb2.rotation.set(0.14, 0, 0); B.add(rb2);
    // the wipers
    for (const s of [-1, 1]) box(B, 0.5, 0.015, 0.02, dark, [s * 0.32, BELT + 0.05, ZF + 0.07], [-0.14, 0, s * 0.3]);
  }
  private rear() { const B = this.body, P = this.paintM, dark = std("#16161a", { roughness: 0.5 });
    box(B, AW, BELT - SILL, 0.05, P, [0, (BELT + SILL) / 2, ZB - 0.025]); box(B, AW, 0.1, 0.05, P, [0, WTOP + 0.03, ZB - 0.025]);
    for (const s of [-1, 1]) box(B, 0.12, WTOP - BELT, 0.05, P, [s * (AW / 2 - 0.06), (WTOP + BELT) / 2, ZB - 0.025]);
    const rg = new THREE.Mesh(new THREE.PlaneGeometry(AW - 0.24, WTOP - BELT - 0.04), this.glassM); rg.position.set(0, (WTOP + BELT) / 2, ZB - 0.02); rg.renderOrder = 4; B.add(rg);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.34), new THREE.MeshBasicMaterial({ map: stickerT, transparent: true, toneMapped: true })); st.position.set(0, WTOP - 0.24, ZB + 0.004); B.add(st);
    for (const s of [-1, 1]) { box(B, 0.12, 0.2, 0.03, emit("#ff2a1a", 0.45), [s * 0.7, 0.86, ZB + 0.01]); box(B, 0.12, 0.08, 0.03, emit("#ffa020", 0.5), [s * 0.7, 0.71, ZB + 0.01]); }
    box(B, AW + 0.04, 0.12, 0.1, std("#2a2a2e"), [0, 0.52, ZB + 0.04]); box(B, 0.5, 0.06, 0.25, dark, [0, 0.45, ZB + 0.12]); // bumper + step
  }
  private wheelsBuild() { const tyre = std("#1a1a1c", { roughness: 0.85, map: tyreT }), rim = std("#c8cacc", { metalness: 0.7, roughness: 0.3 });
    for (const z of [AXF, AXB]) for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.72, WR, z);
      const t = shad(new THREE.Mesh(new THREE.CylinderGeometry(WR, WR, 0.19, 28), tyre)); t.rotation.z = Math.PI / 2; w.add(t);
      const h = shad(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 18), rim)); h.rotation.z = Math.PI / 2; w.add(h);
      for (let k = 0; k < 4; k++) { const n = shad(new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.03, 0.03), std("#7a7c80", { metalness: 0.6 }))); n.position.set(0, Math.cos(k * 1.57) * 0.1, Math.sin(k * 1.57) * 0.1); w.add(n); }
      this.g.add(w); this.wheels.push(w); } }
  private interior() { const B = this.body, vinyl = new THREE.MeshStandardMaterial({ map: vinylT, roughness: 0.45 }), lin = std("#d8d0c0", { roughness: 0.9 }), trim = std("#c8bca4", { roughness: 0.85 });
    const floor = new THREE.MeshStandardMaterial({ ...pbr("dirty_carpet", 2, 4), color: "#5a5a5a", roughness: 0.95 }); box(B, AW - 0.1, 0.04, ZB - ZF - 0.1, floor, [0, FLOOR - 0.02, 0]);
    box(B, AW - 0.08, 0.02, ZB - ZF - 0.08, lin, [0, ROOF - 0.15, 0]); // headliner
    // inner side trim; on the left it stops at the door gap (v2 note: a beige panel blocked the doorway)
    box(B, 0.02, BELT - FLOOR, ZB - ZF - 0.2, trim, [AW / 2 - 0.04, (BELT + FLOOR) / 2, 0.05]);
    for (const [a, b] of [[ZF + 0.1, DOOR[0] - 0.02], [DOOR[1] + 0.02, ZB - 0.1]] as [number, number][]) box(B, 0.02, BELT - FLOOR, b - a, trim, [-(AW / 2 - 0.04), (BELT + FLOOR) / 2, (a + b) / 2]);
    // the two long benches: base box + cushion + backrest (against the side wall)
    for (const [S, s] of [[SEAT_R, 1], [SEAT_L, -1]] as [typeof SEAT_R, number][]) { const L = S.z1 - S.z0, cz = (S.z0 + S.z1) / 2, sx = S.x + s * 0.02;
      box(B, 0.38, SEAT_Y - 0.1 - FLOOR, L, std("#3a3a3e"), [sx, (SEAT_Y - 0.1 + FLOOR) / 2, cz]);
      const cu = box(B, 0.4, 0.1, L, vinyl, [sx, SEAT_Y - 0.05, cz]); void cu; box(B, 0.08, 0.46, L, vinyl, [s * (AW / 2 - 0.1), SEAT_Y + 0.26, cz], [0, 0, -s * 0.08]); }
    // the front seats and the cockpit: dashboard, steering wheel, a hanging charm, plastic flowers
    for (const p of [DRIVER, FRONT_P]) { box(B, 0.46, 0.1, 0.44, vinyl, [p[0], SEAT_Y - 0.05, p[2]]); box(B, 0.46, 0.6, 0.08, vinyl, [p[0], SEAT_Y + 0.3, p[2] + 0.26], [0.12, 0, 0]); box(B, 0.4, SEAT_Y - 0.1 - FLOOR, 0.4, std("#2a2a2e"), [p[0], (SEAT_Y - 0.1 + FLOOR) / 2, p[2]]); }
    box(B, AW - 0.1, 0.22, 0.3, std("#2a2624", { roughness: 0.6 }), [0, BELT - 0.08, ZF + 0.28]);
    const sw = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 8, 28), std("#141414", { roughness: 0.5 })); sw.position.set(DRIVER[0], 1.38, ZF + 0.52); sw.rotation.x = -0.9; shad(sw); B.add(sw);
    cyl(B, 0.025, 0.025, 0.3, std("#141414"), [DRIVER[0], 1.3, ZF + 0.42], [-0.9 + Math.PI / 2, 0, 0]);
    const fl = new THREE.Group(); fl.position.set(-0.5, BELT + 0.05, ZF + 0.3); B.add(fl); for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), std(["#e83a6a", "#f2c230", "#e85a2a", "#c83aa8", "#f4f2ea"][i], { roughness: 0.6 })); f.position.set((hash(i) - 0.5) * 0.14, 0.04 + 0.06 * hash(i * 3), (hash(i * 5) - 0.5) * 0.08); fl.add(f); }
    const ch = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), std("#e8c040", { metalness: 0.6, roughness: 0.3 })); ch.position.set(0, WTOP - 0.22, ZF + 0.36); B.add(ch); this.charm = ch;
    // the grab rail along the ceiling (nobody holds it in a storm)
    for (const s of [-1, 1]) cyl(B, 0.014, 0.014, ZB - ZF - 1.6, std("#c8cacc", { metalness: 0.8, roughness: 0.3 }), [s * 0.4, ROOF - 0.22, 0.6], [Math.PI / 2, 0, 0], 10);
  }
  charm?: THREE.Mesh;
  /** rain drops running on the glass (rain 0..1), condensation (fog 0..1); t drives the drops */
  wet(t: number, rain: number, fog: number) { const key = `${Math.round(t * 30)}_${rain.toFixed(2)}_${fog.toFixed(2)}`; const on = rain > 0.01 || fog > 0.01; this.wetPanes.forEach((p) => (p.visible = on));
    if (!on) return; this.wetTex.draw(key, (g, w, h) => { g.clearRect(0, 0, w, h); if (fog > 0) { g.fillStyle = `rgba(235,240,240,${0.55 * fog})`; g.fillRect(0, 0, w, h); }
      for (let i = 0; i < Math.round(160 * rain); i++) { const x = hash(i * 1.7) * w, sp = 40 + 160 * hash(i * 3.3), y = ((hash(i * 5.1) * h + t * sp) % (h + 40)) - 20, r = 2 + 4 * hash(i * 7.9);
        g.fillStyle = `rgba(220,235,245,${0.5 + 0.3 * hash(i)})`; g.beginPath(); g.ellipse(x, y, r * 0.8, r, 0, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(x - r * 0.3, y - r * 0.5, r * 0.35, r * 0.35);
        if (hash(i * 11) > 0.6) { g.strokeStyle = "rgba(220,235,245,0.35)"; g.lineWidth = r * 0.6; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + 2 * Math.sin(i), y - r - sp * 0.25); g.stroke(); } } }); }
  /** roll the wheels by distance d (metres) */
  roll(d: number, steer = 0) { this.wheels.forEach((w, i) => { w.rotation.set(0, 0, 0); if (i < 2) w.rotation.y = steer; (w.children[0].parent as THREE.Group).rotateX(-d / WR); }); }
  lights(on: boolean) { this.head.forEach((m) => m.color.set(on ? "#fff6e0" : "#6a6658")); }
  /** body rock (crammed people, wind): roll + pitch in radians */
  rock(r: number, p = 0) { this.body.rotation.set(p, 0, r); }
  /** a point in the angkot frame in world space */
  w(p: V3) { this.g.updateMatrixWorld(); return this.g.localToWorld(V(...p)); }
}

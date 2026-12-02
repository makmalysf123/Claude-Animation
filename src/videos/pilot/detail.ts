// Fine detail for the cabin and the cockpit of "Pilot Tukang Banting" (called from ruang.ts).
import * as THREE from "three";
import { canvasTex } from "../ketindihan2/sets";
import { hash } from "../../lib/acting";
import { mdl } from "./models";

type V3 = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
const box = (w: number, h: number, d: number, m: THREE.Material, p: V3, shadow = false) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(...p); o.castShadow = shadow; o.receiveShadow = true; return o; };
const lit = (t: THREE.Texture, k = 1) => new THREE.MeshStandardMaterial({ map: t, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: k, roughness: 0.3 });
/** instanced small parts: one mesh for many copies */
const many = (geo: THREE.BufferGeometry, m: THREE.Material, list: { p: THREE.Vector3; r?: THREE.Euler; s?: THREE.Vector3; c?: string }[]) => {
  const im = new THREE.InstancedMesh(geo, m, list.length), m4 = new THREE.Matrix4();
  list.forEach((o, i) => { im.setMatrixAt(i, m4.compose(o.p, new THREE.Quaternion().setFromEuler(o.r ?? new THREE.Euler()), o.s ?? V(1, 1, 1))); if (o.c) im.setColorAt(i, new THREE.Color(o.c)); }); return im; };

// ---------------- cabin ----------------
const ifeT = (k: number) => canvasTex(128, 80, (g) => { g.fillStyle = "#05070a"; g.fillRect(0, 0, 128, 80);
  if (k === 0) { g.fillStyle = "#1a4a8a"; g.fillRect(4, 4, 120, 72); g.fillStyle = "#3a8a4a"; g.beginPath(); g.ellipse(40, 46, 30, 18, 0.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(96, 30, 22, 12, -0.2, 0, 7); g.fill(); g.strokeStyle = "#ffffff"; g.setLineDash([4, 3]); g.lineWidth = 2; g.beginPath(); g.moveTo(30, 50); g.quadraticCurveTo(70, 10, 100, 32); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(96, 28); g.lineTo(104, 33); g.lineTo(95, 36); g.fill(); }
  else if (k === 1) { const gr = g.createLinearGradient(0, 0, 0, 80); gr.addColorStop(0, "#f0a050"); gr.addColorStop(1, "#6a2a5a"); g.fillStyle = gr; g.fillRect(4, 4, 120, 72); g.fillStyle = "#1a1220"; g.beginPath(); g.arc(64, 70, 30, Math.PI, 0); g.fill(); }
  else { g.fillStyle = "#e8eef4"; g.fillRect(4, 4, 120, 72); g.fillStyle = "#2a5ac8"; for (let i = 0; i < 3; i++) g.fillRect(12 + i * 38, 14, 30, 22); g.fillStyle = "#8a96a8"; for (let i = 0; i < 3; i++) g.fillRect(12 + i * 38, 44, 30, 22); } });
const exitT = canvasTex(128, 48, (g) => { g.fillStyle = "#1f9a3a"; g.fillRect(0, 0, 128, 48); g.fillStyle = "#fff"; g.font = "bold 30px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("EXIT", 64, 26); });
const beltT = canvasTex(64, 32, (g) => { g.fillStyle = "#20222a"; g.fillRect(0, 0, 64, 32); g.fillStyle = "#ffe8a0"; g.beginPath(); g.arc(20, 16, 6, 0, 7); g.fill(); g.fillRect(28, 12, 24, 8); });
const magT = canvasTex(64, 64, (g) => { g.fillStyle = "#f4f2ec"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#c82a30"; g.fillRect(0, 0, 64, 20); g.fillStyle = "#2a5ac8"; g.fillRect(6, 28, 52, 22); });
export const cabinDetail = (g: THREE.Group, rows: number, rowZ: (i: number) => number, seatX: number[], z0: number, z1: number) => {
  const scrM = [0, 1, 2].map((k) => lit(ifeT(k), 0.9)), frame = std("#18191c", { roughness: 0.4 }), pocket = std("#2a2d36", { roughness: 0.9 });
  for (let i = 0; i < rows; i++) for (const [j, x] of seatX.entries()) { const zb = rowZ(i) + 0.575; // the back shell is at rowZ + 0.558..0.565
    g.add(box(0.24, 0.16, 0.02, frame, [x, 0.9, zb])); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.13), scrM[(i * 3 + j) % 3]); s.position.set(x, 0.9, zb + 0.011); g.add(s); // seat-back screen
    g.add(box(0.36, 0.2, 0.025, pocket, [x, 0.5, zb])); if (hash(i * 7 + j) > 0.4) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.07), new THREE.MeshStandardMaterial({ map: magT, roughness: 0.8 })); m.position.set(x - 0.06 + 0.12 * hash(i + j), 0.61, zb + 0.014); g.add(m); } // pocket + magazine
    g.add(box(0.06, 0.02, 0.012, std("#5a5e66"), [x, 0.78, zb + 0.016])); } // tray latch
  // passenger service units: seatbelt sign + two reading lights per row, both sides
  const beltM = lit(beltT, 1.1), rl = std("#fff6dc", { emissive: "#fff2d0", emissiveIntensity: 0.9 }), rlOff = std("#8a8e96");
  for (let i = 0; i < rows; i++) for (const s of [-1, 1]) { const z = rowZ(i) + 0.18, p = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.04), beltM); p.rotation.x = Math.PI / 2; p.position.set(s * 1.1, 1.758, z); g.add(p);
    for (const k of [0, 1]) { const on = hash(i * 5 + k + s) > 0.7; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 12), on ? rl : rlOff); c.position.set(s * (1.22 + k * 0.12), 1.758, z + 0.1); g.add(c); } }
  // drop-down monitors over the aisle every four rows, facing forward (toward the camera at the front)
  const monT = ifeT(0), mon = lit(monT, 0.8);
  for (let i = 2; i < rows; i += 4) { g.add(box(0.36, 0.22, 0.03, frame, [0, 2.02, rowZ(i)])); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.19), mon); s.position.set(0, 2.02, rowZ(i) - 0.016); s.rotation.y = Math.PI; g.add(s); g.add(box(0.03, 0.12, 0.03, frame, [0, 2.17, rowZ(i)])); }
  // exit signs at the over-wing rows and the rear, aisle floor path lights
  const ex = lit(exitT, 1.4); for (const z of [rowZ(5) + 0.4, rowZ(rows) + 0.2]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.1), ex); s.position.set(0, 2.16, z); s.rotation.y = Math.PI; g.add(s); }
  const pl = std("#fff0d0", { emissive: "#ffe0a0", emissiveIntensity: 1.2 }); g.add(many(new THREE.BoxGeometry(0.03, 0.006, 0.08), pl, Array.from({ length: Math.floor((z1 - z0) / 0.8) * 2 }, (_, k) => ({ p: V((k % 2 ? 1 : -1) * 0.24, 0.05, z0 + 0.4 + Math.floor(k / 2) * 0.8) }))));
};

// ---------------- cockpit ----------------
const fcuT = canvasTex(512, 40, (g) => { g.fillStyle = "#14161a"; g.fillRect(0, 0, 512, 40); g.fillStyle = "#ffb040"; g.font = "bold 22px monospace"; [["SPD", "140"], ["HDG", "090"], ["ALT", "3000"], ["V/S", "-700"]].forEach(([a, b], i) => { g.fillStyle = "#8a8e96"; g.fillText(a, 10 + i * 128, 16); g.fillStyle = "#ffb040"; g.fillText(b, 40 + i * 128, 34); }); });
const mcduT = canvasTex(128, 128, (g) => { g.fillStyle = "#05070a"; g.fillRect(0, 0, 128, 128); g.font = "11px monospace"; ["  PERF APPR", "QNH   1008", "TEMP   24", "MAG WIND", " 270/12", "VAPP  138", "LDG CONF", "  FULL"].forEach((s, i) => { g.fillStyle = i % 2 ? "#3aff6a" : "#ffffff"; g.fillText(s, 6, 16 + i * 14); }); g.fillStyle = "#4a4e58"; for (let i = 0; i < 6; i++) g.fillRect(2, 14 + i * 18, 3, 8); });
const radioT = canvasTex(256, 64, (g) => { g.fillStyle = "#2a2d34"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#ffb040"; g.font = "bold 18px monospace"; g.fillText("118.700", 14, 26); g.fillText("121.500", 140, 26); g.fillStyle = "#c8ccd4"; for (let i = 0; i < 8; i++) { g.fillRect(12 + i * 30, 40, 22, 14); } });
const cbT = canvasTex(256, 256, (g) => { g.fillStyle = "#3a3d44"; g.fillRect(0, 0, 256, 256); for (let y = 10; y < 256; y += 18) for (let x = 10; x < 256; x += 16) { g.fillStyle = "#16171a"; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = "#c8ccd4"; g.fillRect(x - 4, y + 6, 8, 2); } });
export const cockpitDetail = (g: THREE.Group, ov: THREE.Group, pilotX: number[]) => {
  const dk = std("#1a1b1f", { roughness: 0.5 }), mid = std("#5a5e68", { roughness: 0.6 }), metal = std("#9aa0a8", { roughness: 0.35, metalness: 0.6 });
  // overhead: rows of toggle switches and lit push-buttons on the underside of the overhead group (local y < 0)
  const sw: { p: THREE.Vector3; r?: THREE.Euler }[] = [], pb: { p: THREE.Vector3; c: string }[] = [];
  for (let x = -0.5; x <= 0.5; x += 0.055) for (let z = -0.48; z <= 0.48; z += 0.1) { const h = hash(x * 31 + z * 17); if (h < 0.35) continue; if (h < 0.7) sw.push({ p: V(x, -0.06, z), r: new THREE.Euler(h > 0.5 ? 0.4 : -0.4, 0, 0) }); else pb.push({ p: V(x, -0.045, z), c: h > 0.93 ? "#ffb030" : h > 0.86 ? "#3aff6a" : h > 0.8 ? "#e8f0ff" : "#2a2c32" }); }
  ov.add(many(new THREE.CylinderGeometry(0.004, 0.004, 0.04, 6), metal, sw));
  const pbm = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.6, roughness: 0.4 }); const pbi = many(new THREE.BoxGeometry(0.03, 0.012, 0.022), pbm, pb); ov.add(pbi);
  // glare shield readout strip + knobs
  const fcu = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.085), lit(fcuT, 1)); fcu.position.set(0, 1.183, -0.875); fcu.rotation.x = -0.15; g.add(fcu);
  g.add(many(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 12).rotateX(Math.PI / 2), metal, [-0.42, -0.14, 0.14, 0.42].map((x) => ({ p: V(x, 1.135, -0.87) }))));
  // main panel extras: gear lever, standby instruments, small knobs under the screens
  g.add(box(0.05, 0.14, 0.05, mid, [0.24, 0.95, -0.94])); const gw = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 16).rotateZ(Math.PI / 2), std("#e8e8ea")); gw.position.set(0.24, 1.02, -0.92); g.add(gw);
  for (const x of [-0.12, 0.0, 0.12]) { const c = new THREE.Mesh(new THREE.CircleGeometry(0.035, 20), lit(mcduT, 0.6)); c.position.set(x, 0.98, -0.955); c.rotation.x = -0.28; g.add(c); }
  // pedestal top: two MCDU screens, radio panels, thrust-lever quadrant is the model; flap + speedbrake handles
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.12), lit(mcduT, 0.9)); m.position.set(s * 0.13, 0.75, -0.95); m.rotation.x = -0.9; g.add(m); g.add(box(0.2, 0.025, 0.2, dk, [s * 0.13, 0.735, -0.93])); }
  for (let k = 0; k < 2; k++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.1), lit(radioT, 0.7)); r.rotation.x = -Math.PI / 2; r.position.set(0, 0.705, -0.32 + k * 0.13); g.add(r); }
  g.add(box(0.02, 0.1, 0.02, metal, [0.2, 0.78, -0.6])); g.add(box(0.06, 0.03, 0.03, std("#e8e8ea"), [0.2, 0.84, -0.6])); g.add(box(0.02, 0.08, 0.02, metal, [-0.2, 0.77, -0.62])); g.add(box(0.05, 0.03, 0.03, std("#1a1a1a"), [-0.2, 0.82, -0.62]));
  // rudder pedals, tillers, cup holders with coffee, headsets on hooks, oxygen mask boxes
  for (const x of pilotX) { for (const d of [-0.11, 0.11]) { const p = box(0.07, 0.2, 0.03, dk, [x + d, 0.18, -0.78]); p.rotation.x = -0.4; g.add(p); }
    const s = Math.sign(x); const til = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 20), dk); til.rotation.x = -Math.PI / 2; til.position.set(s * 1.08, 0.64, -0.55); g.add(til);
    const cup = mdl("coffee", 0.8); cup.position.set(s * 1.18, 0.62, 0.15); g.add(cup); g.add(box(0.1, 0.02, 0.1, mid, [s * 1.18, 0.615, 0.15]));
    const hs = new THREE.Group(); hs.position.set(s * 1.3, 1.35, 0.35); const band = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.008, 6, 16, Math.PI), dk); hs.add(band); for (const e of [-0.08, 0.08]) { const ec = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 14).rotateZ(Math.PI / 2), dk); ec.position.set(e, -0.01, 0); hs.add(ec); } hs.rotation.y = Math.PI / 2; g.add(hs);
    g.add(box(0.14, 0.1, 0.12, std("#c8ccd2"), [s * 1.12, 0.66, 0.2])); }
  // back wall: circuit breaker panels either side of the door, an extinguisher, the door keypad
  for (const s of [-1, 1]) { const cb = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.8), new THREE.MeshStandardMaterial({ map: cbT, roughness: 0.6 })); cb.position.set(s * 0.85, 1.2, 1.3); cb.rotation.y = Math.PI; g.add(cb); }
  const ext = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 14), std("#c81e1e", { roughness: 0.4 })); ext.position.set(-0.55, 0.3, 1.24); g.add(ext); g.add(box(0.09, 0.12, 0.02, dk, [0.32, 1.1, 1.29]));
  // sun visors folded up at the top of the windscreen
  for (const x of [-0.42, 0.42]) { const v = box(0.4, 0.004, 0.2, new THREE.MeshStandardMaterial({ color: "#2a3a2a", transparent: true, opacity: 0.6, roughness: 0.2 }), [x, 1.62, -0.6]); v.rotation.x = 0.5; g.add(v); }
};

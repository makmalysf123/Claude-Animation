// The mechanism shots: a truck brake drum, scaled up and cut open in a dark studio. The drum turns (its scratched inner
// face and the hub bolts move), two brake shoes inside press out against it; friction -> sparks -> heat (the iron goes
// dull red, then orange, heat shimmer rises); at the end the hot drum swells away from the shoes (brake fade) and the
// lining goes glassy. Pure function of the values the film passes in.
import * as THREE from "three";
import { canvasTex } from "../ketindihan2/sets";
import { hash } from "../../lib/acting";
import { NOINK } from "../bridge/ink";
import { V, V3, std, shad } from "./road";

const R_IN = 0.9, R_OUT = 1.0, DEPTH = 0.5, CUT0 = Math.PI * 1.18, CUTL = Math.PI * 1.64; // cylinder theta; the cut opening is at the top (polar angle = theta - 90 deg)
const scratchT = canvasTex(1024, 128, (g) => { g.fillStyle = "#6a6662"; g.fillRect(0, 0, 1024, 128); for (let i = 0; i < 500; i++) { const y = hash(i * 1.7) * 128; g.strokeStyle = `rgba(${hash(i) > 0.5 ? "255,255,255" : "20,18,16"},${0.08 + 0.18 * hash(i * 3.1)})`; g.lineWidth = 1 + hash(i * 5) * 2; g.beginPath(); g.moveTo(hash(i * 2.3) * 1024, y); g.lineTo(hash(i * 2.3) * 1024 + 40 + 200 * hash(i * 4.7), y + (hash(i * 6.1) - 0.5) * 3); g.stroke(); }
  for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(255,240,220,0.35)"; g.fillRect(k * 170 + 30, 0, 14, 128); } });
scratchT.wrapS = scratchT.wrapT = THREE.RepeatWrapping;
export class MechSet {
  root = new THREE.Group(); sunDir = V(0.4, 0.7, 0.6).normalize(); drum = new THREE.Group(); hub = new THREE.Group(); shoes: THREE.Group[] = []; cam = new THREE.Group();
  ironM: THREE.MeshStandardMaterial; liningM: THREE.MeshStandardMaterial; innerM: THREE.MeshStandardMaterial;
  constructor() { const R = this.root;
    const bg = canvasTex(512, 512, (g) => { const gr = g.createRadialGradient(256, 230, 20, 256, 256, 360); gr.addColorStop(0, "#1c2a4a"); gr.addColorStop(0.6, "#0c1428"); gr.addColorStop(1, "#04060c"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.MeshBasicMaterial({ map: bg, side: THREE.BackSide, fog: false, depthWrite: false })); sky.rotation.y = Math.PI; sky.layers.set(NOINK); R.add(sky);
    R.add(new THREE.HemisphereLight("#6a80b0", "#141018", 0.6));
    const key = new THREE.DirectionalLight("#fff0e0", 2.2); key.position.set(3, 5, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 20 }); key.shadow.bias = -0.0005; R.add(key, key.target);
    const rim = new THREE.DirectionalLight("#7ab0ff", 2.4); rim.position.set(-4, 2, -5); R.add(rim);
    this.ironM = new THREE.MeshStandardMaterial({ color: "#5a5654", roughness: 0.55, metalness: 0.35, emissive: "#000000" }); this.innerM = new THREE.MeshStandardMaterial({ map: scratchT, color: "#b8b2ac", roughness: 0.4, metalness: 0.35, emissive: "#000000", side: THREE.BackSide });
    this.liningM = new THREE.MeshStandardMaterial({ color: "#6a4a32", roughness: 0.9, metalness: 0, emissive: "#000000" });
    // backing plate
    const bp = shad(new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.04, 64).rotateX(Math.PI / 2), std("#2a2c30", { metalness: 0.6, roughness: 0.45 }))); bp.position.z = -DEPTH / 2 - 0.04; R.add(bp);
    // the drum (static cut, spinning details): outer skin, inner braking face, the cut edges, cooling fins
    const D = this.drum; R.add(D);
    const outer = shad(new THREE.Mesh(new THREE.CylinderGeometry(R_OUT, R_OUT, DEPTH, 72, 1, true, CUT0, CUTL).rotateX(Math.PI / 2), this.ironM)); D.add(outer);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(R_IN, R_IN, DEPTH, 72, 1, true, CUT0, CUTL).rotateX(Math.PI / 2), this.innerM); inner.receiveShadow = true; D.add(inner);
    const lip = shad(new THREE.Mesh(new THREE.RingGeometry(R_IN, R_OUT, 72, 1, CUT0 - Math.PI / 2, CUTL), this.ironM)); lip.position.z = DEPTH / 2; D.add(lip); lip.rotation.z = 0;
    for (const a of [CUT0, CUT0 + CUTL]) { const e = shad(new THREE.Mesh(new THREE.PlaneGeometry(R_OUT - R_IN, DEPTH), std("#8a8682", { metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide }))); const aa = a - Math.PI / 2; e.position.set(Math.cos(aa) * (R_IN + R_OUT) / 2, Math.sin(aa) * (R_IN + R_OUT) / 2, 0); e.rotation.set(0, 0, aa); e.rotateX(Math.PI / 2); D.add(e); }
    for (let k = 0; k < 4; k++) { const f = shad(new THREE.Mesh(new THREE.TorusGeometry(R_OUT + 0.025, 0.022, 8, 72, CUTL), this.ironM)); f.rotation.z = CUT0 - Math.PI / 2; f.position.z = -DEPTH / 2 + 0.08 + k * 0.11; D.add(f); }
    // the hub with its studs (turns with the wheel), the axle
    const H = this.hub; R.add(H); H.position.z = -DEPTH / 2 - 0.02; const hm = std("#8a8e94", { metalness: 0.8, roughness: 0.3 });
    H.add(shad(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 40).rotateX(Math.PI / 2), hm))); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, b = shad(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 8).rotateX(Math.PI / 2), std("#d8dadc", { metalness: 1, roughness: 0.2 }))); b.position.set(Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0.06); H.add(b); }
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.2, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd060").multiplyScalar(1.4), toneMapped: false })); mark.position.set(0, 0.16, 0.07); H.add(mark);
    // two shoes: steel web + friction lining, spanning ~115 degrees each (left and right), an S-cam at the top, springs below
    const steel = std("#5a6470", { metalness: 0.35, roughness: 0.45 });
    for (const s of [-1, 1]) { const g = new THREE.Group(); R.add(g); this.shoes.push(g); const a0 = s > 0 ? -1.0 : Math.PI - 1.0, a1 = a0 + 2.0;
      const sec = (r0: number, r1: number) => { const sh = new THREE.Shape(); sh.absarc(0, 0, r1, a0, a1, false); sh.absarc(0, 0, r0, a1, a0, true); return new THREE.ExtrudeGeometry(sh, { depth: 0.34, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, -0.17); };
      g.add(shad(new THREE.Mesh(sec(0.72, 0.8), steel))); g.add(shad(new THREE.Mesh(sec(0.8, 0.865), this.liningM))); }
    const cam = shad(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.38, 6).rotateX(Math.PI / 2), std("#9a9ea4", { metalness: 0.4, roughness: 0.3 }))); this.cam.add(cam); this.cam.position.set(0, 0.8, 0); R.add(this.cam);
    const fill = new THREE.PointLight("#ffe8d0", 3, 6, 2); fill.position.set(0.3, 0.2, 1.6); R.add(fill);
    const spr = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => V(-0.3 + (i / 39) * 0.6, -0.66 + 0.025 * Math.sin(i * 2.2), 0.025 * Math.cos(i * 2.2)))), 80, 0.012, 6), std("#c8a030", { metalness: 0.7, roughness: 0.3 })); R.add(shad(spr));
  }
  update() {}
  /** spin angle (rad), shoe press 0..1 (0 = 3.5 cm off the drum), heat 0..1, fade 0..1 (drum swells, lining glazes) */
  set(spin: number, press: number, heat: number, fade: number) {
    this.hub.rotation.z = -spin; this.innerM.map!.offset.x = (-spin / (Math.PI * 2)) % 1; this.drum.scale.set(1 + 0.09 * fade, 1 + 0.09 * fade, 1);
    for (const [i, g] of this.shoes.entries()) { const s = i ? 1 : -1, off = 0.035 * (1 - press) - 0.0; g.position.set(-s * off * 0 + (i ? 1 : -1) * (0.035 - off), 0, 0); }
    this.cam.rotation.z = 0.5 * press;
    const c = new THREE.Color(); if (heat < 0.5) c.setRGB(0.7 * (heat / 0.5), 0.05 * (heat / 0.5), 0); else c.setRGB(0.7 + 1.8 * (heat - 0.5), 0.05 + 0.6 * (heat - 0.5), 0.02 + 0.1 * (heat - 0.5));
    for (const m of [this.ironM, this.innerM]) { m.emissive.copy(c); m.emissiveIntensity = heat > 0.01 ? 1 + 2.4 * heat : 0; }
    this.liningM.emissive.copy(c).multiplyScalar(0.7); this.liningM.emissiveIntensity = heat > 0.01 ? 1 + 1.5 * heat : 0; this.liningM.roughness = 0.9 - 0.75 * fade; this.liningM.metalness = 0.3 * fade; this.liningM.color.set("#6a4a32").lerp(new THREE.Color("#2a1a12"), fade);
  }
  /** where the linings touch the drum (local), for sparks: four points along each shoe's arc */
  contacts(): THREE.Vector3[] { const out: THREE.Vector3[] = []; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const a = (s > 0 ? -1.0 : Math.PI - 1.0) + 0.3 + k * 0.47; out.push(V(Math.cos(a) * R_IN + s * 0.0, Math.sin(a) * R_IN, (hash(k * 3 + s) - 0.5) * 0.3)); } return out; }
}
/** a glowing 3D arrow (shaft + head), pointing along +y before you orient it; len metres */
export const arrow = (col: string, k = 2) => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false });
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 16).translate(0, 0.5, 0), m), hd = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 20).translate(0, 0.35, 0), m); g.add(sh, hd); sh.renderOrder = hd.renderOrder = 7;
  (g as THREE.Group & { len: (L: number, op?: number) => void }).len = (L: number, op = 1) => { sh.scale.y = Math.max(0.01, L - 0.7); hd.position.y = Math.max(0.01, L - 0.7); m.opacity = 0.95 * op; g.visible = op > 0.01 && L > 0.05; };
  return g as THREE.Group & { len: (L: number, op?: number) => void }; };
export type { V3 };

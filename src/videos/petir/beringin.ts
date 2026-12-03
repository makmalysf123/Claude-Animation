// The beringin (banyan) beside the tarkam field, built in code: a gnarled trunk of fused stems with root buttresses,
// heavy limbs, hanging aerial roots, and a wide dark canopy made of many instanced copies of the downloaded bush
// model (Quaternius, CC0). It is the tallest thing in the field (crown top ~16 m). After the strike a charred scar
// runs down the trunk and one limb lies on the ground. Local frame: trunk at the origin, y up.
import * as THREE from "three";
import { canvasTex } from "../ketindihan2/sets";
import { hash } from "../../lib/acting";
import { parts } from "./models";
import { shad, std } from "./angkot";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** index of the limb that breaks off in the strike (it points north-west, away from the cameras) */
const BRK = 5;
export const CROWN = 16.2, TRUNK_R = 1.15;
const barkT = canvasTex(512, 1024, (g) => { g.fillStyle = "#6a5c4c"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 90; i++) { const x = hash(i * 1.3) * 512, w = 4 + 14 * hash(i * 2.9); g.strokeStyle = `rgba(${30 + 30 * hash(i)},${24 + 20 * hash(i * 3)},${18},${0.35 + 0.4 * hash(i * 5)})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, 0);
    for (let y = 0; y <= 1024; y += 64) g.lineTo(x + 18 * Math.sin(y / 120 + i), y); g.stroke(); }
  for (let i = 0; i < 1400; i++) { g.fillStyle = hash(i * 7) > 0.5 ? "rgba(160,150,130,0.18)" : "rgba(20,16,12,0.2)"; g.fillRect(hash(i * 3.7) * 512, hash(i * 9.1) * 1024, 3 + 6 * hash(i), 2); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(90,110,60,0.3)"; g.beginPath(); g.ellipse(hash(i * 4.4) * 512, hash(i * 6.6) * 1024, 20 + 40 * hash(i), 8 + 20 * hash(i * 2), 0, 0, 7); g.fill(); } }); // moss
barkT.wrapS = barkT.wrapT = THREE.RepeatWrapping;
const scarT = canvasTex(128, 1024, (g) => { g.clearRect(0, 0, 128, 1024); for (let y = 0; y < 1024; y += 4) { const w = 30 + 26 * Math.sin(y / 70) + 14 * hash(y); g.fillStyle = "#1a1410"; g.fillRect(64 - w / 2, y, w, 5); g.fillStyle = "#e8d8b0"; g.fillRect(64 - w * 0.18, y, w * 0.36, 5); }
  for (let i = 0; i < 200; i++) { g.fillStyle = "rgba(10,8,6,0.6)"; g.fillRect(64 + (hash(i) - 0.5) * 80, hash(i * 3) * 1024, 6, 10); } });

/** a tube along points (radius per point), with a twist of bark uv */
const tube = (pts: THREE.Vector3[], rs: number[], mat: THREE.Material, seg = 12) => { const curve = new THREE.CatmullRomCurve3(pts), n = pts.length * 6;
  const geo = new THREE.TubeGeometry(curve, n, 1, seg, false); const pos = geo.attributes.position as THREE.BufferAttribute;
  // scale the ring radius per segment (TubeGeometry uses radius 1)
  const fr = curve.computeFrenetFrames(n, false); for (let i = 0; i <= n; i++) { const u = i / n, r = rs[Math.min(rs.length - 1, Math.floor(u * (rs.length - 1)))] * (1 - (u * (rs.length - 1) % 1)) + rs[Math.min(rs.length - 1, Math.floor(u * (rs.length - 1)) + 1)] * (u * (rs.length - 1) % 1), c = curve.getPointAt(u);
    for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j, p = V(pos.getX(k), pos.getY(k), pos.getZ(k)).sub(c), bump = 1 + 0.12 * Math.sin(j * 2.3 + i * 0.7) + 0.06 * Math.sin(j * 5.1); p.multiplyScalar(r * bump); pos.setXYZ(k, c.x + p.x, c.y + p.y, c.z + p.z); } void fr; }
  geo.computeVertexNormals(); const m = shad(new THREE.Mesh(geo, mat)); return m; };

export class Beringin {
  g = new THREE.Group(); scar: THREE.Mesh; limb = new THREE.Group(); limbDown = new THREE.Group(); canopy: THREE.InstancedMesh[] = []; brkAxis = new THREE.Vector3(0, 0, 1); ember: THREE.MeshBasicMaterial; roots: THREE.Mesh[] = [];
  constructor(o: { dark?: number } = {}) {
    const bark = new THREE.MeshStandardMaterial({ map: barkT, color: "#9a8a78", roughness: 0.95 }); bark.map!.repeat.set(2, 3);
    // fused stems
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.3 * hash(i), r0 = 0.62 + 0.25 * hash(i * 3), top = 5.2 + 1.4 * hash(i * 5);
      const pts = [V(Math.cos(a) * 0.9, -0.2, Math.sin(a) * 0.9), V(Math.cos(a + 0.2) * 0.55, 1.6, Math.sin(a + 0.2) * 0.55), V(Math.cos(a + 0.4) * 0.5, 3.4, Math.sin(a + 0.4) * 0.5), V(Math.cos(a + 0.5) * (0.9 + 0.8 * hash(i)), top, Math.sin(a + 0.5) * (0.9 + 0.8 * hash(i)))];
      this.g.add(tube(pts, [r0 * 1.25, r0, r0 * 0.85, r0 * 0.7], bark, 10)); }
    // root buttresses flaring into the ground
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.4 * hash(i * 2), L = 2.0 + 1.6 * hash(i * 7);
      this.g.add(tube([V(Math.cos(a) * 0.6, 1.2, Math.sin(a) * 0.6), V(Math.cos(a) * 1.3, 0.35, Math.sin(a) * 1.3), V(Math.cos(a) * L, -0.05, Math.sin(a) * L), V(Math.cos(a) * (L + 0.8), -0.25, Math.sin(a) * (L + 0.8))], [0.45, 0.32, 0.16, 0.06], bark, 8)); }
    // big limbs
    const limbs: THREE.Vector3[][] = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.5 * hash(i * 9), R = 6 + 3.5 * hash(i * 4), y0 = 4.6 + 1.2 * hash(i), y1 = 9 + 3 * hash(i * 6);
      const pts = [V(Math.cos(a) * 0.6, y0, Math.sin(a) * 0.6), V(Math.cos(a) * R * 0.35, y0 + 1.6, Math.sin(a) * R * 0.35), V(Math.cos(a + 0.15) * R * 0.7, y1 - 0.6, Math.sin(a + 0.15) * R * 0.7), V(Math.cos(a + 0.2) * R, y1, Math.sin(a + 0.2) * R)];
      limbs.push(pts); const m = tube(pts, [0.55, 0.42, 0.26, 0.12], bark, 8); if (i === BRK) this.limb.add(m); else this.g.add(m); }
    // a central leader up into the crown (the strike point)
    this.g.add(tube([V(0, 5, 0), V(0.3, 9, 0.2), V(0.1, 13, -0.2), V(0.2, CROWN - 1.4, 0)], [0.7, 0.5, 0.3, 0.12], bark, 8));
    // hanging aerial roots
    const rootM = new THREE.MeshStandardMaterial({ color: "#7a6a58", roughness: 0.95 });
    for (let i = 0; i < 70; i++) { const L = limbs[i % limbs.length], u = 0.25 + 0.7 * hash(i * 3.3), c = new THREE.CatmullRomCurve3(L).getPoint(u), len = c.y - (hash(i * 5.5) > 0.7 ? -0.1 : 0.8 + 2.4 * hash(i * 2.2)), r = hash(i * 5.5) > 0.7 ? 0.07 : 0.018 + 0.02 * hash(i);
      const m = shad(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.3, len, 6), rootM)); m.position.set(c.x + 0.1 * Math.sin(i), c.y - len / 2, c.z + 0.1 * Math.cos(i)); m.rotation.z = 0.03 * Math.sin(i * 3); (i % 8 === BRK ? this.limb : this.g).add(m); this.roots.push(m); }
    // canopy: a dark leafy core (displaced blobs with a leaf texture) under many instanced copies of the downloaded
    // shrub (Poly Haven shrub_01, CC0; real leaf cards) scaled up, on a wide dome: the crown reads as one dense mass
    const leafT = canvasTex(256, 256, (g) => { g.fillStyle = "#2a4a22"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 700; i++) { const x = hash(i * 1.7) * 256, y = hash(i * 2.3) * 256, r = 5 + 9 * hash(i * 3.1); g.fillStyle = `rgb(${30 + 50 * hash(i * 5)},${60 + 70 * hash(i * 7)},${26 + 30 * hash(i * 9)})`; g.beginPath(); g.ellipse(x, y, r, r * 0.55, hash(i) * 3, 0, 7); g.fill(); } });
    leafT.wrapS = leafT.wrapT = THREE.RepeatWrapping; const coreM = new THREE.MeshStandardMaterial({ map: leafT, color: new THREE.Color("#ffffff").multiplyScalar(o.dark ?? 0.8), roughness: 0.9 });
    const dome = (i: number, rMax: number) => { const a = hash(i * 1.9) * Math.PI * 2, rr = Math.sqrt(hash(i * 3.7)), R = rMax * rr, ht = 9.2 + 5.4 * Math.sqrt(Math.max(0, 1 - rr * rr)) + 0.8 * (hash(i * 7) - 0.5); return { a, R, ht }; };
    for (let i = 0; i < 26; i++) { const { a, R, ht } = dome(i + 500, 10.5), rad = 2.6 + 1.6 * hash(i * 5.3); const geo = new THREE.IcosahedronGeometry(rad, 3); const pa = geo.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < pa.count; k++) { const v = V(pa.getX(k), pa.getY(k), pa.getZ(k)), n = 1 + 0.16 * Math.sin(v.x * 2.1 + i) * Math.cos(v.z * 1.7) + 0.1 * Math.sin(v.y * 3.3 + i * 2); v.multiplyScalar(n); v.y *= 0.62; pa.setXYZ(k, v.x, v.y, v.z); } geo.computeVertexNormals();
      const m = shad(new THREE.Mesh(geo, coreM)); m.position.set(Math.cos(a) * R, ht, Math.sin(a) * R); this.g.add(m); }
    const P = parts("shrub"), n = 46, dummy = new THREE.Object3D(), mats = P.list.map(([, m]) => { const q = (m as THREE.MeshStandardMaterial).clone(); q.color.multiplyScalar(o.dark ?? 0.62); return q; });
    const S0 = new THREE.Matrix4().makeScale(P.scale, P.scale, P.scale); const trans: THREE.Matrix4[] = [];
    for (let i = 0; i < n; i++) { const { a, R, ht } = dome(i, 12.2), s = 3.6 + 1.8 * hash(i * 5.3); dummy.position.set(Math.cos(a) * R, ht - 1.6, Math.sin(a) * R); dummy.rotation.set(0.25 * (hash(i) - 0.5), a, 0.25 * (hash(i * 2) - 0.5)); dummy.scale.set(s * 1.3, s * (0.8 + 0.3 * hash(i * 11)), s * 1.3); dummy.updateMatrix(); trans.push(dummy.matrix.clone()); }
    P.list.forEach(([geo, , mtx], j) => { const im = new THREE.InstancedMesh(geo, mats[j], n); trans.forEach((T, i) => im.setMatrixAt(i, T.clone().multiply(S0).multiply(mtx))); im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; this.g.add(im); this.canopy.push(im); });
    // leaves on the breaking limb (fall with it)
    { const L = limbs[BRK], tip = L[3], k = 6; P.list.forEach(([geo, , mtx], j) => { const im = new THREE.InstancedMesh(geo, mats[j], k); for (let i = 0; i < k; i++) { const c = new THREE.CatmullRomCurve3(L).getPoint(0.45 + 0.55 * (i / k)); dummy.position.copy(c).add(V(0, -0.4, 0)); dummy.rotation.set(0, i, 0); const s = 2.2 + hash(i) * 0.8; dummy.scale.set(s, s, s); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix.clone().multiply(S0).multiply(mtx)); } im.castShadow = true; im.instanceMatrix.needsUpdate = true; this.limb.add(im); }); void tip; }
    // the limb pivots at its base (so it can break and fall)
    const base = limbs[BRK][0].clone(); { const d = limbs[BRK][3].clone().sub(limbs[BRK][0]).setY(0).normalize(); this.brkAxis.set(d.z, 0, -d.x); } this.limbDown.position.copy(base); this.limb.position.copy(base).multiplyScalar(-1); this.limbDown.add(this.limb); this.g.add(this.limbDown);
    // the scar (hidden until the strike): a charred strip down the side of the trunk facing +z
    this.ember = new THREE.MeshBasicMaterial({ color: "#ff7a2a", transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    const sg = new THREE.PlaneGeometry(0.9, 6.2); this.scar = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: scarT, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4 })); this.scar.position.set(0.15, 3.3, TRUNK_R * 1.15); this.scar.rotation.x = -0.1; this.scar.rotation.y = 0.15; this.scar.visible = false; this.g.add(this.scar);
    const em = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 6.0), this.ember); em.position.set(0.15, 3.3, TRUNK_R * 0.86 + 0.02); em.rotation.y = 0.15; this.scar.add(em); em.position.set(0, 0, 0.02); em.rotation.set(0, 0, 0);
  }
  /** strike state: scar on, ember glow 0..1, the limb falling (0 attached .. 1 on the ground) */
  struck(on: boolean, ember = 0, fall = 0) { this.scar.visible = on; this.ember.opacity = ember; const f = Math.min(1, fall), e = f * f;
    this.limbDown.rotation.set(0, 0, 0); this.limbDown.rotateOnWorldAxis(this.brkAxis, 1.05 * e); this.limbDown.position.y = new THREE.Vector3().copy(this.limb.position).multiplyScalar(-1).y - 3.6 * e; }
  /** world point on the trunk front at height h */
  trunk(h: number) { this.g.updateMatrixWorld(); return this.g.localToWorld(V(0.15, h, TRUNK_R * 1.15 - 0.1 * (h - 3.3))); }
  top() { this.g.updateMatrixWorld(); return this.g.localToWorld(V(0.2, CROWN, 0)); }
}

// The mechanism studio of "Petir di Lapangan": a navy void with a round diorama of the field. A small angkot (left)
// and a small beringin (right, by far the tallest), a person leaning on the trunk and one standing near it, a storm
// cloud above. Labels, height bars, the stepped leader, the strike, the side flash to the person and the ground
// current rings are all driven from the film (pure functions of t).
import * as THREE from "three";
import { canvasTex, LiveTex } from "../ketindihan2/sets";
import { hash } from "../../lib/acting";
import { NOINK } from "../bridge/ink";
import { mdl } from "./models";
import { Angkot, std, shad } from "./angkot";
import { Beringin, CROWN } from "./beringin";
import { addPfx, PFX, makeBolt, Bolt } from "./field";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const S_TREE = 0.24, S_ANG = 0.55; // scale of the beringin / angkot in the diorama
export const TREE_P = V(0.8, 0, -3.0), ANG_P = V(-0.9, 0, 2.6);
/** the two little people by the tree: A leans on the trunk, B stands a step away */
export const MINI_A = TREE_P.clone().add(V(0.55, 0, 0.6)), MINI_B = TREE_P.clone().add(V(1.5, 0, 1.7));
export const treeTop = () => TREE_P.clone().add(V(0.2 * S_TREE, CROWN * S_TREE, 0));
const gridT = canvasTex(1024, 1024, (g) => { const gr = g.createRadialGradient(512, 512, 0, 512, 512, 512); gr.addColorStop(0, "#26406a"); gr.addColorStop(0.85, "#16284a"); gr.addColorStop(1, "#0c1428"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = "rgba(140,180,255,0.16)"; g.lineWidth = 2; for (let i = 0; i <= 1024; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(1024, i); g.stroke(); }
  g.strokeStyle = "rgba(160,200,255,0.5)"; g.lineWidth = 6; g.beginPath(); g.arc(512, 512, 500, 0, 7); g.stroke(); });
/** a label sprite (white text on a dark rounded tag, optional strike-through k 0..1) */
export class Tag { tex = new LiveTex(512, 192); sp: THREE.Sprite; constructor(R: THREE.Object3D, public text: string, public col: string) { this.sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.tex, transparent: true, depthTest: false, toneMapped: false, fog: false })); this.sp.renderOrder = 20; this.sp.layers.set(NOINK); this.sp.visible = false; R.add(this.sp); }
  show(p: THREE.Vector3, size: number, a: number, strike = 0) { this.sp.visible = a > 0.01; if (!this.sp.visible) return; this.sp.position.copy(p); this.sp.scale.set(size * 2.67, size, 1); (this.sp.material as THREE.SpriteMaterial).opacity = a;
    this.tex.draw(`${strike.toFixed(2)}`, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "rgba(10,16,34,0.88)"; g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, 40); g.fill(); g.strokeStyle = this.col; g.lineWidth = 10; g.stroke();
      g.fillStyle = "#ffffff"; g.font = "900 104px 'Arial Black', Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(this.text, w / 2, h / 2 + 6);
      if (strike > 0) { g.strokeStyle = "#ff3a3a"; g.lineWidth = 16; g.lineCap = "round"; g.beginPath(); g.moveTo(50, h / 2); g.lineTo(50 + (w - 100) * strike, h / 2); g.stroke(); } }); } }
export class Studio {
  root = new THREE.Group(); sunDir = V(0.4, 1, 0.5).normalize(); fx: PFX; tree: Beringin; A: Angkot; fill = new THREE.PointLight("#c8d8ff", 0, 12, 2); key: THREE.DirectionalLight;
  tags: { besi: Tag; kayu: Tag }; bars: THREE.Mesh[] = []; leader: Bolt; strike: Bolt; arc: Bolt; cloud = new THREE.Group(); cloudGlow: THREE.PointLight; rings: THREE.Mesh[] = []; ringM: THREE.MeshBasicMaterial[] = [];
  constructor() { const R = this.root;
    R.add(new THREE.HemisphereLight("#7a9ad8", "#101830", 0.9)); this.key = new THREE.DirectionalLight("#dce6ff", 1.6); this.key.position.set(6, 14, 8); this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); Object.assign(this.key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 }); this.key.shadow.bias = -0.0005; R.add(this.key, this.fill);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(9, 9.3, 0.4, 96), [new THREE.MeshStandardMaterial({ color: "#1a2c50", roughness: 0.6 }), new THREE.MeshStandardMaterial({ map: gridT, roughness: 0.7 }), new THREE.MeshStandardMaterial({ color: "#1a2c50" })]); disc.position.y = -0.2; disc.receiveShadow = true; R.add(disc);
    const grass = new THREE.Mesh(new THREE.CircleGeometry(8.6, 96), new THREE.MeshStandardMaterial({ color: "#3a6a3a", roughness: 1, transparent: true, opacity: 0.5, polygonOffset: true, polygonOffsetFactor: -1 })); grass.rotation.x = -Math.PI / 2; grass.position.y = 0.005; grass.receiveShadow = true; R.add(grass);
    this.tree = new Beringin({ dark: 0.75 }); this.tree.g.scale.setScalar(S_TREE); this.tree.g.position.copy(TREE_P); R.add(this.tree.g);
    this.A = new Angkot({ interior: false }); this.A.g.scale.setScalar(S_ANG); this.A.g.position.copy(ANG_P); this.A.g.rotation.y = 0.55; R.add(this.A.g);
    
    this.tags = { besi: new Tag(R, "BESI", "#8ab8ff"), kayu: new Tag(R, "KAYU", "#e8b860") };
    // height bars (thin glowing columns next to each object, grown by the film)
    for (const [p, c] of [[ANG_P.clone().add(V(1.6, 0, -0.2)), "#8ab8ff"], [TREE_P.clone().add(V(0.6, 0, 4.6)), "#ffd860"]] as [THREE.Vector3, string][]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1, 0.16), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.4), toneMapped: false, transparent: true, opacity: 0.85 })); m.position.copy(p); m.visible = false; m.layers.set(NOINK); R.add(m); this.bars.push(m); }
    // the storm cloud over the diorama
    for (let i = 0; i < 9; i++) { const c = mdl(i % 2 ? "cloud_1" : "cloud_2", 2.6 + 1.6 * hash(i)); c.position.set(TREE_P.x - 4.4 + i * 1.0, 8.6 + 0.8 * hash(i * 3), -1 + 1.6 * (hash(i * 5) - 0.5)); c.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.material = new THREE.MeshStandardMaterial({ color: "#4a5674", roughness: 1 }); } }); this.cloud.add(c); }
    R.add(this.cloud); this.cloudGlow = new THREE.PointLight("#c8d8ff", 0, 20, 2); this.cloudGlow.position.copy(TREE_P).add(V(-1, 10, 0.6)); R.add(this.cloudGlow);
    // bolts: the stepped leader (revealed bit by bit), the return stroke into the crown, the side flash to the person
    const C0 = TREE_P.clone().add(V(-0.6, 8.5, 0.2)); this.leader = makeBolt(C0, treeTop(), 31, 0.035, 6); this.strike = makeBolt(C0, treeTop(), 31, 0.07, 3); this.arc = makeBolt(TREE_P.clone().add(V(0.2, 0.75, 0.25)), MINI_A.clone().add(V(0, 0.5, 0)), 77, 0.025, 1);
    for (const b of [this.leader, this.strike, this.arc]) R.add(b.g);
    // ground-current rings
    for (let i = 0; i < 6; i++) { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color("#7ab8ff").multiplyScalar(1.8), transparent: true, opacity: 0, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }); const r = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 96), m); r.rotation.x = -Math.PI / 2; r.position.copy(TREE_P).add(V(0, 0.03, 0)); r.layers.set(NOINK); R.add(r); this.rings.push(r); this.ringM.push(m); }
    this.fx = addPfx(R); }
  /** reveal the leader from the cloud down to fraction u of its length (by segment visibility) */
  leaderTo(u: number, k = 1) { const ch = this.leader.g.children, n = ch.length; this.leader.g.visible = u > 0.01 && k > 0.01; this.leader.core.opacity = k; this.leader.halo.opacity = 0.3 * k; const top = 8.5, bot = treeTop().y;
    ch.forEach((c) => { c.visible = c.position.y >= top - (top - bot) * u; }); void n; }
  /** ground current: rings spreading from the roots, u 0..1 over the wave, k strength */
  current(u: number, k: number) { this.rings.forEach((r, i) => { const a = (u * 2.2 - i * 0.18); const v = Math.max(0, Math.min(1, a)); r.scale.setScalar(0.3 + 4.2 * v); this.ringM[i].opacity = k * (v > 0 && v < 1 ? (1 - v) * 0.95 : 0); }); }
  update(t: number) { void t; }
}
void std; void hash; void mdl;

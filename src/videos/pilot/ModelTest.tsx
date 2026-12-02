// Look test for the downloaded pilot-film models (not part of the film): every model on a grid next to a 1.75 m pole.
import React from "react";
import * as THREE from "three";
import { continueRender, delayRender } from "remotion";
import { Reel, SceneDef, SetLike } from "../../lib/scene";
import { loadModels, hasModels, mdl } from "./models";

const SMALL = ["seat", "panel", "throttle", "tire", "suitcase", "carryon", "coffee", "phone", "desk", "chair_exec", "laptop", "letter", "counter", "cooler", "cone", "bush", "stairs"];
const BIG = ["plane", "plane_b", "firetruck", "ambulance", "bus", "streetlight", "building", "building2", "palm", "palm2"];
const mk = (names: string[], gap: number) => () => {
  const root = new THREE.Group(), sunDir = new THREE.Vector3(0.5, 0.8, 0.6).normalize();
  root.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#9a9a92", roughness: 0.9 })));
  (root.children[0] as THREE.Mesh).receiveShadow = true;
  const sun = new THREE.DirectionalLight("#fff4e0", 3); sun.position.copy(sunDir).multiplyScalar(80); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 200 }); root.add(sun, new THREE.HemisphereLight("#b8d0ff", "#8a7a68", 1.2));
  const cols = 5;
  names.forEach((n, i) => { const o = mdl(n); o.position.set((i % cols - (cols - 1) / 2) * gap, 0, -Math.floor(i / cols) * gap); root.add(o);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.75, 8), new THREE.MeshStandardMaterial({ color: "#d02020" })); pole.position.set(o.position.x - gap * 0.4, 0.875, o.position.z); root.add(pole); });
  return { root, sunDir, update: () => {} } as SetLike;
};
const L = { fog: "#c8d4e4", dens: 0.0005, bg: "#9cc4ec", env: 0.4, exposure: 0, bloom: 0.3 };
export const ALL = [...SMALL, ...BIG];
/** one frame per model: the camera frames its bounding box from the front-right, the pole stands beside it */
const one = (n: string, i: number): SceneDef => {
  const sz = new THREE.Vector3(); let made: SetLike | null = null;
  const m = () => { const k = mk([n], 0)(); made = k; const o = k.root.children.find((c) => c.type === "Group")!; new THREE.Box3().setFromObject(o).getSize(sz); const p = k.root.children.filter((c) => (c as THREE.Mesh).geometry?.type === "CylinderGeometry")[0]; if (p) p.position.set(-Math.max(sz.x, sz.z) * 0.6 - 0.2, 0.875, 0); return k; };
  void made; const r = 1;
  return { from: i, to: i + 1, ...L, mk: m, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, -1], fov: 40 }], act: (cx) => { const d = Math.max(sz.x, sz.y, sz.z, 1.75) * 1.9 * r; cx.cam.position.set(d * 0.55, sz.y * 0.6 + d * 0.3, d * 0.85); cx.cam.lookAt(0, sz.y * 0.45, 0); cx.cam.updateMatrixWorld(); } };
};
const S: SceneDef[] = ALL.map(one);
export const PilotModelTest: React.FC = () => {
  const [ok, setOk] = React.useState(hasModels()), [h] = React.useState(() => (hasModels() ? null : delayRender("pilot models", { timeoutInMilliseconds: 240000 })));
  React.useEffect(() => { if (!ok) loadModels().then(() => { setOk(true); if (h !== null) continueRender(h); }); }, [ok, h]);
  return ok ? <Reel scenes={S} /> : null;
};

// Look test for the Cipularang sets (not part of the film): one second per view.
import React from "react";
import * as THREE from "three";
import { continueRender, delayRender } from "remotion";
import { Reel, SceneDef, SetLike, V3 } from "../../lib/scene";
import { loadModels, hasModels, mdl } from "./models";
import { Tol, kmS, LANE_L, LANE_R, ESC, TolOpts } from "./road";
import { Truck, DARTO_T, RUDI_T } from "./truck";
import { Depot, DOCK_Z } from "./depot";
import { MechSet } from "./mech";

type K = Tol & { a: Truck; b: Truck };
const tol = (o: TolOpts, sa: number, sb: number, f?: (k: K) => void) => () => { const k = new Tol(o) as K; k.a = new Truck(DARTO_T); k.b = new Truck(RUDI_T); k.root.add(k.a.g, k.b.g);
  k.place(k.a.g, sa, LANE_L); k.place(k.b.g, sb, LANE_R); k.shadowAt(k.at(sa, LANE_L)); f?.(k); return k as unknown as SetLike; };
const L = (o: Partial<SceneDef> = {}) => ({ fog: "#b8cce0", dens: 0.00032, bg: "#9cc4ec", env: 0.4, exposure: 0, bloom: 0.5, sat: 0.12, contrast: 0.16, near: 0.05, far: 9000, ...o });
const cam = (pos: V3, look: V3, fov = 40) => [{ t: 0, pos, look, fov }, { t: 1, pos, look, fov }];
const s100 = kmS(100) + 20;
const S: SceneDef[] = [
  { from: 0, to: 1, ...L(), mk: tol({ s: s100, look: "day", km: [100], warn: true, traffic: [{ m: "bus", d: LANE_R, v: 0, s0: s100 - 30 }, { m: "pickup", d: 10.9, v: 0, s0: s100 + 20 }] }, s100, s100 - 14),
    keys: cam([0, 0, 0], [0, 0, -1], 42), act: (cx) => { const k = cx.set as unknown as K; cx.cam.position.copy(k.at(s100 + 34, -22, 11)); cx.cam.lookAt(k.at(s100 - 12, -8, 1)); cx.cam.updateMatrixWorld(); } },
  { from: 1, to: 2, ...L(), mk: tol({ s: s100, look: "day", km: [100] }, s100, s100 + 40), keys: cam([0, 0, 0], [0, 0, -1], 38), act: (cx) => { const k = cx.set as unknown as K; cx.cam.position.copy(k.at(s100 - 9.5, LANE_L - 3.6, 1.6)); cx.cam.lookAt(k.at(s100 - 3, LANE_L, 1.8)); cx.cam.updateMatrixWorld(); } },
  { from: 2, to: 3, ...L({ near: 0.02 }), mk: tol({ s: s100, look: "day" }, s100, s100 + 40), keys: cam([0, 0, 0], [0, 0, -1], 62), act: (cx) => { const k = cx.set as unknown as K; const p = k.a.w([-0.55, 2.62, -4.15]), q = k.a.w([0.5, 2.25, -4.9]); cx.cam.position.copy(p); cx.cam.lookAt(q); cx.cam.updateMatrixWorld(); k.a.dash(62, 2300, true, 0); } },
  { from: 3, to: 4, ...L(), mk: tol({ s: ESC[0].s - 60, look: "day", km: [93] }, ESC[0].s - 60, ESC[0].s - 200), keys: cam([0, 0, 0], [0, 0, -1], 50), act: (cx) => { const k = cx.set as unknown as K; const p = k.esc(0, 60, 0, 0); cx.cam.position.copy(k.at(ESC[0].s - 70, -4, 22)); cx.cam.lookAt(p); cx.cam.updateMatrixWorld(); } },
  { from: 4, to: 5, ...L(), mk: tol({ s: ESC[1].s - 60, look: "dusk" }, ESC[1].s - 60, ESC[1].s - 200), keys: cam([0, 0, 0], [0, 0, -1], 46), act: (cx) => { const k = cx.set as unknown as K; const p = k.esc(1, 120, 0, 0); cx.cam.position.copy(k.at(ESC[1].s - 40, LANE_L, 2.6)); cx.cam.lookAt(p); cx.cam.updateMatrixWorld(); k.a.lights(true, 1, true); } },
  { from: 5, to: 6, ...L(), mk: () => { const d = new Depot({ look: "hot", city: "JAKARTA" }); const t = new Truck(DARTO_T); t.g.position.set(-4, 0, DOCK_Z + 6.2); t.g.rotation.y = Math.PI; d.root.add(t.g); const b = new Truck(RUDI_T); b.g.position.set(4, 0, DOCK_Z + 6.2); b.g.rotation.y = Math.PI; d.root.add(b.g); return d as unknown as SetLike; }, keys: cam([14, 4.5, 22], [0, 2, -8], 44), act: () => {} },
  { from: 6, to: 7, ...L({ fog: "#0c1428", dens: 0.0001, bloom: 0.9 }), mk: () => { const m = new MechSet(); m.set(0.5, 1, 0.8, 0); return m as unknown as SetLike; }, keys: cam([0.6, 0.5, 3.2], [0, 0.05, 0], 40), act: () => {} },
  ...(["pickup", "bus", "cow", "stand", "table"] as const).map((n, i) => ({ from: 7 + i, to: 8 + i, ...L({ focus: () => [0, 1, 10] as V3 }), mk: () => { const d = new Depot({ look: "day", city: "BANDUNG" }); const o = mdl(n); o.position.set(0, 0, 10); d.root.add(o); return d as unknown as SetLike; }, keys: cam(n === "bus" ? [9, 4, 22] : [3, 2.2, 16], [0, 1, 10], 40), act: () => {} })),
];
export const CIP_SET_FRAMES = S.length * 30;
export const CipSetTest: React.FC = () => {
  const [ok, setOk] = React.useState(hasModels()), [h] = React.useState(() => (hasModels() ? null : delayRender("cip models", { timeoutInMilliseconds: 240000 })));
  React.useEffect(() => { if (!ok) loadModels().then(() => { setOk(true); if (h !== null) continueRender(h); }); }, [ok, h]);
  return ok ? <Reel scenes={S} /> : null;
};
void THREE;

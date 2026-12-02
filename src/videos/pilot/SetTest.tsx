// Look test for the pilot-film sets (not part of the film): one still per view.
import React from "react";
import * as THREE from "three";
import { continueRender, delayRender } from "remotion";
import { Reel, SceneDef, SetLike, Ctx } from "../../lib/scene";
import { loadModels, hasModels } from "./models";
import { Bandara, BandaraOpts } from "./bandara";

const mk = (o: BandaraOpts) => () => new Bandara(o) as unknown as SetLike;
type G = [[number, number, number], [number, number, number], number];
const EXT = { near: 0.3, far: 3500 }, INT = { near: 0.05, far: 3000 };
const SUN = { fog: "#c4d6ea", dens: 0.0007, bg: "#9cc4ec", cInf: 6, env: 0.45, exposure: 0.0, bloom: 0.5, sat: 0.12, contrast: 0.1, grade: [[0.44, 0.48, 0.58], [0.62, 0.56, 0.46], 0.2] as G };
const RAIN = { fog: "#7a8490", dens: 0.0045, bg: "#5a6470", cInf: 5, env: 0.25, exposure: 0.0, bloom: 0.9, sat: 0.05, contrast: 0.12, grade: [[0.4, 0.46, 0.58], [0.56, 0.56, 0.56], 0.25] as G };
const B = (cx: Ctx) => cx.set as unknown as Bandara;
const S: SceneDef[] = [
  { from: 0, to: 1, ...SUN, ...EXT, mk: mk({ wx: "sun", shadowAt: [-380, 0, 0], shadowSize: 40 }), keys: [{ t: 0, pos: [-330, 3, 70], look: [-390, 6, 0], fov: 40 }], act: (cx) => { const b = B(cx); b.jets[0].pose(-390, 0, -2, 0, 0.06, 0); b.jets[0].lit(0.6, cx.t); b.weather(cx.t, cx.cam); } },
  { from: 1, to: 2, ...SUN, ...EXT, mk: mk({ wx: "sun", shadowAt: [0, 0, -200], shadowSize: 60 }), keys: [{ t: 0, pos: [-60, 30, 90], look: [40, 0, -180], fov: 46 }], act: (cx) => B(cx).weather(cx.t, cx.cam) },
  { from: 2, to: 3, ...RAIN, ...EXT, mk: mk({ wx: "rain", shadowAt: [-380, 0, 0], shadowSize: 40 }), keys: [{ t: 0, pos: [-330, 3, 60], look: [-390, 5, 0], fov: 40 }], act: (cx) => { const b = B(cx); b.jets[0].pose(-390, 0, -2, 0, 0.06, 0); b.jets[0].lit(1, cx.t); b.weather(cx.t, cx.cam); } },
  { from: 3, to: 4, ...RAIN, ...EXT, mk: mk({ wx: "rain", shadowAt: [700, 0, 0], shadowSize: 50 }), keys: [{ t: 0, pos: [620, 2.2, 30], look: [760, 2, 0], fov: 44 }], act: (cx) => { const b = B(cx); b.jets[0].pose(780, -0.15, 4, 0.12, 0.0, 0.0); b.jets[0].lit(0.5, cx.t); b.weather(cx.t, cx.cam); } },
  { from: 4, to: 5, ...SUN, ...INT, exposure: 0.02, mk: mk({ wx: "sun", room: "cabin", at: { x: -300, y: 1.7, z: 0, rot: -Math.PI / 2 }, shadowAt: [0, 1, 5], shadowSize: 8, jets: 0 }), keys: [{ t: 0, pos: [0.2, 1.55, 0.3], look: [0, 1.0, 6], fov: 52 }], act: (cx) => B(cx).weather(cx.t, cx.cam) },
  { from: 5, to: 6, ...RAIN, ...INT, mk: mk({ wx: "rain", room: "cockpit", at: { x: 300, y: 2.2, z: 0, rot: -Math.PI / 2 }, shadowAt: [0, 1, 0], shadowSize: 5, jets: 0 }), keys: [{ t: 0, pos: [0.15, 1.35, -0.95], look: [-0.55, 1.0, 0.3], fov: 55 }], act: (cx) => B(cx).weather(cx.t, cx.cam) },
  { from: 6, to: 7, ...RAIN, ...INT, mk: mk({ wx: "rain", room: "cockpit", at: { x: 300, y: 2.2, z: 0, rot: -Math.PI / 2 }, shadowAt: [0, 1, 0], shadowSize: 5, jets: 0 }), keys: [{ t: 0, pos: [0.3, 1.45, -3.6], look: [0, 1.25, 0], fov: 40 }], act: (cx) => B(cx).weather(cx.t, cx.cam) },
  { from: 7, to: 8, ...SUN, ...INT, mk: mk({ wx: "sun", room: "office", at: { x: -40, y: 12, z: -276.8, rot: Math.PI }, shadowAt: [0, 0, -1], shadowSize: 6, jets: 0 }), keys: [{ t: 0, pos: [-1.6, 1.8, -2.7], look: [-0.2, 0.7, -0.4], fov: 55 }], act: (cx) => B(cx).weather(cx.t, cx.cam) },
  { from: 8, to: 9, ...SUN, ...INT, mk: mk({ wx: "sun", room: "counter", at: { x: 60, y: 0.3, z: -290.3, rot: Math.PI / 2 }, shadowAt: [0, 0, 0], shadowSize: 12, jets: 0 }), keys: [{ t: 0, pos: [3.5, 1.7, 7], look: [0, 1.3, -2.5], fov: 50 }], act: (cx) => B(cx).weather(cx.t, cx.cam) },
  { from: 9, to: 10, ...SUN, ...INT, mk: mk({ wx: "sun", room: "cabin", at: { x: -300, y: 1.7, z: 0, rot: -Math.PI / 2 }, shadowAt: [0, 1, 3], shadowSize: 6, jets: 0 }), keys: [{ t: 0, pos: [0.1, 2.05, 5.2], look: [-1.0, 0.5, 3.4], fov: 60 }], act: (cx) => B(cx).weather(cx.t, cx.cam) },
];
void THREE;
export const PilotSetTest: React.FC = () => {
  const [ok, setOk] = React.useState(hasModels()), [h] = React.useState(() => (hasModels() ? null : delayRender("pilot models", { timeoutInMilliseconds: 240000 })));
  React.useEffect(() => { if (!ok) loadModels().then(() => { setOk(true); if (h !== null) continueRender(h); }); }, [ok, h]);
  return ok ? <Reel scenes={S} /> : null;
};

// Life for "Telepon Pak Wayan" v2 (user notes 2026-11-27): people who really sit, hands that move, extras who walk
// through (never pop in), lamps that shimmer, birds and swaying trees. Everything is a pure function of t.
import * as THREE from "three";
import { Actor, ArmName, Beat, hash } from "../../lib/acting";
import { CharSpec, Pose } from "../../lib/toon2";
import { SU, ToonCard } from "../../lib/toonCard";
import { Ctx } from "../../lib/scene";
import { canvasTex } from "../ketindihan2/sets";
import { NOINK } from "../bridge/ink";
import { actor, put, walk, at, lerp } from "../ladakh/rig";
import { Ex } from "./cast";

// ---------------- sitting ----------------
/** the card's y for a person whose hips rest on a seat of height `seat` */
export const seatY = (S: CharSpec, seat: number) => seat + 0.05 - S.legLen * SU;
/** seated legs as the camera sees them: the thigh points where the person faces (faceYaw, radians, 0 = +z, pi/2 = +x)
 *  — sideways on screen it is drawn full length, towards the camera it shortens and drops; the shin goes down to the
 *  floor. Replaces v1's "standing legs on a lowered body" that read as standing. */
export const sitLegs = (S: CharSpec, P: Pose, cam: THREE.Camera, x: number, z: number, faceYaw: number, seat: number): Pose => {
  const yaw = Math.atan2(cam.position.x - x, cam.position.z - z), rx = Math.cos(yaw), rz = -Math.sin(yaw), tx = Math.sin(yaw), tz = Math.cos(yaw);
  const fx = Math.sin(faceYaw), fz = Math.cos(faceYaw), side = fx * rx + fz * rz, depth = fx * tx + fz * tz;
  const hip = seat + 0.05, pitch = Math.atan2(cam.position.y - hip, Math.hypot(cam.position.x - x, cam.position.z - z));
  const TH = 0.56 * S.legLen, Htot = hip / SU, kx = side * TH, ky = Math.max(0, depth) * TH * Math.sin(Math.max(0, pitch)) + 6 + 10 * (1 - Math.abs(side));
  const spread = 6 + 16 * (1 - Math.abs(side));
  const legs = [-1, 1].map((s) => { const lx = kx + s * spread + (Math.abs(side) > 0.4 ? s * side * 10 : 0); return { a: [lx / 2 + s * 5, ky], b: [lx + Math.sign(side || 1) * 6 * Math.abs(side), Htot - 6 - S.legLen] }; });
  return { ...P, legs: legs as Pose["legs"], body: { ...P.body, lean: P.body.lean + 0.03 * side } };
};
/** turn the head (and eyes) towards where the body faces, as the camera sees it (k = how much; 0.5 = three-quarter) */
export const faceTo = (P: Pose, cam: THREE.Camera, x: number, z: number, faceYaw: number, k = 0.5): Pose => {
  const yaw = Math.atan2(cam.position.x - x, cam.position.z - z), side = Math.sin(faceYaw) * Math.cos(yaw) - Math.cos(faceYaw) * Math.sin(yaw);
  if (Math.abs(side) < 0.05 || k <= 0) return P;
  return { ...P, head: { ...P.head, turn: Math.max(-0.75, Math.min(0.75, P.head.turn + k * side)) }, eyes: P.eyes.map((e) => ({ ...e, px: (e.px ?? 0) + 0.25 * k * side })) as Pose["eyes"] };
};
/** put a seated person (returns the pose used, for reach); the head turns where the body faces by `turnK` */
export const sit = (c: ToonCard, S: CharSpec, P: Pose, x: number, z: number, cx: Ctx, seat: number, faceYaw: number, ex?: Ex, turnK = 0.45) => {
  const Q = faceTo(sitLegs(S, P, cx.cam, x, z, faceYaw, seat), cx.cam, x, z, faceYaw, turnK); put(c, S, Q, x, z, cx, seatY(S, seat), ex); return Q;
};

// ---------------- hands that move ----------------
const SEATED: [ArmName, ArmName][] = [["rest", "rest"], ["open", "rest"], ["clasp", "clasp"], ["rest", "open"], ["chest", "rest"], ["open", "open"], ["chin", "rest"], ["rest", "chest"], ["shrug", "shrug"], ["clasp", "clasp"]];
const CALM: [ArmName, ArmName][] = [["clasp", "clasp"], ["rest", "rest"], ["chin", "rest"], ["clasp", "clasp"], ["rest", "chest"]];
export const ARMS = { seated: SEATED, calm: CALM, talk: [["open", "rest"], ["rest", "open"], ["open", "open"], ["chest", "rest"], ["point", "rest"], ["shrug", "shrug"], ["rest", "chest"]] as [ArmName, ArmName][] };
/** an actor whose hands keep changing every ~`every` s between t0 and t1 (on top of the mood/look beats) */
export const gest = (seed: number, base: Beat[], t0 = 0, t1 = 30, every = 1.5, pool: [ArmName, ArmName][] = SEATED): Actor => {
  const g: Beat[] = []; let t = t0 + 0.2 + 0.5 * hash(seed * 1.7), i = 0;
  while (t < t1) { g.push({ t, arms: pool[Math.floor(hash(seed * 7.3 + i * 3.1) * pool.length)] }); t += every * (0.7 + 0.6 * hash(seed * 3.3 + i * 1.9)); i++; }
  const all = [...base, ...g].sort((a, b) => a.t - b.t); if (!all.length || all[0].t > 0) all.unshift({ t: 0 }); return actor(seed, all);
};

// ---------------- extras who walk through ----------------
/** a walker on a path a -> b between t0 and t1 (hidden outside; enters and leaves the frame walking, never pops) */
export const walker = (c: ToonCard, S: CharSpec, P: Pose, t: number, t0: number, t1: number, a: [number, number], b: [number, number], cx: Ctx, ex?: Ex, y = 0) => {
  if (t < t0 || t > t1) { c.setVisible(false); return null; }
  const u = (t - t0) / (t1 - t0), x = lerp(a[0], b[0], u), z = lerp(a[1], b[1], u), d = Math.hypot(b[0] - a[0], b[1] - a[1]) * u;
  put(c, S, walk(P, d / 0.66, 0.95), x, z, cx, y, ex); return { x, z };
};
/** loops a walker back and forth along a path forever (period p seconds per crossing, rests r s at each end out of frame) */
export const pacer = (c: ToonCard, S: CharSpec, P: Pose, t: number, p: number, off: number, a: [number, number], b: [number, number], cx: Ctx, ex?: Ex) => {
  const T = p * 2, k = (((t + off) % T) + T) % T; return k < p ? walker(c, S, P, k, 0, p, a, b, cx, ex) : walker(c, S, P, k - p, 0, p, b, a, cx, ex);
};

// ---------------- light shimmer ----------------
/** a lamp's brightness factor: slow breathing + a fine flicker (fire / old bulbs: amt larger) */
export const shim = (t: number, i: number, amt = 0.05) => 1 + amt * (0.55 * Math.sin(t * 6.3 + i * 1.7) + 0.3 * Math.sin(t * 13.7 + i * 4.1) + 0.15 * (hash(Math.floor(t * 24) * 1.3 + i * 7.7) * 2 - 1));
/** a flame's flicker (stronger, faster) */
export const flick = (t: number, i: number) => 1 + 0.14 * Math.sin(t * 17 + i) + 0.08 * Math.sin(t * 31 + i * 2.3) + 0.06 * (hash(Math.floor(t * 30) + i * 9.1) * 2 - 1);

// ---------------- birds ----------------
const birdT = [0, 1].map((k) => canvasTex(64, 32, (g) => { g.clearRect(0, 0, 64, 32); g.strokeStyle = "#2a2a30"; g.lineWidth = 4; g.lineCap = "round"; g.beginPath();
  if (k === 0) { g.moveTo(4, 8); g.quadraticCurveTo(18, 4, 32, 18); g.quadraticCurveTo(46, 4, 60, 8); } else { g.moveTo(4, 24); g.quadraticCurveTo(18, 22, 32, 16); g.quadraticCurveTo(46, 22, 60, 24); } g.stroke(); }));
/** a few birds gliding in loose loops far away (two-frame flap) */
export class Birds {
  private s: THREE.Sprite[] = [];
  constructor(root: THREE.Object3D, n: number, private c: THREE.Vector3, private r: number, private size = 0.8) {
    for (let i = 0; i < n; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: birdT[0], transparent: true, depthWrite: false, fog: true })); sp.layers.set(NOINK); sp.scale.set(size, size / 2, 1); root.add(sp); this.s.push(sp); }
  }
  update(t: number) { this.s.forEach((sp, i) => { const w = 0.08 + 0.05 * hash(i * 3.1), a = t * w + i * 2.1, rr = this.r * (0.6 + 0.4 * hash(i * 5.3));
    sp.position.set(this.c.x + rr * Math.cos(a), this.c.y + 3 * Math.sin(t * 0.3 + i) + i * 1.5, this.c.z + rr * 0.5 * Math.sin(a)); sp.material.map = birdT[Math.floor(t * 5 + i * 0.7) % 2 === 0 || Math.sin(t * 0.7 + i) > 0.4 ? 1 : 0]; }); }
}
/** gentle sway of a tree/palm model (rotation about its base) */
export const sway = (o: THREE.Object3D, t: number, i: number, amt = 0.025) => { o.rotation.z = amt * Math.sin(t * 0.9 + i * 1.3) + amt * 0.4 * Math.sin(t * 2.3 + i); o.rotation.x = amt * 0.6 * Math.sin(t * 0.7 + i * 2.1); };
export { at, lerp };

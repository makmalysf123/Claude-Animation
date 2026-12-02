// "Telepon Pak Wayan" (126 s): the user's narration (ElevenLabs, voice/wayan/voice.wav) drives every cut; word times
// come from audio/align_words.py (out/wayan/words_mitra.json). Story told about Pak Wayan in the third person.
// Rules (docs/style-references/rekap-standar-video.md): 3D world + 2D cards, props really held, calm camera that holds
// at stops, transitions with a reason (match cut phone -> phone), text only where it lives in the world (phone screens,
// the poster, the desk calendar, the boardroom screen). No captions here.
// Shots v2 (seconds, cut exactly on the word that starts them; user notes 2026-11-27: real seating, moving hands, new
// places, living backgrounds, shimmering lamps, no repeated flashback):
//   0.00 hook, Bali beach cafe: the phone rings beside his plate      6.67 crane out over the beach + the toast
//  13.49 top-down: "Kepala Kantor"     16.87 a new place: the pool villa, down to him on the daybed (still ringing)
//  20.30 arc + thought bubbles (question -> email)     27.21 low from the water     30.36 he lets it ring, drinks raised
//  33.74 next day, dusk: the taxi in town, scooters with riders     37.15 "Sungguh?"     38.13 inside, from the dashboard
//  43.52 thumb over the red button     46.16 he answers     49.22 the news: shock     53.41 the committee, face to face
//  57.58 his calendar     63.20 FLASHBACK: the office years earlier     69.46 five days: time-lapse, commuters
//  74.64 sound settings     77.81 afraid to leave     81.04 the silent phone     84.54 the corridor     91.15 never rang
//  94.68 the mitra corner office: door lettering -> nameplate     101.40 villa at night, coffee by the fire pit
// 105.47 young Wayan alone in the office at night     109.71 villa: he smiles at the phone, his wife comes out
// 114.00 the fancy restaurant: chandelier crane, the phone slid away, the toast at "jauh", rise out; fade
import React from "react";
import * as THREE from "three";
import { continueRender, delayRender } from "remotion";
import { actAt, FPS, hash, sm } from "../../lib/acting";
import { CharSpec, Pose } from "../../lib/toon2";
import { SU, ToonCard } from "../../lib/toonCard";
import { Reel, SceneDef, SetLike, Ctx, V3 } from "../../lib/scene";
import { canvasTex, LiveTex } from "../ketindihan2/sets";
import { SpritePool, drawShockLines } from "../kopi/fx";
import { V, at, lerp, actor, cardPt, put, reach, move, hold1, dip, headW, P3, walk, goTo } from "../ladakh/rig";
import { NOINK } from "../bridge/ink";
import { loadWayan, wayanReady } from "./models";
import { Bali, SEAT_W, SEAT_I, SEAT_H, SEAT_YAW, TABLE_H } from "./bali";
import { Jalan, REAR_L, REAR_R, DRIVER, SEAT_Y } from "./jalan";
import { Kantor, WAYAN_SEAT, PHONE_AT, NAMEPLATE_AT } from "./kantor";
import { Vila, LOUNGE, LOUNGE_SEAT, CTABLE } from "./vila";
import { PasarBali, FRUIT_Z, COCO, KEEPER_X } from "./pasarbali";
import { Resto, R_SEAT_W, R_SEAT_I, R_SEAT_H, R_SEAT_YAW, R_TABLE_H, R_TABLES } from "./resto";
import { sit, seatY, gest, ARMS, walker, pacer, faceTo } from "./life";
import { mdl } from "./models";
import { WAYAN, WAYAN_MALAM, WAYAN_MUDA, ISTRI, ISTRI_MALAM, SOPIR, REKAN, STAFF, KOMITE, glassesEx, tieEx, idEx, kambojaEx, necklaceEx, both, headAt, Ex } from "./cast";

const cut = (t: number) => Math.round(t * FPS) / FPS;
const T = { hook: 0, bali: cut(6.67), top: cut(13.49), kesal: cut(16.87), resign: cut(30.36), dusk: cut(33.74), sungguh: cut(37.15), taxi: cut(38.13), thumb: cut(43.52), answer: cut(46.16), news: cut(49.22),
  komite: cut(53.41), tq: cut(20.3), tl: cut(27.21), betapa: cut(105.47), sementara: cut(109.71), jauh: cut(120.97), cal: cut(57.58), past: cut(63.2), five: cut(69.46), silent: cut(74.64), afraid: cut(77.81), forgot: cut(81.04), corridor: cut(84.54), never: cut(91.15), ignored: cut(94.68), night: cut(101.4), orbit: cut(105.47), end: cut(114.0), out: 126.0 };
export const WAYAN_FRAMES = Math.round(T.out * FPS);

// ---------------- looks ----------------
type G3 = [V3, V3, number];
type Look = Pick<SceneDef, "fog" | "dens" | "bg" | "cInf" | "env" | "exposure" | "bloom" | "sat" | "contrast" | "grade" | "near" | "far" | "ao" | "cardPull">;
const DAY: Look = { cardPull: 0.3 /* v3: cards are flat cut-outs in depth: their own seat/bench never slices through them */, fog: "#cfe0ee", dens: 0.0012, bg: "#9cc4ec", env: 0.4, exposure: 0.03, bloom: 0.5, sat: 0.18, contrast: 0.16, cInf: 3, near: 0.03, far: 2000, grade: [[0.44, 0.48, 0.58], [0.64, 0.56, 0.44], 0.24] as G3 };
const NIGHT: Look = { ...DAY, fog: "#0c1428", dens: 0.0016, bg: "#0a1224", env: 0.12, exposure: 0.04, bloom: 0.85, sat: 0.1, grade: [[0.36, 0.42, 0.62], [0.7, 0.55, 0.4], 0.3] as G3 };
const DUSK: Look = { ...NIGHT, fog: "#3a3450", dens: 0.006, bg: "#2a2a48", env: 0.2, bloom: 0.8, near: 0.02 };
const OFFICE: Look = { ...DAY, fog: "#dde4ec", dens: 0.002, env: 0.35, cInf: 2.5, near: 0.02, far: 900 };
const PAST: Look = { ...OFFICE, sat: -0.38, contrast: 0.1, exposure: 0.05, grade: [[0.5, 0.46, 0.4], [0.66, 0.57, 0.44], 0.42] as G3 }; // the flashback: faded, warm
const BOARD: Look = { ...OFFICE, sat: 0.1 };

// ---------------- props + hands + effects shared by every set ----------------
type Screen = "call" | "talk" | "dark" | "lock" | "sound" | "calendar" | "none";
type FX = { cup: THREE.Object3D; tcup: THREE.Object3D; saucer: THREE.Object3D; phone: THREE.Group; scr: LiveTex; hands: THREE.Mesh[]; bubble: THREE.Sprite; bub: LiveTex; rings: SpritePool; glow: THREE.PointLight; shock: SpritePool };
const ringT = canvasTex(128, 128, (g) => { g.strokeStyle = "rgba(255,255,255,0.95)"; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 52, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(64, 64, 52, Math.PI - 0.9, Math.PI + 0.9); g.stroke(); });
const addFx = (R: THREE.Object3D): FX => {
  const hand = () => { const h = new THREE.Mesh(new THREE.SphereGeometry(17 * SU, 20, 14), new THREE.MeshBasicMaterial({ color: "#191514" })); h.visible = false; h.renderOrder = 10; h.layers.set(NOINK); R.add(h); return h; };
  const scr = new LiveTex(360, 760), phone = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.152, 0.009), new THREE.MeshStandardMaterial({ color: "#1c1d22", roughness: 0.3, metalness: 0.4 })); phone.add(body); // a modern slab phone (own geometry: screen size exact)
  const sm2 = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.144), new THREE.MeshBasicMaterial({ map: scr.tex, toneMapped: false })); sm2.position.z = 0.0047; phone.add(sm2);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.148), new THREE.MeshStandardMaterial({ color: "#2a3a4a", roughness: 0.35, metalness: 0.3 })); back.position.z = -0.0047; back.rotation.y = Math.PI; phone.add(back);
  const cam = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.002, 16).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#0a0a0c", roughness: 0.1 })); cam.position.set(-0.022, 0.058, -0.0055); phone.add(cam);
  phone.traverse((x) => { (x as THREE.Mesh).castShadow = true; }); R.add(phone);
  const bub = new LiveTex(512, 512), bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: bub.tex, transparent: true, depthTest: false, toneMapped: false })); bubble.layers.set(NOINK); bubble.renderOrder = 20; bubble.visible = false; R.add(bubble);
  const glow = new THREE.PointLight("#bcd8ff", 0, 0.9, 2); R.add(glow);
  const cup = mdl("coffee", 1.15); cup.visible = false; R.add(cup);
  const tcup = mdl("cup", 1.15), saucer = mdl("saucer", 1.1); tcup.visible = saucer.visible = false; R.add(tcup, saucer); // a real coffee cup + saucer (v3: "kopinya di cangkir")
  return { cup, tcup, saucer, phone, scr, hands: [0, 1, 2, 3].map(hand), bubble, bub, rings: new SpritePool(R, ringT, 12, true, "#ffffff"), glow, shock: new SpritePool(R, ringT, 4, true, "#ffe08a") };
};
const fxBegin = (F: FX) => { F.cup.visible = F.tcup.visible = F.saucer.visible = false; F.rings.begin(); F.shock.begin(); F.hands.forEach((h) => (h.visible = false)); F.phone.visible = false; F.bubble.visible = false; F.glow.intensity = 0; };
const fxEnd = (F: FX) => { F.rings.end(); F.shock.end(); };
const hold = (F: FX, i: number, p: THREE.Vector3, cam: THREE.Camera, sc = 1) => { const h = F.hands[i]; h.position.copy(p).addScaledVector(cam.position.clone().sub(p).normalize(), 0.012 * sc); h.scale.setScalar(sc); h.visible = true; };

/** the phone's screen, drawn from what it shows and the time */
const screen = (F: FX, s: Screen, t: number) => {
  const pulse = Math.floor(t * 4) % 2, key = s + (s === "call" ? pulse : s === "talk" ? Math.floor(t) : "");
  F.scr.draw(key, (g, w, h) => {
    if (s === "dark" || s === "none") { g.fillStyle = "#050608"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,0.05)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.6, 0); g.lineTo(0, h * 0.4); g.fill(); return; }
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#1a2a4a"); bg.addColorStop(1, "#0a1020"); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.fillStyle = "#fff";
    if (s === "call" || s === "talk") {
      g.font = "26px Arial"; g.fillStyle = "#a8b8d8"; g.fillText(s === "call" ? "Panggilan masuk" : "00:" + String(Math.min(59, Math.floor(t) + 3)).padStart(2, "0"), w / 2, 120);
      g.fillStyle = "#3a5a8a"; g.beginPath(); g.arc(w / 2, 250, 78 + (s === "call" ? pulse * 6 : 0), 0, 7); g.fill(); g.fillStyle = "#dfe8f6"; g.font = "bold 84px Arial"; g.fillText("KK", w / 2, 280);
      g.fillStyle = "#fff"; g.font = "bold 46px Arial"; g.fillText("Kepala", w / 2, 410); g.fillText("Kantor", w / 2, 462);
      if (s === "call") { for (const [x, c, rot] of [[90, "#e8443a", 2.35], [270, "#34c45a", 0]] as [number, string, number][]) { g.fillStyle = c; g.beginPath(); g.arc(x, 640, 50, 0, 7); g.fill(); g.save(); g.translate(x, 640); g.rotate(rot); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(-26, -8, 52, 16, 8); g.fill(); g.fillRect(-26, -8, 10, 22); g.fillRect(16, -8, 10, 22); g.restore(); } }
      else { g.fillStyle = "#e8443a"; g.beginPath(); g.arc(w / 2, 640, 50, 0, 7); g.fill(); }
    } else if (s === "lock") { g.font = "bold 120px Arial"; g.fillText("12.05", w / 2, 230); g.font = "28px Arial"; g.fillStyle = "#a8b8d8"; g.fillText("Jumat, 16", w / 2, 280);
      g.fillStyle = "rgba(255,255,255,0.1)"; g.beginPath(); g.roundRect(30, 360, w - 60, 90, 18); g.fill(); g.fillStyle = "#c8d4e8"; g.font = "26px Arial"; g.fillText("Tidak ada notifikasi", w / 2, 415); }
    else if (s === "sound") { g.textAlign = "left"; g.font = "bold 38px Arial"; g.fillText("Suara", 30, 90); const row = (y: number, label: string, on: boolean) => { g.fillStyle = "rgba(255,255,255,0.08)"; g.beginPath(); g.roundRect(20, y - 50, w - 40, 84, 16); g.fill(); g.fillStyle = "#fff"; g.font = "30px Arial"; g.fillText(label, 40, y + 2);
        g.fillStyle = on ? "#34c45a" : "#5a6070"; g.beginPath(); g.roundRect(w - 130, y - 26, 84, 46, 23); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(on ? w - 70 : w - 106, y - 3, 19, 0, 7); g.fill(); };
      row(200, "Mode senyap", false); row(310, "Getar", true); g.fillStyle = "#fff"; g.font = "30px Arial"; g.fillText("Volume dering", 40, 430); g.fillStyle = "#5a6070"; g.fillRect(40, 470, w - 80, 10); g.fillStyle = "#4a9aff"; g.fillRect(40, 470, w - 80, 10); g.beginPath(); g.arc(w - 40, 475, 20, 0, 7); g.fill();
      g.font = "bold 34px Arial"; g.fillStyle = "#4a9aff"; g.fillText("MAKS", 40, 540); }
    else if (s === "calendar") { g.font = "bold 36px Arial"; g.fillText("Kalender", w / 2, 70); const days = ["S", "S", "R", "K", "J", "S", "M"]; g.font = "22px Arial"; g.fillStyle = "#8a9ab8"; days.forEach((d, i) => g.fillText(d, 40 + i * 47, 130));
      for (let i = 0; i < 35; i++) { const d = i - 1, x = 40 + (i % 7) * 47, y = 180 + Math.floor(i / 7) * 62; if (d < 1 || d > 30) continue; const today = d === 9, meet = d === 23;
        if (today) { g.fillStyle = "#4a9aff"; g.beginPath(); g.arc(x, y - 8, 22, 0, 7); g.fill(); } if (meet) { g.strokeStyle = "#e8443a"; g.lineWidth = 5; g.beginPath(); g.arc(x, y - 8, 24, 0, 7); g.stroke(); }
        g.fillStyle = "#fff"; g.font = (today || meet ? "bold " : "") + "24px Arial"; g.fillText(String(d), x, y); }
      g.fillStyle = "rgba(232,68,58,0.18)"; g.beginPath(); g.roundRect(24, 520, w - 48, 120, 16); g.fill(); g.fillStyle = "#e8443a"; g.fillRect(24, 520, 8, 120); g.textAlign = "left"; g.fillStyle = "#fff"; g.font = "bold 28px Arial"; g.fillText("Rapat Komite Global", 50, 568); g.fillStyle = "#c8d4e8"; g.font = "24px Arial"; g.fillText("Tanggal 23 (2 minggu lagi)", 50, 610); }
  });
};
/** phone lying flat on a surface at p (screen up), turned by yaw; ringing = buzz + ring waves + screen light */
const phoneFlat = (F: FX, p: THREE.Vector3, yaw: number, s: Screen, t: number, ring: boolean) => {
  F.phone.visible = true; screen(F, s, t); const bz = ring ? 0.0018 * Math.sin(t * 190) * (Math.sin(t * 9) > -0.3 ? 1 : 0) : 0;
  F.phone.position.copy(p).add(V(bz, 0.0045, bz * 0.6)); F.phone.rotation.set(-Math.PI / 2, 0, yaw + bz * 3);
  if (ring) ringWaves(F, p.clone().add(V(0, 0.01, 0)), t, 0.16);
  if (s !== "dark" && s !== "none") { F.glow.position.copy(p).add(V(0, 0.12, 0)); F.glow.intensity = 0.05; }
};
/** phone held at p, screen turned to face `face` (usually the camera), tilted by tilt */
const phoneAt = (F: FX, p: THREE.Vector3, face: THREE.Vector3, s: Screen, t: number, ring: boolean, roll = 0) => {
  F.phone.visible = true; screen(F, s, t); const bz = ring ? 0.0015 * Math.sin(t * 190) * (Math.sin(t * 9) > -0.3 ? 1 : 0) : 0;
  F.phone.position.copy(p).add(V(bz, 0, 0)); F.phone.lookAt(face); F.phone.rotateZ(roll);
  if (ring) ringWaves(F, p, t, 0.13); if (s !== "dark" && s !== "none") { F.glow.position.copy(p).addScaledVector(face.clone().sub(p).normalize(), 0.1); F.glow.intensity = 0.1; }
};
const ringWaves = (F: FX, p: THREE.Vector3, t: number, size: number) => { for (let k = 0; k < 3; k++) { const u = ((t * 1.4 + k / 3) % 1 + 1) % 1; if (Math.sin(t * 9) < -0.3) continue; F.rings.add(p, size * (0.6 + 1.6 * u), 0.85 * (1 - u)); } };

/** a thought bubble beside the head: kind = what is drawn inside; k = 0..1 appear */
type Thought = "tanya" | "surel" | "libur";
const bubble = (F: FX, c: ToonCard, S: CharSpec, P: Pose, cam: THREE.Camera, kind: Thought, k: number, side = 1) => {
  if (k <= 0.01) return; const hw = headW(c, S, P), right = V(1, 0, 0).applyQuaternion(cam.quaternion), up = V(0, 1, 0).applyQuaternion(cam.quaternion), sz = 0.62 * (0.6 + 0.4 * sm(k));
  F.bubble.visible = true; F.bubble.position.copy(hw).addScaledVector(right, side * 0.42).addScaledVector(up, 0.42); F.bubble.scale.set(sz, sz, 1); (F.bubble.material as THREE.SpriteMaterial).opacity = Math.min(1, k * 1.5);
  F.bub.draw(kind + side, (g, w) => {
    g.clearRect(0, 0, w, w); g.fillStyle = "#fdfcf8"; g.strokeStyle = "#16141a"; g.lineWidth = 9;
    const cloud = () => { g.beginPath(); for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2, x = 256 + 190 * Math.cos(a), y = 210 + 140 * Math.sin(a); g.moveTo(x + 52, y); g.arc(x, y, 52, 0, 7); } g.ellipse(256, 210, 190, 140, 0, 0, 7); };
    cloud(); g.stroke(); cloud(); g.fill();
    for (const [x, y, r] of [[256 - side * 120, 400, 30], [256 - side * 175, 455, 18]] as [number, number, number][]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); }
    g.save(); g.translate(256, 210);
    if (kind === "tanya") { g.fillStyle = "#4a9aff"; g.beginPath(); g.roundRect(-120, -80, 240, 130, 30); g.fill(); g.beginPath(); g.moveTo(-60, 46); g.lineTo(-90, 95); g.lineTo(-20, 46); g.fill(); g.fillStyle = "#fff"; g.font = "bold 120px Arial"; g.textAlign = "center"; g.fillText("?", 0, 30); }
    else if (kind === "surel") { g.fillStyle = "#fff"; g.strokeStyle = "#16141a"; g.lineWidth = 8; g.beginPath(); g.rect(-130, -80, 260, 170); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-130, -80); g.lineTo(0, 20); g.lineTo(130, -80); g.stroke(); g.fillStyle = "#e8443a"; g.beginPath(); g.arc(110, -78, 36, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "bold 44px Arial"; g.textAlign = "center"; g.fillText("@", 110, -62); }
    else { g.fillStyle = "#f4c23a"; g.beginPath(); g.arc(70, -50, 44, 0, 7); g.fill(); g.fillStyle = "#3aa0d8"; g.fillRect(-150, 40, 300, 50); g.fillStyle = "#e8d4a0"; g.fillRect(-150, 30, 300, 16);
      g.strokeStyle = "#6a4a2a"; g.lineWidth = 12; g.beginPath(); g.moveTo(-80, 40); g.quadraticCurveTo(-90, -30, -60, -90); g.stroke(); g.fillStyle = "#3a8a3a"; for (let i = 0; i < 5; i++) { g.save(); g.translate(-60, -90); g.rotate(-2.4 + i * 0.6); g.beginPath(); g.ellipse(45, 0, 50, 14, 0, 0, 7); g.fill(); g.restore(); } }
    g.restore();
  });
};

// ---------------- sets ----------------
type K = SetLike & { fx: FX };
const withFx = <S extends SetLike>(mk: () => S) => () => { const k = mk() as S & { fx: FX }; k.fx = addFx(k.root); return k as unknown as SetLike; };
const KX = (cx: Ctx) => cx.set as unknown as K;
const bali = (night = false) => withFx(() => new Bali({ night }) as unknown as SetLike);
const vila = (night = false) => withFx(() => new Vila({ night }) as unknown as SetLike);
const resto = () => withFx(() => new Resto() as unknown as SetLike);
const jalanIn = (noFrontLeft = false) => withFx(() => new Jalan({ mode: "inside", noFrontLeft }) as unknown as SetLike);
const kantor = (o: ConstructorParameters<typeof Kantor>[0]) => withFx(() => new Kantor(o) as unknown as SetLike);
type Lit = "day" | "night" | "dusk" | "in";
const lit = (c: ToonCard, w: Lit) => { if (w === "day") { c.shade = 0.4; c.liftCol = "255,236,206"; c.shadeCol = "60,80,150"; } else if (w === "night") { c.shade = 0.5; c.liftCol = "255,206,150"; c.shadeCol = "30,40,90"; } else if (w === "dusk") { c.shade = 0.58; c.liftCol = "255,196,140"; c.shadeCol = "40,40,92"; } else { c.shade = 0.36; c.liftCol = "255,240,220"; c.shadeCol = "70,80,130"; } };
const tame = (P: Pose): Pose => ({ ...P, head: { ...P.head, sx: Math.min(P.head.sx, 1.04), sy: Math.min(P.head.sy, 1.06) } });
const shockEx = (S: CharSpec, k: number): Ex => (g, P) => { if (k <= 0.01) return; const [x, y] = headAt(S, P); drawShockLines(g, x, y - S.R * 0.1, S.R, k); };
const wEx = (S: CharSpec, extra?: Ex) => both(glassesEx(S), extra);
const iEx = (S: CharSpec, night = false) => both(kambojaEx(S, 1), night && necklaceEx(S));

/** a camera that looks at `look` from distance d, turned by yaw (deg, 0 = from +z, 90 = from +x) and raised by pitch (deg) */
const shot = (look: V3, yaw: number, pitch: number, d: number, fov: number): P3 => { const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180; return { pos: [look[0] + d * Math.sin(a) * Math.cos(b), look[1] + d * Math.sin(b), look[2] + d * Math.cos(a) * Math.cos(b)], look, fov }; };
const aim = (cx: Ctx, p: P3) => { const c = cx.cam; c.position.set(...p.pos); c.up.set(0, 1, 0); c.lookAt(...p.look); c.fov = p.fov ?? 40; c.updateProjectionMatrix(); c.updateMatrixWorld(); };
const topDown = (cx: Ctx, at3: THREE.Vector3, h: number, roll: number) => { const c = cx.cam; c.position.set(at3.x, at3.y + h, at3.z + 0.005); c.up.set(0, 0, -1); c.lookAt(at3); c.rotateZ(roll); c.updateMatrixWorld(); };

const HPI = Math.PI / 2;
type Spot = [number, number];
type Two = { W: CharSpec; I: CharSpec; QW: Pose; QI: Pose; sw: Spot; si: Spot; seat: number; night: boolean };
const camRight = (cx: Ctx) => V(1, 0, 0).applyQuaternion(cx.cam.quaternion);
/** which hand (0 screen-left, 1 screen-right) is nearer to T for a person at (x, z) */
const handTo = (cx: Ctx, x: number, z: number, T: THREE.Vector3): 0 | 1 => (T.clone().sub(V(x, T.y, z)).dot(camRight(cx)) > 0 ? 1 : 0);
/** a couple seated face to face (Wayan faces wYaw, his wife iYaw) */
const pair = (cx: Ctx, night: boolean, PW: Pose, PIs: Pose, sw: Spot, si: Spot, seat: number, wYaw: number, iYaw: number, l: Lit, exW?: Ex, turnK = 0.45): Two => {
  const W = night ? WAYAN_MALAM : WAYAN, I = night ? ISTRI_MALAM : ISTRI; lit(cx.card(0), l); lit(cx.card(1), l);
  const QW = sit(cx.card(0), W, tame(PW), sw[0], sw[1], cx, seat, wYaw, wEx(W, exW), turnK), QI = sit(cx.card(1), I, PIs, si[0], si[1], cx, seat, iYaw, iEx(I, night), turnK);
  return { W, I, QW, QI, sw, si, seat, night };
};
/** person ci of the pair holds glass/cup `o` at T (the hand wraps its upper half) */
const holdObj = (cx: Ctx, F: FX, C: Two, ci: 0 | 1, o: THREE.Object3D, T: THREE.Vector3, w = 1, top = 0.07) => {
  o.position.copy(T); const hand = T.clone().add(V(0, top, 0)), [S, Q, sp, ex] = ci ? [C.I, C.QI, C.si, iEx(C.I, C.night)] : [C.W, C.QW, C.sw, wEx(C.W)];
  reach(cx.card(ci), S, Q, handTo(cx, sp[0], sp[1], hand), hand, sp[0], sp[1], cx, seatY(S, C.seat), ex, w); hold(F, ci, hand, cx.cam, 0.8);
};
/** both lift their glasses from rest to meet at the middle (u 0..1) */
const toast = (cx: Ctx, F: FX, G: THREE.Group[], C: Two, u: number, rest: [THREE.Vector3, THREE.Vector3], top: [THREE.Vector3, THREE.Vector3]) => {
  ([0, 1] as const).forEach((ci) => { const b = rest[ci].clone().lerp(top[ci], sm(u)); G[ci].position.copy(b); if (u > 0.02) holdObj(cx, F, C, ci, G[ci], b, Math.min(1, u * 3)); });
};
/** a point in front of a seated person's chest, a little to the side s (screen) — where a held drink sits */
const chest = (cx: Ctx, ci: number, S: CharSpec, Q: Pose, s: number, dy = -0.42) => { const h = headW(cx.card(ci), S, Q); return h.add(V(0, dy, 0)).addScaledVector(camRight(cx), s * 0.13).addScaledVector(cx.cam.position.clone().sub(h).setY(0).normalize(), 0.12); };

// ---------------- extras ----------------
const talkA = (seed: number, look: [number, number], moods: ("story" | "laugh" | "neutral" | "smug")[] = ["story", "laugh", "story", "neutral"]) =>
  gest(seed, moods.map((m, i) => ({ t: i * 2.6 + hash(seed) * 1.5, mood: m, look })), 0, 30, 1.3, ARMS.talk);
const GA = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => talkA(300 + i, [i % 2 ? -0.6 : 0.6, 0]));
const WALK = actor(390, [{ t: 0, mood: "neutral", look: [0, 0] }]), WALK2 = actor(391, [{ t: 0, mood: "story", look: [0.3, 0], arms: ["chest", "rest"] }]);
/** Bali deck: two tables of guests talking with their hands, a waiter crossing the deck */
const baliLife = (cx: Ctx, t: number, from: number, night: boolean) => {
  const L: Lit = night ? "night" : "day";
  ([[[-2.5, -2.1], 4, 5], [[2.5, -2.0], 6, 7]] as [Spot, number, number][]).forEach(([[x, z], a, b], k) => {
    const ca = cx.card(from + k * 2), cb = cx.card(from + k * 2 + 1); lit(ca, L); lit(cb, L);
    sit(ca, STAFF[a], actAt(GA[k * 2], t), x + SEAT_W[0], z + SEAT_W[1], cx, SEAT_H, SEAT_YAW, idNo); sit(cb, STAFF[b], actAt(GA[k * 2 + 1], t), x + SEAT_I[0], z + SEAT_I[1], cx, SEAT_H, -SEAT_YAW, idNo); });
  const cw = cx.card(from + 4); lit(cw, L); pacer(cw, STAFF[2], actAt(WALK2, t), t, 6.5, 2.0, [-5.4, -1.25], [5.4, -1.25], cx); // v3: clear behind the couple's chairs, in front of the back tables
};
const idNo: Ex | undefined = undefined;
/** office colleagues at their desks (they face -z like young Wayan); on(i) false = away */
const DESKS: Spot[] = [[-1.6, 0.62], [1.6, 0.62], [-3.2, 0.62], [3.2, 0.62], [-1.6, 3.42], [1.6, 3.42], [-3.2, 3.42], [3.2, 3.42], [0, -1.98], [-1.6, -1.98], [1.6, -1.98]];
const OA = DESKS.map((_, i) => gest(140 + i, [{ t: 0, mood: "neutral", look: [0, -0.2] }, { t: 2 + i * 0.7, mood: i % 3 ? "story" : "neutral", look: [i % 2 ? 0.5 : -0.5, 0] }], 0, 30, 1.8, i % 2 ? ARMS.talk : ARMS.seated));
const deskTop = (cx: Ctx, from: number, t: number, n = DESKS.length) => DESKS.slice(0, n).forEach(([x, z], i) => { const c = cx.card(from + i), S = STAFF[i % STAFF.length]; lit(c, "in"); sit(c, S, actAt(OA[i], t), x, z, cx, 0.45, Math.PI, idEx(S, "#3a7a5a")); });
/** someone walks along an office aisle (z) between t0 and t1 */
const aisle = (cx: Ctx, c: ToonCard, S: CharSpec, t: number, t0: number, t1: number, z: number, xa: number, xb: number) => { lit(c, "in"); walker(c, S, actAt(WALK2, t), t, t0, t1, [xa, z], [xb, z], cx, idEx(S, "#3a7a5a")); };

// =============================== BALI, DAY ===============================
const PHONE_T = V(-0.13, TABLE_H, 0.25), PHONE_YAW = 1.25; // Wayan's phone: on the cloth by his plate, clear of the knife and the cake
const SW: Spot = SEAT_W, SI: Spot = SEAT_I;
const baliPair = (cx: Ctx, night: boolean, PW: Pose, PIs: Pose, exW?: Ex) => pair(cx, night, PW, PIs, SW, SI, SEAT_H, SEAT_YAW, -SEAT_YAW, night ? "night" : "day", exW);
const baliToast = (cx: Ctx, F: FX, C: Two, u: number) => { const G = (cx.set as unknown as { glasses: THREE.Group[] }).glasses, y = TABLE_H + 0.002;
  toast(cx, F, G, C, u, [V(-0.36, y, 0), V(0.36, y, 0)], [V(-0.06, TABLE_H + 0.27, -0.22), V(0.06, TABLE_H + 0.27, -0.22)]); };
const AW1 = gest(11, [{ t: 0, mood: "neutral", look: [0.4, 0.55] }, { t: 0.9, mood: "suspicious", look: [0.45, 0.6] }, { t: 3.2, mood: "neutral", look: [0.7, 0.05] }, { t: 4.3, mood: "story", look: [0.75, 0] }], 3.3, 7, 1.2, ARMS.talk);
const AI1 = gest(12, [{ t: 0, mood: "story", look: [-0.7, 0.05] }, { t: 3.3, mood: "laugh", look: [-0.7, 0] }, { t: 4.4, mood: "story", look: [-0.7, 0] }], 0, 7, 1.1, ARMS.talk);
const S1_A: P3 = { pos: [0.3, 1.02, 1.0], look: [-0.4, 1.0, -0.4], fov: 60 }, S1_B = shot([0, 1.02, 0.06], 30, 8, 2.8, 55);
const S1: SceneDef = { // HOOK: the phone rings in the foreground, Wayan frowns at it, then the camera pulls back to the couple + the deck
  from: T.hook, to: T.bali, ...DAY,
  mk: bali(), keys: [...hold1(0, 2.3, S1_A, [0.02, 0, 0.03]), ...move(2.3, T.bali - T.hook, [{ ...S1_A, pos: [0.32, 1.02, 1.03] }, S1_B])],
  focus: (t) => (t < 1.0 ? [PHONE_T.x, PHONE_T.y, PHONE_T.z] : t < 2.3 ? [-0.62, 1.2, 0.06] : [0, 1.1, 0.06]),
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); baliPair(cx, false, actAt(AW1, t), actAt(AI1, t)); baliLife(cx, t, 2, false); phoneFlat(F, PHONE_T, PHONE_YAW, "call", t, true); fxEnd(F); },
};
const AW2 = gest(21, [{ t: 0, mood: "story", look: [0.75, 0] }, { t: 4.6, mood: "laugh", look: [0.7, 0] }], 0, 4.4, 1.3, ARMS.talk);
const AI2 = gest(22, [{ t: 0, mood: "laugh", look: [-0.7, 0] }, { t: 2.5, mood: "story", look: [-0.7, 0] }, { t: 4.6, mood: "laugh", look: [-0.7, 0] }], 0, 4.4, 1.2, ARMS.talk);
const S2: SceneDef = { // crane out over the beach (Bali), then glide back in to the cake and a toast ("hari jadi pernikahan")
  from: T.bali, to: T.top, ...DAY, mk: bali(),
  keys: move(0, T.top - T.bali, [S1_B, { pos: [3.2, 4.2, 6.5], look: [-0.5, 0.6, -6], fov: 50 }, { pos: [1.2, 2.0, 4.2], look: [0, 0.9, 0], fov: 52 }, shot([0, 1.0, 0.0], 0, 10, 3.1, 55)]),
  focus: (t) => (t > 4.5 ? [0, 1.0, 0.06] : [0, 1, -2]),
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); const C = baliPair(cx, false, actAt(AW2, t), actAt(AI2, t)); baliLife(cx, t + 6.7, 2, false);
    phoneFlat(F, PHONE_T, PHONE_YAW, "dark", t, false); const u = at(t, 4.6, 5.3) * (1 - at(t, 6.2, 6.8)); baliToast(cx, F, C, u); fxEnd(F); },
};
const S3: SceneDef = { // top-down on the ringing phone: "Kepala Kantor"
  from: T.top, to: T.kesal, ...DAY, exposure: -0.22, bloom: 0.25, mk: bali(),
  keys: [{ t: 0, pos: [0, 2, 0], look: [0, 0, 0], fov: 46 }], focus: () => [PHONE_T.x, PHONE_T.y, PHONE_T.z],
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); topDown(cx, PHONE_T, 0.55 - 0.08 * sm(t / 3.4), -0.3); baliPair(cx, false, actAt(AW2, 0), actAt(AI2, 0)); phoneFlat(F, PHONE_T, PHONE_YAW, "call", t, true); fxEnd(F); },
};

// =============================== THE BALI MARKET, DAY (annoyed; the thought bubbles) ===============================
// v3 (user note 2026-11-27: the pool villa looked broken; "just walking through a normal Bali market"). The two walk up
// the lane with the phone ringing in his hand, stop at the fruit stall; she buys two young coconuts; his thoughts pop up;
// at "resign" he drops the still-ringing phone in his pocket, takes his coconut and they toast. Everyone stands or walks
// inside the lane, nobody near a counter but the keepers behind them.
const pasar = () => withFx(() => new PasarBali() as unknown as SetLike);
const M0 = T.kesal, MW: Spot = [0.6, 3.05], MI: Spot = [1.45, 3.35];
type Step = { x: number; z: number; moving: boolean; ph: number };
/** a walk along straight legs [a, b, c...] with arrival times; the step phase runs on across the legs */
const legs = (t: number, pts: [number, number][], ts: number[]): Step => {
  let done = 0; for (let i = 0; i < pts.length - 1; i++) { const L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    if (t < ts[i + 1] || i === pts.length - 2) { const u = at(t, ts[i], ts[i + 1]), d = done + L * u; return { x: lerp(pts[i][0], pts[i + 1][0], u), z: lerp(pts[i][1], pts[i + 1][1], u), moving: u > 0.001 && u < 0.999, ph: d / 0.62 }; }
    done += L; }
  return { x: pts[0][0], z: pts[0][1], moving: false, ph: 0 };
};
const wayAt = (t: number) => legs(t, [[MW[0], -0.4], MW], [M0, M0 + 3.75]);
const istAt = (t: number) => legs(t, [[1.2, -0.1], [1.2, 2.9], MI], [M0, M0 + 3.35, M0 + 4.1]);
const AWM = gest(41, [{ t: 0, mood: "suspicious", look: [0.35, 0.5] }, { t: 0.5, mood: "angry", look: [0.35, 0.55] }, { t: 3.5, mood: "suspicious", look: [-0.3, -0.25] }, { t: 6.6, mood: "angry", look: [0.3, 0.45] },
  { t: 8.2, mood: "suspicious", look: [-0.3, -0.25] }, { t: 10.4, mood: "smug", look: [-0.4, -0.15] }, { t: 13.5, mood: "neutral", look: [0.35, 0.55] }, { t: 14.3, mood: "story", look: [0.7, 0] }, { t: 15.2, mood: "laugh", look: [0.7, 0] }], 4, 13, 1.6, ARMS.calm);
const AIM = gest(42, [{ t: 0, mood: "story", look: [-0.6, 0] }, { t: 3.6, mood: "laugh", look: [0.7, -0.1] }, { t: 5.2, mood: "story", look: [0.7, -0.05] }, { t: 8.5, mood: "worried", look: [-0.6, 0.1] },
  { t: 11, mood: "neutral", look: [-0.6, 0] }, { t: 14.2, mood: "laugh", look: [-0.7, 0] }], 0, 4, 1.4, ARMS.talk);
const KEEP_A = actor(43, [{ t: 0, mood: "story", look: [-0.7, 0], arms: ["open", "rest"] }, { t: 4.5, mood: "laugh", look: [-0.7, 0], arms: ["rest", "rest"] }, { t: 6.5, mood: "story", look: [-0.7, 0], arms: ["rest", "open"] }, { t: 9, mood: "neutral", look: [-0.6, 0], arms: ["clasp", "clasp"] }]);
/** market life: stall keepers behind their counters, people strolling up and down the lane (only |x| < 1.3) */
const KEEPERS: [number, number, number][] = [[1, FRUIT_Z, 2], [-1, 0.8, 0], [-1, 6.0, 4], [1, -1.8, 6], [-1, -7.0, 3], [1, -9.6, 5], [-1, -12.2, 1]];
const STROLL: [number, number, number, number][] = [ // x, start time, direction (-1 = away from +z), who (KOMITE = tourists, STAFF = locals)
  [-1.2, 9.0, -1, 100], [-0.4, 13.0, -1, 4], [-1.2, 19.5, -1, 102], [-0.8, -6.0, 1, 103], [-0.4, 22.5, -1, 7], [-0.8, 4.0, 1, 104], [-1.2, 27.0, -1, 3]];
const pasarLife = (cx: Ctx, t: number, from: number) => {
  KEEPERS.forEach(([s, z, w], k) => { const c = cx.card(from + k), S = STAFF[w]; lit(c, "day"); const P = actAt(k ? gest(440 + k, [{ t: 0, mood: k % 2 ? "neutral" : "smug", look: [-s * 0.6, 0] }], 0, 40, 2.2, ARMS.calm) : KEEP_A, t - M0);
    put(c, S, P, s * KEEPER_X, z, cx, 0); });
  STROLL.forEach(([x, t0, dir, who], k) => { const c = cx.card(from + KEEPERS.length + k), S = who >= 100 ? KOMITE[who - 100] : STAFF[who]; lit(c, "day");
    const za = dir < 0 ? 13 : -20, zb = dir < 0 ? -20 : 13; walker(c, S, actAt(k % 2 ? WALK : WALK2, t), t, t0, t0 + 33 / 0.85, [x, za], [x, zb], cx); });
};
/** the whole market moment at absolute time t: who walks/stands where, the phone, the coconuts, the thought bubble */
const marketAct = (cx: Ctx, t: number, bubSide: number) => {
  const F = KX(cx).fx, M = cx.set as unknown as PasarBali, cw = cx.card(0), ci = cx.card(1), W = WAYAN, I = ISTRI; fxBegin(F); lit(cw, "day"); lit(ci, "day");
  const pw = wayAt(t), pi = istAt(t); let QW = goTo(tame(actAt(AWM, t - M0)), pw), QI = goTo(actAt(AIM, t - M0), pi);
  put(cw, W, QW, pw.x, pw.z, cx, 0, wEx(W)); put(ci, I, QI, pi.x, pi.z, cx, 0, iEx(I));
  const W_R = chest(cx, 0, W, QW, 0.6, -0.4), I_L = chest(cx, 1, I, QI, -0.6, -0.4), I_R = chest(cx, 1, I, QI, 0.6, -0.4), hw = headW(cw, W, QW);
  const pocket = hw.clone().add(V(0, -0.8, 0)).addScaledVector(camRight(cx), 0.17).addScaledVector(cx.cam.position.clone().sub(hw).setY(0).normalize(), 0.08);
  const mid = W_R.clone().lerp(I_L, 0.5), r = camRight(cx), topW = mid.clone().add(V(0, 0.3, 0)).addScaledVector(r, -0.055), topI = mid.clone().add(V(0, 0.3, 0)).addScaledVector(r, 0.055);
  const K1 = V(...COCO[0]), K2 = V(...COCO[1]), L = (a: THREE.Vector3, b: THREE.Vector3, t0: number, t1: number) => a.clone().lerp(b, sm(at(t, t0, t1)));
  const up = at(t, 32.0, 32.26) * (1 - at(t, 32.85, 33.35));
  // coconut 1: counter -> her right hand -> her left hand -> handed to him -> the toast
  const c1 = t < 22.4 ? K1 : t < 23.0 ? L(K1, I_R, 22.4, 23.0) : t < 31.1 ? L(I_R, I_L, 23.0, 23.35) : t < 31.5 ? L(I_L, mid, 31.1, 31.5) : L(L(mid, W_R, 31.5, 31.9), topW, 32.0, 32.26).lerp(W_R, 0) ;
  const c1b = t >= 32.0 ? W_R.clone().lerp(topW, sm(up)) : c1, c2 = t < 23.9 ? K2 : L(K2, I_R, 23.9, 24.5).lerp(topI, sm(up));
  M.drinks[0].position.copy(c1b); M.drinks[1].position.copy(c2);
  const grip = (p: THREE.Vector3) => p.clone().add(V(0, -0.005, 0)).addScaledVector(cx.cam.position.clone().sub(p).normalize(), 0.07); // on the coconut's near side, so the hand shows
  // her hands (index 1 = screen right, towards the counter; 0 = screen left, towards him)
  const rH = t < 22.0 ? null : t < 23.25 ? { p: grip(c1b), w: at(t, 22.0, 22.4) } : t < 23.5 ? null : { p: grip(c2), w: at(t, 23.5, 23.9) };
  const lH = t >= 23.1 && t < 31.55 ? { p: grip(c1b), w: 1 } : null;
  if (rH) { QI = reach(ci, I, QI, 1, rH.p, pi.x, pi.z, cx, 0, iEx(I), rH.w); if (rH.w > 0.95) hold(F, 3, rH.p, cx.cam, 0.8); }
  if (lH) { QI = reach(ci, I, QI, 0, lH.p, pi.x, pi.z, cx, 0, iEx(I)); hold(F, 2, lH.p, cx.cam, 0.8); }
  // his right hand: the ringing phone, into the pocket at "resign", then the coconut
  const PH0 = 30.52, PH1 = 31.02;
  if (t < PH1) { const p = t < PH0 ? W_R : L(W_R, pocket, PH0, PH1); QW = reach(cw, W, QW, 1, p, pw.x, pw.z, cx, 0, wEx(W)); hold(F, 0, p, cx.cam, 0.8);
    phoneAt(F, p, hw.clone().lerp(cx.cam.position, 0.6), "call", t, true, -0.15); }
  else { ringWaves(F, pocket, t, 0.1); if (t > 31.2) { const p = grip(c1b); QW = reach(cw, W, QW, 1, p, pw.x, pw.z, cx, 0, wEx(W), at(t, 31.2, 31.5)); if (t > 31.5) hold(F, 0, p, cx.cam, 0.8); } }
  if (bubSide) { const b = kTanya(t); bubble(F, cw, W, QW, cx.cam, b.kind, b.k, bubSide); }
  pasarLife(cx, t, 2); fxEnd(F);
};
const kTanya = (t: number) => { const tq = T.tq, te = 23.45, tl = T.tl, tz = T.resign - 0.3, k = at(t, tq, tq + 0.35) * (1 - at(t, tz - 0.3, tz)) * (Math.abs(t - te) < 0.12 || Math.abs(t - tl) < 0.12 ? 0.7 : 1);
  return { kind: (t < te ? "tanya" : t < tl ? "surel" : "libur") as Thought, k }; };
const mFocus = (t: number): V3 => { const p = wayAt(t); return [p.x, 1.45, p.z]; };
const S4a: SceneDef = { // a new place: high over the market lane, coming down in front of the two as they walk up it, the phone ringing in his hand
  from: T.kesal, to: T.tq, ...DAY, cardPull: 0 /* standing only: no seats to hide; the pull would hide what they hold */, mk: pasar(),
  keys: move(0, T.tq - T.kesal, [{ pos: [0.95, 3.0, 8.0], look: [0.95, 0.9, 0.4], fov: 52 }, { pos: [0.95, 1.6, 6.3], look: [1.0, 1.25, 2.9], fov: 52 }]),
  focus: (t) => mFocus(T.kesal + t), act: (cx) => marketAct(cx, T.kesal + cx.t, 0),
};
const S4b: SceneDef = { // at the fruit stall: she buys coconuts, his question -> "could be an email"; a slow push in
  from: T.tq, to: T.tl, ...DAY, cardPull: 0, mk: pasar(),
  keys: move(0, T.tl - T.tq, [{ pos: [0.45, 1.55, 6.5], look: [1.2, 1.2, 3.4], fov: 52 }, { pos: [0.55, 1.5, 5.8], look: [1.05, 1.25, 3.25], fov: 52 }]),
  focus: (t) => mFocus(T.tq + t), act: (cx) => marketAct(cx, T.tq + cx.t, 1),
};
const S4c: SceneDef = { // "or wait until he's back from holiday": low from beside the fruit counter, up at him, the lane behind
  from: T.tl, to: T.resign, ...DAY, cardPull: 0, mk: pasar(),
  keys: hold1(0, T.resign - T.tl, { pos: [0.8, 0.75, 5.0], look: [0.45, 1.55, 3.05], fov: 56 }, [-0.04, 0.02, -0.06]), focus: () => [MW[0], 1.45, MW[1]],
  act: (cx) => marketAct(cx, T.tl + cx.t, -1),
};
const S5: SceneDef = { // he lets it ring: into the pocket, takes his coconut, they toast; dip to the next day
  from: T.resign, to: T.dusk, ...DAY, cardPull: 0, mk: pasar(), fadeAt: dip(T.dusk - T.resign, 0, 0.45),
  keys: hold1(0, T.dusk - T.resign, { pos: [1.05, 1.45, 6.0], look: [1.05, 1.22, 3.2], fov: 50 }, [0.06, 0.02, -0.08]), focus: () => [1.05, 1.3, 3.2],
  act: (cx) => marketAct(cx, T.resign + cx.t, 0),
};


// =============================== THE TAXI (next day, dusk) ===============================
const yT = (S: CharSpec) => SEAT_Y - 0.04 - S.legLen * SU; // sunk a little into the cushion: heads clear the roof
const carZ = (t: number) => 26 - 8.5 * t; // the car drives towards -z (its nose), in the left lane
const riderEx = (S: CharSpec): Ex => (g, P) => { const [x, y] = headAt(S, P), R = S.R; g.save(); g.translate(x, y); g.beginPath(); g.arc(0, -0.15 * R, 1.08 * R, Math.PI * 1.02, Math.PI * 1.98); g.lineTo(1.05 * R, 0.05 * R); g.lineTo(-1.05 * R, 0.05 * R); g.closePath(); g.fillStyle = ["#c83a2a", "#2a5aa8", "#e8e8e8", "#1a1a1a"][S.R % 4]; g.fill(); g.lineWidth = 0.08 * R; g.strokeStyle = "#16141a"; g.stroke(); g.beginPath(); g.ellipse(0, -0.12 * R, 0.8 * R, 0.25 * R, 0, Math.PI, 0); g.fillStyle = "rgba(160,210,240,0.5)"; g.fill(); g.restore(); };
const RIDERS = [STAFF[0], STAFF[3], STAFF[6], STAFF[2]];
/** a rider (helmet, hands on the bars) on each scooter: faces +z, sits at 0.72 m */
const ridersOn = (cx: Ctx, from: number, t: number) => { const J = cx.set as unknown as Jalan; J.riders().forEach((p, i) => { const c = cx.card(from + i), S = RIDERS[i]; lit(c, "dusk");
  const Q = sit(c, S, actAt(actor(600 + i, [{ t: 0, mood: "neutral", look: [0, 0], arms: ["point", "point"] }]), t), p.x, p.z - 0.15, cx, 0.62, 0, riderEx(S), 0.3); void Q; }); };
const S6: SceneDef = { // the street at dusk from the left pavement; the taxi comes towards the camera, scooters (with riders) pass the other way
  from: T.dusk, to: T.sungguh, ...DUSK, mk: withFx(() => new Jalan({ mode: "outside", carZ }) as unknown as SetLike), fadeAt: dip(T.sungguh - T.dusk, 0.45, 0),
  keys: move(0, T.sungguh - T.dusk, [{ pos: [-2.7, 1.05, -1.0], look: [0.3, 1.0, 22], fov: 36 }, { pos: [-2.9, 1.1, -1.6], look: [0.2, 0.95, -0.6], fov: 48 }]),
  focus: (t) => [0, 1, carZ(t)],
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); const cz = carZ(t); for (let i = 0; i < 3; i++) lit(cx.card(i), "dusk"); const A0 = actor(61, [{ t: 0, mood: "neutral", look: [0.2, 0.4] }]);
    sit(cx.card(0), WAYAN_MALAM, actAt(A0, t), REAR_L[0], REAR_L[1] + cz, cx, SEAT_Y - 0.09, Math.PI, wEx(WAYAN_MALAM)); sit(cx.card(1), ISTRI_MALAM, actAt(A0, t), REAR_R[0], REAR_R[1] + cz, cx, SEAT_Y - 0.09, Math.PI, iEx(ISTRI_MALAM, true)); sit(cx.card(2), SOPIR, actAt(A0, t), DRIVER[0], DRIVER[1] + cz, cx, SEAT_Y - 0.12, Math.PI);
    ridersOn(cx, 3, t); fxEnd(F); },
};
// inside (the car is still, the city scrolls): Wayan rear left (x -0.4), his wife rear right, the driver front right
const taxiCast = (cx: Ctx, PW: Pose, PIs: Pose, PD: Pose | null, exW?: Ex) => {
  for (let i = 0; i < 3; i++) lit(cx.card(i), "dusk"); const sy = SEAT_Y - 0.09;
  const QW = sit(cx.card(0), WAYAN_MALAM, tame(PW), REAR_L[0], REAR_L[1], cx, sy, Math.PI, wEx(WAYAN_MALAM, exW), 0); sit(cx.card(1), ISTRI_MALAM, PIs, REAR_R[0], REAR_R[1], cx, sy, Math.PI, iEx(ISTRI_MALAM, true), 0);
  if (PD) sit(cx.card(2), SOPIR, PD, DRIVER[0], DRIVER[1], cx, SEAT_Y - 0.12, Math.PI, undefined, 0); else cx.card(2).setVisible(false);
  return QW;
};
const ySeat = (S: CharSpec) => seatY(S, SEAT_Y - 0.09);
/** where a hand holds an upright phone: under its bottom edge, a little behind it (the screen stays readable) */
const gripAt = (p: THREE.Vector3, cam: THREE.Camera) => p.clone().add(V(0, -0.088, 0)).addScaledVector(p.clone().sub(cam.position).normalize(), 0.03);
const HP_T = V(-0.28, 0.98, 0.34); // where Wayan holds his phone in the taxi (in front of his chest)
/** the phone in Wayan's hand at HP_T, the screen turned to the camera */
const heldPhone = (cx: Ctx, F: FX, QW: Pose, s: Screen, t: number, ring: boolean, exW?: Ex) => {
  const S = WAYAN_MALAM, hand = gripAt(HP_T, cx.cam);
  reach(cx.card(0), S, QW, 0, hand, REAR_L[0], REAR_L[1], cx, ySeat(S), wEx(S, exW)); hold(F, 0, hand, cx.cam, 0.85); phoneAt(F, HP_T, cx.cam.position, s, t, ring);
};
const PHONE_CLOSE: P3 = { pos: [HP_T.x + 0.03, HP_T.y + 0.1, HP_T.z - 0.34], look: [HP_T.x, HP_T.y, HP_T.z], fov: 40 };
const AW7 = actor(71, [{ t: 0, mood: "suspicious", look: [0.1, 0.6] }, { t: 0.15, mood: "angry", look: [0.1, 0.55], event: "shockSmall" }]);
const S7: SceneDef = { // "Sungguh?": close on his face over the ringing phone
  from: T.sungguh, to: T.taxi, ...DUSK, mk: jalanIn(true),
  keys: hold1(0, T.taxi - T.sungguh, { pos: [-0.28, 1.12, -0.5], look: [-0.38, 1.08, 0.62], fov: 60 }, [0, 0, 0.04]), focus: () => [-0.4, 1.15, 0.62],
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); const QW = taxiCast(cx, actAt(AW7, t), actAt(actor(72, [{ t: 0, mood: "neutral", look: [0.6, 0] }]), t), null); heldPhone(cx, F, QW, "call", t, true); fxEnd(F); },
};
const AW8 = actor(81, [{ t: 0, mood: "suspicious", look: [0.1, 0.6] }, { t: 2.5, mood: "neutral", look: [-0.6, 0] }, { t: 4.0, mood: "suspicious", look: [0.1, 0.6] }]);
const AI8 = gest(82, [{ t: 0, mood: "story", look: [0.7, 0.1] }, { t: 2.6, mood: "smug", look: [0.7, 0.1] }], 0.5, 5, 1.1, ARMS.talk);
const AD8 = actor(83, [{ t: 0, mood: "neutral", look: [0.2, -0.05] }]);
const CONSOLE: P3 = { pos: [-0.02, 1.16, -0.8], look: [0, 0.98, 0.62], fov: 76 };
const jalanDash = () => withFx(() => new Jalan({ mode: "inside", noFront: true }) as unknown as SetLike);
const S8: SceneDef = { // from the dashboard: the two side by side on the back seat, the town sliding past
  from: T.taxi, to: T.thumb, ...DUSK, mk: jalanDash(),
  keys: hold1(0, T.thumb - T.taxi, CONSOLE, [0, 0.01, 0.1]), focus: () => [0, 1.12, 0.62],
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); const QW = taxiCast(cx, actAt(AW8, t), actAt(AI8, t), null); heldPhone(cx, F, QW, "call", t, true); fxEnd(F); },
};
const S9: SceneDef = { // close on the phone: his thumb drifts to the red button... and stops
  from: T.thumb, to: T.answer, ...DUSK, mk: jalanIn(true),
  keys: hold1(0, T.answer - T.thumb, PHONE_CLOSE, [0, 0, 0.03]), focus: () => [HP_T.x, HP_T.y, HP_T.z],
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); const QW = taxiCast(cx, actAt(actor(91, [{ t: 0, mood: "suspicious", look: [0.1, 0.6] }]), t), actAt(AI8, 0), null);
    heldPhone(cx, F, QW, "call", t, true); const ph = F.phone, thumb = F.hands[1], u = at(t, 0.4, 1.4) * (1 - at(t, 2.0, 2.5));
    ph.updateMatrixWorld(); const red = V(-0.017, -0.05, 0.014).applyMatrix4(ph.matrixWorld), rest = V(0.045, -0.075, 0.018).applyMatrix4(ph.matrixWorld); thumb.position.copy(rest.lerp(red, u)); thumb.scale.setScalar(0.55); thumb.visible = true; fxEnd(F); },
};
const AW10 = actor(101, [{ t: 0, mood: "suspicious", look: [0.1, 0.5] }, { t: 0.9, mood: "neutral", look: [0.3, 0] }, { t: 1.6, mood: "neutral", look: [0.4, -0.1] }]);
const toEar = (cx: Ctx, P: Pose) => { const c = cx.card(0), S = WAYAN_MALAM, h = headW(c, S, P); return h.add(camRight(cx).multiplyScalar(-0.19)).add(V(0, -0.03, 0)).addScaledVector(cx.cam.position.clone().sub(h).normalize(), 0.04); };
const S10: SceneDef = { // he answers: the phone comes up to his ear
  from: T.answer, to: T.news, ...DUSK, mk: jalanIn(true),
  keys: hold1(0, T.news - T.answer, { pos: [-0.12, 1.14, -0.5], look: [-0.36, 1.1, 0.62], fov: 64 }, [0.02, 0, 0.05]), focus: () => [-0.4, 1.12, 0.62],
  act: (cx) => { const { t, cam } = cx, F = KX(cx).fx; fxBegin(F); const PW = actAt(AW10, t), QW = taxiCast(cx, PW, actAt(actor(102, [{ t: 0, mood: "neutral", look: [-0.7, 0] }]), t), null);
    const u = at(t, 0.9, 1.7), S = WAYAN_MALAM;
    if (u <= 0) heldPhone(cx, F, QW, "call", t, true);
    else { const p = HP_T.clone().lerp(toEar(cx, QW), sm(u)), hand = p.clone().add(V(0, -0.05, 0));
      reach(cx.card(0), S, QW, 0, hand, REAR_L[0], REAR_L[1], cx, ySeat(S), wEx(S)); hold(F, 0, hand, cam, 0.85);
      phoneAt(F, p, cam.position.clone().lerp(headW(cx.card(0), S, QW), sm(u) * 0.9), u < 0.5 ? "call" : "talk", t, u < 0.4); }
    fxEnd(F); },
};
const AW11 = actor(111, [{ t: 0, mood: "neutral", look: [0.4, -0.1] }, { t: 1.0, mood: "surprised", look: [0.2, 0] }, { t: 2.8, mood: "shock", look: [0, 0], event: "shock" }]);
const AI11 = actor(112, [{ t: 0, mood: "neutral", look: [-0.5, 0] }, { t: 3.0, mood: "surprised", look: [-0.6, 0], arms: ["mouthHand", "rest"] }]);
const S11: SceneDef = { // the news: "Mitra Senior" -> shock (head pop, lines); his wife beside him turns, hand to her mouth. Push in from the dashboard
  from: T.news, to: T.komite, ...DUSK, mk: jalanDash(),
  keys: move(0, T.komite - T.news, [CONSOLE, { pos: [-0.14, 1.13, -0.55], look: [-0.16, 1.12, 0.62], fov: 66 }]), focus: () => [-0.2, 1.12, 0.62],
  act: (cx) => { const { t, cam } = cx, F = KX(cx).fx; fxBegin(F); const PW = actAt(AW11, t), S = WAYAN_MALAM, sk = at(t, 2.8, 2.95) * (1 - at(t, 3.6, 4.1));
    const QW = taxiCast(cx, PW, actAt(AI11, t), null, shockEx(S, sk)), ear = toEar(cx, QW), hand = ear.clone().add(V(0, -0.05, 0));
    reach(cx.card(0), S, QW, handTo(cx, REAR_L[0], REAR_L[1], ear) === 1 ? 1 : 0, hand, REAR_L[0], REAR_L[1], cx, ySeat(S), wEx(S, shockEx(S, sk))); hold(F, 0, hand, cam, 0.85); phoneAt(F, ear, headW(cx.card(0), S, QW), "talk", t + 3, false); fxEnd(F); },
};

// =============================== THE GLOBAL COMMITTEE ===============================
const AK = KOMITE.map((_, i) => gest(120 + i, [{ t: 0, mood: "neutral", look: [0, 0] }, { t: 1.4 + 0.25 * i, mood: i === 0 ? "story" : "smug", look: [0, -0.1], nod: 2 }], 0.3, 5, 1.2, i === 0 ? ARMS.talk : ARMS.seated));
const KSEAT: Spot[] = [[-1.0, -1.1], [1.0, -1.1], [-1.0, 0.2], [1.0, 0.2]]; // v3: seen from the head of the table, everyone in profile/three-quarter (no backs to the camera)
const S12: SceneDef = { // the committee meets early: around the table they face each other; a glide from the door end towards the screen
  from: T.komite, to: T.cal, ...BOARD, mk: kantor({ room: "komite", clock: () => 9.5 }), fadeAt: dip(T.cal - T.komite, 0.2, 0.2),
  keys: move(0, T.cal - T.komite, [{ pos: [0.15, 1.8, -4.75], look: [0, 1.0, 0.8], fov: 60 }, { pos: [0.05, 1.62, -3.9], look: [0, 1.05, 0.9], fov: 56 }]), focus: () => [0, 1.1, -0.4],
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); KOMITE.forEach((S, i) => { const c = cx.card(i); lit(c, "in");
      if (i === 4) put(c, S, actAt(gest(130, [{ t: 0, mood: "story", look: [0.4, -0.2] }], 0, 5, 1.0, [["point", "rest"], ["open", "rest"], ["point", "open"]]), t), 1.5, 2.9, cx, 0);
      else { const [x, z] = KSEAT[i]; sit(c, S, actAt(AK[i], t), x, z, cx, 0.47, x < 0 ? HPI : -HPI, undefined, 0.6); } }); fxEnd(F); },
};
const S13: SceneDef = { // his phone's calendar: the meeting was circled two weeks away
  from: T.cal, to: T.past, ...DUSK, mk: jalanIn(true), fadeAt: dip(T.past - T.cal, 0.2, 0.5),
  keys: hold1(0, T.past - T.cal, { ...PHONE_CLOSE, fov: 38 }, [0, -0.01, 0.03]), focus: () => [HP_T.x, HP_T.y, HP_T.z],
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); const QW = taxiCast(cx, actAt(actor(131, [{ t: 0, mood: "surprised", look: [0.1, 0.6] }]), t), actAt(AI11, 4), null); heldPhone(cx, F, QW, "calendar", t, false); fxEnd(F); },
};

// =============================== FLASHBACK: THE OFFICE YEARS EARLIER ===============================
const yEx = both(tieEx(WAYAN_MUDA), idEx(WAYAN_MUDA));
const DESK_Y = 0.75, PH = V(...PHONE_AT), HP_O = V(0.14, 1.0, 0.32), YSEAT = 0.45; // phone on the desk / held up in front of his face
const youngY = seatY(WAYAN_MUDA, YSEAT);
const youngAt = (cx: Ctx, P: Pose) => { lit(cx.card(0), "in"); return sit(cx.card(0), WAYAN_MUDA, P, WAYAN_SEAT[0], WAYAN_SEAT[1], cx, YSEAT, Math.PI, yEx, 0.2); };
/** young Wayan picks the phone up to look at it (u 0..1 up and back down) */
const checkPhone = (cx: Ctx, F: FX, Q: Pose, u: number, s: Screen, t: number) => {
  const S = WAYAN_MUDA, c = cx.card(0), p = PH.clone().lerp(HP_O, sm(u));
  if (u > 0.01) { const hand = u > 0.9 ? gripAt(p, cx.cam) : p.clone().add(V(0, -0.05, 0)); reach(c, S, Q, handTo(cx, WAYAN_SEAT[0], WAYAN_SEAT[1], hand), hand, WAYAN_SEAT[0], WAYAN_SEAT[1], cx, youngY, yEx, Math.min(1, u * 3)); hold(F, 0, hand, cx.cam, 0.85); }
  if (u < 0.02) phoneFlat(F, PH, 0.2, s, t, false); else phoneAt(F, p, cx.cam.position, s, t, false);
};
const AY14 = gest(141, [{ t: 0, mood: "worried", look: [0.2, 0.55] }], 2, 7, 2.2, ARMS.calm);
const S14: SceneDef = { // "Bertahun-tahun sebelumnya": over the busy office floor from the window side, down to young Wayan staring at his phone
  from: T.past, to: T.five, ...PAST, mk: kantor({ room: "office", clock: (t) => 10 + t / 60 }), fadeAt: dip(T.five - T.past, 0.5, 0),
  keys: move(0, T.five - T.past, [{ pos: [3.6, 3.0, -5.2], look: [0, 0.9, 1.2], fov: 56 }, { pos: [0.8, 2.4, -3.2], look: [0, 1.0, 0.8], fov: 52 }, shot([0, 1.05, 0.62], 160, 20, 2.3, 50)] /* v3: in between the back-row desks (v2 flew over a colleague's head) */), focus: (t) => (t < 3 ? [0, 1, 1] : [0, 1.05, 0.62]),
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); youngAt(cx, tame(actAt(AY14, t))); deskTop(cx, 1, T.past + t, 8); /* v3: the back row stays empty: the camera comes down between those desks */
    aisle(cx, cx.card(12), REKAN, t, 0.4, 4.0, 1.7, -7.5, 6.5); aisle(cx, cx.card(13), STAFF[4], t, 1.8, 5.6, 4.5, 7.0, -6.5) /* back aisle: the front one crossed right under the camera */; phoneFlat(F, PH, 0.2, "lock", t, false); fxEnd(F); },
};
// five days in one shot: the desk calendar turns Mon -> Fri, the daylight comes and goes, colleagues WALK in fast in the
// morning and out in the evening (time-lapse), and every ~1.1 s he picks the phone up, looks, puts it down
const FIVE = T.silent - T.five;
const dayOf = (t: number) => 1 + (t / FIVE) * 4.99, hoursOf = (t: number) => { const d = (t / FIVE) * 5; return 8 + (d % 1) * 12; };
const S15: SceneDef = {
  from: T.five, to: T.silent, ...PAST, mk: kantor({ room: "office", clock: hoursOf, day: dayOf, sun: (t) => { const f = ((t / FIVE) * 5) % 1; return 0.15 + 0.85 * Math.sin(Math.PI * Math.min(1, f * 1.1)); } }),
  keys: [{ t: 0, pos: [0, 2, -2], look: [0, 1, 0.6], fov: 52 }], focus: () => [0, 1.0, 0.62],
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); aim(cx, shot([0.2, 1.05, 0.9], 168 - 28 * sm(t / FIVE), 30, 2.6, 56)); // v3: higher and closer: the back row and its walkers stay behind the camera
    const ph = (t / 1.1) % 1, u = ph < 0.55 ? Math.sin(Math.PI * (ph / 0.55)) : 0;
    const Q = youngAt(cx, tame(actAt(actor(151, [{ t: 0, mood: u > 0.5 ? "worried" : "nervous", look: u > 0.3 ? [0.3, 0.3] : [0.3, 0.55] }]), t))); checkPhone(cx, F, Q, u, "lock", t);
    const dayL = FIVE / 5, d = Math.floor(t / dayL), f = (t % dayL) / dayL, w = 0.11;
    DESKS.forEach(([x, z], i) => { const c = cx.card(1 + i), S = STAFF[i % STAFF.length]; lit(c, "in"); const a = 0.06 + 0.12 * hash(i * 3.1 + d), l = 0.78 + 0.12 * hash(i * 5.7 + d), az: Spot = [x + (i % 2 ? 2.4 : -2.4), z > 2 ? 4.4 : z < -1 ? -1.2 : 1.7];
      if (f < a - w || f > l + w) c.setVisible(false); else if (f < a) walker(c, S, actAt(WALK, t), f, a - w, a, az, [x, z], cx, idEx(S, "#3a7a5a")); else if (f > l) walker(c, S, actAt(WALK, t), f, l, l + w, [x, z], az, cx, idEx(S, "#3a7a5a"));
      else sit(c, S, actAt(OA[i], t * 3), x, z, cx, 0.45, Math.PI, idEx(S, "#3a7a5a")); });
    for (let k = 0; k < 2; k++) aisle(cx, cx.card(13 + k), k ? REKAN : STAFF[1], f, 0.3 + 0.25 * k, 0.45 + 0.25 * k, k ? -1.2 : 1.7, k ? 7 : -7, k ? -7 : 7); fxEnd(F); },
};
const S16: SceneDef = { // the sound settings: silent mode OFF, ring volume MAX
  from: T.silent, to: T.afraid, ...PAST, mk: kantor({ room: "office", clock: () => 11.2 }),
  keys: hold1(0, T.afraid - T.silent, { pos: [HP_O.x + 0.2, HP_O.y + 0.1, HP_O.z + 0.22], look: [HP_O.x, HP_O.y, HP_O.z], fov: 40 }, [-0.01, 0, -0.03]), focus: () => [HP_O.x, HP_O.y, HP_O.z],
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); const Q = youngAt(cx, tame(actAt(actor(161, [{ t: 0, mood: "nervous", look: [0.3, 0.4] }]), t))); checkPhone(cx, F, Q, 1, "sound", t); fxEnd(F); },
};
const AY17 = actor(171, [{ t: 0, mood: "neutral", look: [0.6, 0] }, { t: 1.1, mood: "worried", look: [-0.4, 0.5], arms: ["chest", "rest"] }, { t: 2.2, mood: "nervous", look: [-0.2, 0.5], arms: ["rest", "rest"] }]);
const S17: SceneDef = { // afraid to leave: he gets up, takes two steps, looks back at the phone, sits down again (low wide, from the front)
  from: T.afraid, to: T.forgot, ...PAST, mk: kantor({ room: "office", clock: () => 11.6 }),
  keys: hold1(0, T.forgot - T.afraid, { pos: [2.7, 1.3, -1.0], look: [0.35, 1.05, 0.7], fov: 56 }, [-0.06, 0, -0.06]), focus: () => [0.3, 1.1, 0.6],
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); lit(cx.card(0), "in"); const up = at(t, 0.1, 0.5) * (1 - at(t, 2.4, 2.8)), step = at(t, 0.5, 1.1) * (1 - at(t, 2.0, 2.5));
    const P = tame(actAt(AY17, t)), x = WAYAN_SEAT[0] + 0.55 * step, z = WAYAN_SEAT[1] + 0.25 * step;
    if (up < 0.5) sit(cx.card(0), WAYAN_MUDA, P, x, z, cx, YSEAT, Math.PI, yEx, 0.2); else put(cx.card(0), WAYAN_MUDA, step > 0.05 && step < 0.95 ? walk(P, step * 2.2, 0.8) : P, x, z, cx, lerp(youngY, 0, sm(up)), yEx);
    phoneFlat(F, PH, 0.2, "lock", t, false); deskTop(cx, 1, T.afraid + t, 6); aisle(cx, cx.card(12), STAFF[5], t, 0.2, 3.0, -1.2, -6.5, 6.5); fxEnd(F); },
};
const S18: SceneDef = { // the phone that stays silent (someone forgot to call): low on the desk, his worried face above
  from: T.forgot, to: T.corridor, ...PAST, mk: kantor({ room: "office", clock: () => 11.95 }), fadeAt: dip(T.corridor - T.forgot, 0, 0.25),
  keys: move(0, T.corridor - T.forgot, [{ pos: [0.52, 0.98, -0.3], look: [0.2, 0.88, 0.32], fov: 55 }, { pos: [0.48, 0.96, -0.22], look: [0.2, 0.88, 0.32], fov: 52 }], (x) => x),
  focus: () => [0.28, DESK_Y, 0.12],
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); youngAt(cx, tame(actAt(gest(181, [{ t: 0, mood: "worried", look: [0.3, 0.5] }], 1, 4, 1.4, [["chin", "rest"], ["clasp", "clasp"], ["rest", "chin"]]), t))); phoneFlat(F, PH, 0.2, "dark", t, false); fxEnd(F); },
};
// the corridor: young Wayan walks along; a colleague stops him, beaming, shakes his hand: "Selamat!"
const AY19 = actor(191, [{ t: 0, mood: "neutral", look: [0, 0] }, { t: 1.6, mood: "surprised", look: [0.5, 0] }, { t: 2.3, mood: "shock", look: [0.5, 0], event: "shock" }, { t: 3.6, mood: "worried", look: [0.4, 0.1] }]);
const AR19 = actor(192, [{ t: 0, mood: "excited", look: [-0.5, 0] }, { t: 1.2, mood: "laugh", look: [-0.5, 0], arms: ["rest", "open"] }, { t: 2.0, mood: "excited", look: [-0.5, 0] }, { t: 3.8, mood: "story", look: [-0.5, 0], arms: ["open", "rest"] }]);
const S19: SceneDef = {
  from: T.corridor, to: T.never, ...PAST, mk: kantor({ room: "office", clock: () => 12.02 }), fadeAt: dip(T.never - T.corridor, 0.25, 0.25),
  keys: move(0, T.never - T.corridor, [{ pos: [9.3, 1.5, -2.5], look: [9.4, 1.3, 4], fov: 46 }, { pos: [8.95, 1.45, -0.6], look: [9.6, 1.35, 3.6], fov: 42 }]), focus: () => [9.4, 1.3, 2.6],
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); lit(cx.card(0), "in"); lit(cx.card(1), "in"); const wz = lerp(5.5, 2.4, at(t, 0, 1.3)), rz = lerp(0.3, 1.6, at(t, 0, 1.2)); // v3: already in view at the cut (v2 came out of the camera)
    const S = WAYAN_MUDA, sk = at(t, 2.3, 2.45) * (1 - at(t, 3.4, 3.9)), ex = both(yEx, shockEx(S, sk)), w1 = { moving: t < 1.3, ph: (5.5 - wz) / 0.62 }, w2 = { moving: t < 1.2, ph: (rz - 0.3) / 0.6 };
    const PW = goTo(tame(actAt(AY19, t)), w1), PR = goTo(actAt(AR19, t), w2); put(cx.card(0), S, PW, 9.75, wz, cx, 0, ex); put(cx.card(1), REKAN, PR, 9.1, rz, cx, 0, idEx(REKAN, "#3a7a5a"));
    const k = at(t, 1.3, 1.6) * (1 - at(t, 3.3, 3.6)); if (k > 0) { const mid = cardPt(cx.card(0), PW.x, 975 - S.legLen - S.bodyH * 0.35).lerp(cardPt(cx.card(1), PR.x, 975 - REKAN.legLen - REKAN.bodyH * 0.35), 0.5).add(V(0, 0.03 * Math.sin(t * 16) * k, 0));
      reach(cx.card(0), S, PW, 0, mid, 9.75, wz, cx, 0, ex, k); reach(cx.card(1), REKAN, PR, 1, mid, 9.1, rz, cx, 0, idEx(REKAN, "#3a7a5a"), k); hold(F, 0, mid, cx.cam, 1.0); }
    lit(cx.card(2), "in"); lit(cx.card(3), "in"); walker(cx.card(2), STAFF[1], actAt(WALK2, t), t, 0.0, 5.5, [9.0, 6.5], [9.0, 13], cx, /* far ahead, walking away */ idEx(STAFF[1], "#3a7a5a")); walker(cx.card(3), STAFF[3], actAt(WALK, t), t, 2.2, 6.62, [9.1, 10], [9.85, 3.0], cx, /* stays behind the two (v2 render: walking at the camera went through it) */ idEx(STAFF[3], "#3a7a5a"));
    fxEnd(F); },
};
const S20: SceneDef = { // the call he waited for never came: the silent phone on the desk, top-down
  from: T.never, to: T.ignored, ...PAST, exposure: -0.16, bloom: 0.3, mk: kantor({ room: "office", clock: () => 12.5 }), fadeAt: dip(T.ignored - T.never, 0, 0.3),
  keys: [{ t: 0, pos: [0, 2, 0], look: [0, 0, 0], fov: 46 }], focus: () => [0.28, DESK_Y, 0.12],
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); topDown(cx, PH, 0.55 - 0.08 * sm(t / 3.5), -0.2); youngAt(cx, tame(actAt(AY14, t))); phoneFlat(F, PH, 0.1, "lock", t, false); fxEnd(F); },
};
// =============================== THE BIGGER NEWS: THE SENIOR PARTNER'S OFFICE ===============================
const NP = V(...NAMEPLATE_AT);
const S21: SceneDef = { // "the call he ignored brought far bigger news": his name on the glass door, through the new corner office to the brass nameplate
  from: T.ignored, to: T.night, ...OFFICE, mk: kantor({ room: "mitra", clock: () => 9.2 }), fadeAt: dip(T.night - T.ignored, 0.25, 0.5),
  keys: [...hold1(0, 2.0, { pos: [-2.4, 1.52, 2.95], look: [-2.4, 1.52, 3.95], fov: 50 }, [0, 0, -0.08]), /* cut (no 180-degree whip pan) */ ...move(2.0, T.night - T.ignored, [{ pos: [-1.6, 1.5, 2.0], look: [0.2, 1.0, -1.0], fov: 52 }, { pos: [0.3, 1.05, -0.45], look: [0.05, 0.84, -1.22], fov: 42 }, { pos: [0.25, 1.0, -0.6], look: [0.05, 0.83, -1.22], fov: 38 }])],
  focus: (t) => (t < 1.8 ? [-2.4, 1.52, 3.9] : [NP.x, NP.y, NP.z]),
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); const c = cx.card(0); lit(c, "in"); const S = STAFF[5], wz = lerp(-0.4, 3.2, at(t, 2.0, 4.2)), wx = lerp(0.9, -1.6, at(t, 2.0, 4.2));
    put(c, S, goTo(actAt(gest(211, [{ t: 0, mood: "smug", look: [-0.4, 0.3] }], 0, 2, 0.8, [["chest", "rest"], ["rest", "chest"]]), t), { moving: t > 2.0 && t < 4.2, ph: t * 2.5 }), wx, wz, cx, 0, idEx(S, "#3a7a5a")); fxEnd(F); },
};

// =============================== THE VILLA AT NIGHT: COFFEE, REFLECTING ===============================
// v3 (user: "just stand, don't sit; the coffee in a real cup"): he stands on the terrace between the lounge chair and
// the side table, a saucer in one hand, the cup in the other
const LW: Spot = [1.2, 1.6]; // clear of the side table (it stood right behind him and read as him standing in it)
const wNight = (cx: Ctx, P: Pose) => { lit(cx.card(0), "night"); const Q = tame(P); put(cx.card(0), WAYAN_MALAM, Q, LW[0], LW[1], cx, 0, wEx(WAYAN_MALAM)); return Q; };
/** saucer held at the chest (screen-left hand), the cup on it in the other hand, lifted to the mouth when sip > 0 */
const coffee = (cx: Ctx, F: FX, Q: Pose, sip: number) => { const S = WAYAN_MALAM, c = cx.card(0), sP = chest(cx, 0, S, Q, -0.25, -0.5), h = headW(c, S, Q), k = sm(sip);
  const toCam = cx.cam.position.clone().sub(h).setY(0).normalize(), mouth = h.clone().add(V(0, -0.2, 0)).addScaledVector(toCam, 0.14), cp = sP.clone().add(V(0, 0.012, 0)).lerp(mouth, k);
  F.saucer.visible = F.tcup.visible = true; F.saucer.position.copy(sP); F.tcup.position.copy(cp); F.tcup.rotation.y = Math.atan2(toCam.x, toCam.z) + 1.2;
  const hs = sP.clone().add(V(0, -0.008, 0)).addScaledVector(toCam, 0.05), hc = cp.clone().add(V(0, 0.03, 0)).addScaledVector(camRight(cx), 0.045).addScaledVector(toCam, 0.03);
  let R = reach(c, S, Q, 0, hs, LW[0], LW[1], cx, 0, wEx(S)); hold(F, 0, hs, cx.cam, 0.75); R = reach(c, S, R, 1, hc, LW[0], LW[1], cx, 0, wEx(S)); hold(F, 1, hc, cx.cam, 0.7); return R; };
const PHONE_N = V(CTABLE[0] + 0.14, CTABLE[1] + 0.005, CTABLE[2] + 0.1);
const AW22 = gest(221, [{ t: 0, mood: "worried", look: [0.0, 0.2] }, { t: 2.2, mood: "neutral", look: [0.4, 0.4] }], 0, 0);
const S22a: SceneDef = { // in front of the villa at night: coffee by the fire pit, thinking. From over the lit pool in to him
  from: T.night, to: T.betapa, ...NIGHT, cardPull: 0 /* standing: the cup in front of him must show */, exposure: 0.06, mk: vila(true), fadeAt: dip(T.betapa - T.night, 0.5, 0),
  keys: move(0, T.betapa - T.night, [{ pos: [-1.8, 2.6, -4.2], look: [1.0, 1.1, 2.4], fov: 54 }, { pos: [0.3, 1.6, -1.5], look: [1.4, 1.3, 1.8], fov: 50 }, shot([LW[0], 1.42, LW[1]], 200, 4, 2.3, 48)]), focus: (t) => (t < 2 ? [1, 1, 1.5] : [LW[0], 1.45, LW[1]]),
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); const Q = wNight(cx, actAt(AW22, t)); coffee(cx, F, Q, at(t, 2.4, 2.9) * (1 - at(t, 3.4, 3.9))); phoneFlat(F, PHONE_N, 2.6, "dark", t, false); fxEnd(F); },
};
const S22b: SceneDef = { // "so much time spent waiting for one call": years earlier, the office emptied at night, he alone under the desk lamp
  from: T.betapa, to: T.sementara, ...PAST, exposure: -0.02, mk: kantor({ room: "office", night: true, clock: () => 21.3, day: () => 4, sun: () => 0 }), fadeAt: dip(T.sementara - T.betapa, 0.4, 0.4),
  keys: move(0, T.sementara - T.betapa, [{ pos: [0.35, 1.5, -1.6], look: [0, 1.05, 0.62], fov: 52 }, { pos: [0.12, 1.38, -1.0], look: [0, 1.08, 0.62], fov: 48 }], (x) => x) /* high and frontal: the desk lamp (right) and the monitor (left) stay off his face */, focus: () => [0, 1.05, 0.62],
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); const ph = (t / 1.5) % 1, u = ph > 0.5 && ph < 0.95 ? Math.sin(Math.PI * ((ph - 0.5) / 0.45)) : 0;
    const Q = youngAt(cx, tame(actAt(gest(222, [{ t: 0, mood: "worried", look: [0.3, 0.55] }], 0, 4, 1.6, [["chin", "rest"], ["clasp", "clasp"]]), t))); checkPhone(cx, F, Q, u, "lock", t); fxEnd(F); },
};
const AW22c = actor(223, [{ t: 0, mood: "worried", look: [0.5, 0.5] }, { t: 1.2, mood: "neutral", look: [0.5, 0.45] }, { t: 2.3, mood: "smug", look: [-0.5, 0.1] }, { t: 3.2, mood: "laugh", look: [-0.6, 0.1] }]);
const S22c: SceneDef = { // "while he barely cared about the other": he looks at his phone face down on the table... and smiles; his wife comes out for dinner
  from: T.sementara, to: T.end, ...NIGHT, cardPull: 0, exposure: 0.06, mk: vila(true), fadeAt: dip(T.end - T.sementara, 0.4, 0.5),
  keys: move(0, T.end - T.sementara, [{ pos: [3.3, 1.35, 0.6], look: [2.0, 0.7, 2.6], fov: 50 }, { pos: [2.6, 1.5, -0.6], look: [1.3, 1.3, 2.0], fov: 52 }]), focus: (t) => (t < 1.5 ? [PHONE_N.x, PHONE_N.y, PHONE_N.z] : [LW[0], 1.45, LW[1]]),
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); const Q = wNight(cx, actAt(AW22c, t)); coffee(cx, F, Q, 0); phoneFlat(F, PHONE_N, 2.6, "dark", t, false);
    const ci = cx.card(1); lit(ci, "night"); walker(ci, ISTRI_MALAM, actAt(gest(224, [{ t: 0, mood: "laugh", look: [0.5, 0] }], 0, 0), t), t, 0.4, 4.3, [1.4, 7.8], [1.6, 3.4], cx, iEx(ISTRI_MALAM, true)) ?? ci.setVisible(t > 4.3);
    if (t > 4.3) put(ci, ISTRI_MALAM, actAt(gest(225, [{ t: 0, mood: "laugh", look: [0.6, 0], arms: ["open", "rest"] }], 0, 0), t), 1.6, 3.4, cx, 0, iEx(ISTRI_MALAM, true)); fxEnd(F); },
};

// =============================== THE FANCY RESTAURANT: DINNER GOES ON ===============================
const RW: Spot = R_SEAT_W, RI: Spot = R_SEAT_I, PHONE_R = V(-0.2, R_TABLE_H + 0.003, 0.03);
const restoPair = (cx: Ctx, PW: Pose, PIs: Pose) => pair(cx, true, PW, PIs, RW, RI, R_SEAT_H, R_SEAT_YAW, -R_SEAT_YAW, "night");
const restoLife = (cx: Ctx, t: number, from: number) => { R_TABLES.slice(0, 3).forEach(([x, z], k) => { const a = cx.card(from + k * 2), b = cx.card(from + k * 2 + 1); for (const c of [a, b]) { c.shade = 0.45; c.liftCol = "255,210,160"; c.shadeCol = "60,30,60"; }
    sit(a, STAFF[(k * 2 + 4) % STAFF.length], actAt(GA[k * 2 + 4], t), x + RW[0], z + RW[1], cx, R_SEAT_H, R_SEAT_YAW); sit(b, STAFF[(k * 2 + 5) % STAFF.length], actAt(GA[k * 2 + 5], t), x + RI[0], z + RI[1], cx, R_SEAT_H, -R_SEAT_YAW); });
  const w = cx.card(from + 6); w.shade = 0.45; w.liftCol = "255,210,160"; w.shadeCol = "60,30,60"; pacer(w, STAFF[0], actAt(WALK2, t), t, 5, 0.5, [-5.8, -1.5], [-2.0, -1.5], cx, tieEx(STAFF[0], "#1a1a1a")); }; // v3: the waiter keeps to the left half, behind the tables (v2 crossed their table; a full crossing put his head behind Wayan's)
const AW23 = gest(231, [{ t: 0, mood: "neutral", look: [0.35, 0.5] }, { t: 2.0, mood: "story", look: [0.7, 0] }, { t: 6.5, mood: "laugh", look: [0.7, 0] }], 2.4, 6.6, 1.3, ARMS.talk);
const AI23 = gest(232, [{ t: 0, mood: "neutral", look: [-0.6, 0.2] }, { t: 2.3, mood: "laugh", look: [-0.7, 0] }], 0.5, 6.6, 1.2, ARMS.talk);
const S23_A = shot([-0.05, 1.02, 0.04], 36, 13, 3.5, 52), S23_B = shot([0.05, 1.02, 0.04], -34, 10, 3.45, 52);
const S23: SceneDef = { // the restaurant: down from the chandelier to their table; he slides the phone away, they talk, they toast; up and out; fade
  from: T.end, to: T.out, ...NIGHT, exposure: 0.12, bloom: 0.75, mk: resto(), fadeAt: dip(T.out - T.end, 0, 1.6),
  keys: [...move(0, 2.4, [{ pos: [2.2, 3.4, 3.6], look: [0, 0.9, -0.4], fov: 56 }, S23_A]), ...hold1(2.4, 6.4, S23_A, [0.04, 0, -0.1]), ...move(6.4, 9.8, [{ ...S23_A, pos: [S23_A.pos[0] + 0.04, S23_A.pos[1], S23_A.pos[2] - 0.1] }, S23_B]),
    ...move(9.8, T.out - T.end, [S23_B, { pos: [0.4, 2.6, 3.2], look: [0, 1.2, -1], fov: 52 }, { pos: [0.2, 3.3, 5.4], look: [0, 2.6, -6], fov: 55 }], (x) => x * x * (3 - 2 * x))],
  focus: (t) => (t < 9.8 ? [0, 1.05, 0.04] : [0, 1.5, -3]),
  act: (cx) => { const { t } = cx, F = KX(cx).fx; fxBegin(F); const C = restoPair(cx, actAt(AW23, t), actAt(AI23, t)); restoLife(cx, T.end + t, 2);
    const slide = at(t, 2.6, 3.6); F.phone.visible = true; screen(F, "dark", t); F.phone.position.copy(PHONE_R.clone().lerp(V(-0.34, R_TABLE_H + 0.003, 0.24), sm(slide))).add(V(0, 0.0045, 0)); F.phone.rotation.set(Math.PI / 2, 0, 0.4 + 0.6 * slide);
    if (slide > 0 && slide < 1) { const p = F.phone.position.clone().add(V(0, 0.03, 0)); reach(cx.card(0), C.W, C.QW, handTo(cx, RW[0], RW[1], p), p, RW[0], RW[1], cx, seatY(C.W, R_SEAT_H), wEx(C.W)); hold(F, 0, p, cx.cam, 0.8); }
    const G = (cx.set as unknown as Resto).glasses, y = R_TABLE_H + 0.002, u = at(t, T.jauh - T.end - 0.5, T.jauh - T.end + 0.2) * (1 - at(t, T.jauh - T.end + 1.6, T.jauh - T.end + 2.2));
    toast(cx, F, G, C, u, [V(-0.38, y, 0.02), V(0.38, y, 0.02)], [V(-0.055, R_TABLE_H + 0.3, -0.24), V(0.055, R_TABLE_H + 0.3, -0.24)]); fxEnd(F); },
};

export const WAYAN_SCENES: SceneDef[] = [S1, S2, S3, S4a, S4b, S4c, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17, S18, S19, S20, S21, S22a, S22b, S22c, S23];
export const WayanFilm: React.FC = () => {
  const [ok, setOk] = React.useState(wayanReady()), [h] = React.useState(() => (wayanReady() ? null : delayRender("wayan models", { timeoutInMilliseconds: 240000 })));
  React.useEffect(() => { if (!ok) loadWayan().then(() => { setOk(true); if (h !== null) continueRender(h); }); }, [ok, h]);
  return ok ? <Reel scenes={WAYAN_SCENES} /> : null;
};

/* Chronoscape, Copyright (c) 2026 Ijlal Ahmad. MIT. See /atlas/CHRONOSCAPE-LICENSE.txt.
 * Adapted from upstream at 488c861f9720a22b54f07192f7d936ce3759316b. */
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { B, type Part } from "./Cabinet";
import { Astrolabe, Parts, Quadrant, tint, useParts } from "./Instruments";
import { BRASS, GILT, WOOD, WOOD_DARK, WOOD_LIGHT } from "./toon";
import { tipHandlers, useRoom } from "./roomState";

/**
 * The rest of the map room, for the wall either side of the cabinet: a
 * barrel of rolled charts, a plan chest with the instruments set out on it, a
 * lectern with an atlas lying open, a Dutch world map tacked to the wall
 * with its corners curling, a portolan chart on its calfskin, a sea chest
 * with a cross-staff leaning by it, and books and scrolls piled on the floor.
 * Most of it lies beyond the part of the room the camera frames, so it shows
 * on wide screens and is hidden behind the label on narrower ones; nothing
 * stands in front of the cabinet, the desk or the pictures.
 */
type V3 = [number, number, number];
const IRON = "#3b332c";
const PAPERS = ["#efe0bd", "#e6d2a4", "#f4e8cb", "#dcc493", "#e9d9b0"];
const TIES = ["#8a2f24", "#2f5a46", "#3c4a66", "#b07a2a"];

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

type Roll = { from: THREE.Vector3; axis: THREE.Vector3; len: number; r: number; paper: string; tie?: string; tieAt?: number; knobs?: boolean };
function rollParts(P: Part[], s: Roll, local = false) {
  // (local: upright at the origin, for a roll that is placed and moved on its own)
  const m = local ? new THREE.Matrix4() : new THREE.Matrix4().compose(s.from, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), s.axis), new THREE.Vector3(1, 1, 1));
  const at = (g: THREE.BufferGeometry) => g.applyMatrix4(m);
  P.push({ g: at(new THREE.CylinderGeometry(s.r, s.r, s.len, 10).translate(0, s.len / 2, 0)), c: s.paper, o: true });
  P.push({ g: at(new THREE.CylinderGeometry(s.r * 0.55, s.r * 0.55, s.len + 0.01, 7).translate(0, s.len / 2, 0)), c: "#b89a66" });
  if (s.tie) P.push({ g: at(new THREE.CylinderGeometry(s.r + 0.005, s.r + 0.005, 0.03, 10).translate(0, s.len * (s.tieAt ?? 0.5), 0)), c: s.tie });
  if (s.knobs)
    for (const y of [-0.03, s.len + 0.03]) {
      P.push({ g: at(new THREE.CylinderGeometry(s.r * 0.5, s.r * 0.5, 0.06, 7).translate(0, y, 0)), c: WOOD_DARK });
      P.push({ g: at(new THREE.SphereGeometry(s.r * 0.6, 7, 5).translate(0, y + Math.sign(y) * 0.035, 0)), c: WOOD_DARK });
    }
}
export function Furnishings({ cabW }: { cabW: number }) {
  const left = -cabW / 2;
  return <>
    <ScrollStand at={[left - 0.54, 0, -0.29]} />
    <PlanChest at={[left - 1.93, 0, -1.83]} />
  </>;
}

/* ------------------------------------------------------------------ a barrel of rolled charts */

const BARREL_H = 0.72;
/** Rolls that can be drawn out of the barrel, by their index. */
const LIFTS = [0, 2, 4]; // (the ones on the side toward the room)

function ScrollStand({ at }: { at: V3 }) {
  const rolls = useMemo(() => {
    const r = rng(11);
    const n = 5;
    return Array.from({ length: n }, (_, i): Roll => {
      const a = i * 2.39996 + 0.3;
      const rr = 0.03 + r() * 0.02;
      // fanned out: each roll leans from near the middle of the floor to its place at the rim
      const rim = Math.min(0.21 * Math.sqrt((i + 0.5) / n), 0.215 - rr);
      const from = new THREE.Vector3(Math.cos(a) * rim * 0.3, 0.06, Math.sin(a) * rim * 0.3);
      const axis = new THREE.Vector3(Math.cos(a) * rim, BARREL_H, Math.sin(a) * rim).sub(from).normalize();
      const k = r();
      return { from, axis, len: 0.9 + r() * 0.55, r: rr, paper: PAPERS[i % PAPERS.length], tie: k < 0.55 ? TIES[i % TIES.length] : undefined, tieAt: 0.62 + r() * 0.2, knobs: k > 0.75 };
    });
  }, []);
  const parts = useParts(() => {
    const P: Part[] = [];
    // the barrel: staves (a faceted lathe), iron hoops, and darkness inside
    const lathe = new THREE.LatheGeometry(([[0.235, 0], [0.268, 0.18], [0.278, 0.36], [0.268, 0.54], [0.25, BARREL_H], [0.228, BARREL_H], [0.24, BARREL_H - 0.08]] as [number, number][]).map(([x, y]) => new THREE.Vector2(x, y)), 14);
    const staves = lathe.toNonIndexed();
    lathe.dispose();
    staves.computeVertexNormals();
    P.push({ g: staves, c: WOOD_LIGHT, o: true });
    P.push({ g: new THREE.CylinderGeometry(0.236, 0.236, 0.01, 14).translate(0, BARREL_H - 0.12, 0), c: "#2a170c" });
    for (const [y, rad] of [[0.05, 0.248], [0.16, 0.272], [0.58, 0.272]]) P.push({ g: new THREE.TorusGeometry(rad, 0.012, 5, 28).rotateX(Math.PI / 2).translate(0, y, 0), c: IRON });
    rolls.forEach((s, i) => !LIFTS.includes(i) && rollParts(P, s));
    return P;
  });
  const lifted = useMemo(() => LIFTS.map((i) => {
    const P: Part[] = [];
    rollParts(P, rolls[i], true);
    // drawn out until its top stands well clear of the tallest roll
    const by = Math.max(0.5, 1.95 - rolls[i].from.y - rolls[i].len);
    return { parts: tint(P), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), rolls[i].axis), from: rolls[i].from, by };
  }), [rolls]);
  useEffect(() => () => lifted.forEach((l) => l.parts.forEach((p) => p.geom.dispose())), [lifted]);
  const refs = useRef<(THREE.Group | null)[]>([]);
  const s = useRef({ t: -1, which: 0 });
  useFrame((_, dt) => {
    const q = s.current;
    if (q.t < 0) return;
    q.t += Math.min(dt, 0.05);
    const o = refs.current[q.which];
    // drawn out, turned in the hand to look at it, and slid back
    const k = Math.min(1, q.t / 0.5) ** 0.5 * (1 - smooth((q.t - 1.4) / 0.6));
    if (o) {
      o.position.y = k * lifted[q.which].by;
      o.rotation.y = k * Math.sin(q.t * 2.2) * 0.6;
    }
    if (q.t > 2.0) {
      if (o) o.position.y = o.rotation.y = 0;
      q.t = -1;
    }
  });
  return (
    <group
      position={at}
      {...tipHandlers({ title: "A stand of rolled charts", text: "Sea charts and town plans were kept rolled like these, and only unrolled on a table under weights to be read.", hint: "Click to draw one out" })}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        const q = s.current;
        if (q.t >= 0) return;
        q.which = (q.which + 1) % LIFTS.length;
        q.t = 0;
      }}
    >
      <Parts parts={parts} shadow thickness={0.007} />
      {lifted.map((l, i) => (
        <group key={i} position={l.from} quaternion={l.q}>
          <group ref={(g) => void (refs.current[i] = g)}>
            <Parts parts={l.parts} />
          </group>
        </group>
      ))}
    </group>
  );
}
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/* ------------------------------------------------------------------ plan chest, with the instruments on top */

const CHEST_W = 1.9, CHEST_D = 0.72, CHEST_TOP = 0.85;

function PlanChest({ at }: { at: V3 }) {
  const W = CHEST_W, D = CHEST_D, front = D / 2;
  const drawerY = (i: number) => 0.71 - i * 0.15;
  const parts = useParts(() => {
    const P: Part[] = [];
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) P.push({ g: new THREE.LatheGeometry(([[0, 0], [0.06, 0.005], [0.07, 0.04], [0.055, 0.075], [0, 0.08]] as [number, number][]).map(([r, y]) => new THREE.Vector2(r, y)), 10).translate(sx * (W / 2 - 0.1), 0, sz * (D / 2 - 0.1)), c: WOOD_DARK });
    P.push({ g: B(W, 0.08, D, 0, 0.12, 0), c: WOOD_DARK, o: true });
    P.push({ g: B(W - 0.04, 0.66, D - 0.02, 0, 0.49, -0.01), c: WOOD, o: true });
    P.push({ g: B(W + 0.08, 0.05, D + 0.06, 0, CHEST_TOP - 0.025, 0), c: WOOD_DARK, o: true });
    // three fixed drawers (the top one opens), each with two brass pulls and a label frame
    for (let i = 1; i < 4; i++) drawerFront(P, W, drawerY(i), front);
    return P;
  });
  const drawer = useParts(() => {
    const P: Part[] = [];
    drawerFront(P, W, 0, front);
    const dw = W - 0.2, dd = 0.62;
    P.push({ g: B(dw, 0.012, dd, 0, -0.055, front - dd / 2), c: WOOD_LIGHT });
    for (const sx of [-1, 1]) P.push({ g: B(0.015, 0.1, dd, sx * (dw / 2), -0.01, front - dd / 2), c: WOOD });
    // sheets lying flat inside: engraved plates waiting for the colourist
    [PAPERS[2], PAPERS[0], PAPERS[1]].forEach((c, k) => P.push({ g: B(dw * 0.86 - k * 0.06, 0.006, 0.5, 0, 0, 0).rotateY((k - 1) * 0.04).translate((k - 1) * 0.05, -0.045 + k * 0.007, front - 0.3), c }));
    return P;
  });
  const g = useRef<THREE.Group>(null);
  const [open, setOpen] = useState(false);
  const moving = useRef(false);
  useFrame((_, dt) => {
    if (!moving.current || !g.current) return;
    const want = open ? 0.36 : 0;
    if (useRoom.getState().still) { g.current.position.z = want; moving.current = false; return; }
    g.current.position.z += (want - g.current.position.z) * (1 - Math.exp(-8 * Math.min(dt, 0.05)));
    if (Math.abs(want - g.current.position.z) < 1e-3) { g.current.position.z = want; moving.current = false; }
  });
  return (
    <group position={at}>
      <group
        {...tipHandlers({ title: "A plan chest", text: "Wide, shallow drawers keep big sheets flat: engraved plates, sea charts and town plans waiting for the colourist.", hint: open ? "Click to close the drawer" : "Click to open the top drawer" })}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          setOpen(!open);
          moving.current = true;
          useRoom.getState().setTip({ title: "A plan chest", text: "Wide, shallow drawers keep big sheets flat: engraved plates, sea charts and town plans waiting for the colourist.", hint: open ? "Click to open the top drawer" : "Click to close the drawer" });
        }}
      >
        <Parts parts={parts} shadow thickness={0.008} />
        <group ref={g} position={[0, drawerY(0), 0]}>
          <Parts parts={drawer} thickness={0.008} />
        </group>
      </group>
      {/* the instruments, each with its own trick */}
      <Quadrant at={[-0.72, CHEST_TOP, 0.06]} />
      <Astrolabe at={[0.2, CHEST_TOP, -0.12]} />
    </group>
  );
}

function drawerFront(P: Part[], W: number, y: number, front: number) {
  P.push({ g: B(W - 0.14, 0.13, 0.03, 0, y, front + 0.005), c: WOOD_LIGHT, o: true });
  for (const sx of [-1, 1]) P.push({ g: B(0.11, 0.022, 0.025, sx * W * 0.27, y - 0.015, front + 0.03), c: BRASS });
  P.push({ g: B(0.13, 0.05, 0.008, 0, y + 0.02, front + 0.022), c: GILT });
}

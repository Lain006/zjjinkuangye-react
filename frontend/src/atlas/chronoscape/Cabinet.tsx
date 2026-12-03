/* Chronoscape, Copyright (c) 2026 Ijlal Ahmad. MIT. See /atlas/CHRONOSCAPE-LICENSE.txt.
 * Adapted from upstream at 488c861f9720a22b54f07192f7d936ce3759316b. */
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Outlines } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { BRASS, cartoucheTexture, GILT, inlayTexture, labelTexture, OUTLINE, toon, toonGradient, WOOD, WOOD_DARK, WOOD_LIGHT } from "./toon";
import { tipHandlers, useRoom } from "./roomState";
import type { DrawerKind } from "./DrawerTools";

const DrawerContents = lazy(() => import("./DrawerTools").then(module => ({ default: module.DrawerContents })));

/**
 * The map press: a carved walnut library cabinet. Fluted pilasters with gilt
 * capitals divide arched niches, one per atlas; a dentil cornice carries a
 * swan-neck pediment with a scroll cartouche, urns and a turning armillary
 * sphere; the plinth has two inlaid drawers (the ready maps, and the map
 * maker's instruments). All the fixed carving is merged into a few meshes,
 * one per colour, so it costs a handful of draw calls; nothing is coplanar,
 * so nothing flickers.
 */
export const CELL_W = 1.05, CELL_H = 1.18, BAR = 0.16, SHELF = 0.1, DEPTH = 0.8;
export const COVER_W = 0.72, COVER_H = 1.0;
const PLINTH = 0.64, CORNICE = 0.35, CREST = 1.12;

export function cabinetSize(cols: number, rows: number) {
  return { w: cols * CELL_W + (cols + 1) * BAR, h: rows * CELL_H + (rows + 1) * SHELF, plinth: PLINTH, cornice: CORNICE + CREST };
}

/* ------------------------------------------------------------------ static carving, merged per colour */

export type Part = { g: THREE.BufferGeometry; c: string; o?: boolean };
export const B = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

export function merge(parts: Part[]) {
  const by = new Map<string, THREE.BufferGeometry[]>();
  for (const p of parts) {
    const g = p.g.index ? p.g.toNonIndexed() : p.g.clone();
    g.clearGroups();
    for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
    const k = `${p.c}|${p.o ? 1 : 0}`;
    if (!by.has(k)) by.set(k, []);
    by.get(k)!.push(g);
    p.g.dispose();
  }
  return [...by].map(([k, gs]) => {
    const [color, o] = k.split("|");
    const geom = mergeGeometries(gs)!;
    gs.forEach((g) => g.dispose());
    geom.computeBoundingSphere();
    return { geom, color, outline: o === "1" };
  });
}

/** A turned profile (urns, feet, the armillary's pedestal): [radius, height] pairs from the bottom up. */
const lathe = (pts: [number, number][], x: number, y: number, z: number, seg = 18) => new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg).translate(x, y, z);

/** One swan-neck scroll of the pediment (right side; mirror for the left) with the tympanum under it. */
function swanNeck(x0: number, x1: number, hgt: number, thick: number): { scroll: THREE.BufferGeometry; fill: THREE.BufferGeometry; end: THREE.Vector2 } {
  const c = new THREE.CubicBezierCurve(new THREE.Vector2(x0, 0.03), new THREE.Vector2(x0 - 0.15, hgt * 0.95), new THREE.Vector2(x1 + 0.6, hgt * 0.15), new THREE.Vector2(x1, hgt));
  const pts = c.getPoints(28);
  const up: THREE.Vector2[] = [], dn: THREE.Vector2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const t = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize();
    const n = new THREE.Vector2(-t.y, t.x);
    up.push(pts[i].clone().addScaledVector(n, thick / 2));
    dn.push(pts[i].clone().addScaledVector(n, -thick / 2));
  }
  const shape = new THREE.Shape([...up, ...dn.reverse()]);
  const scroll = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 1, curveSegments: 4 });
  const fillShape = new THREE.Shape([new THREE.Vector2(x0, 0), ...pts, new THREE.Vector2(x1, 0)]);
  const fill = new THREE.ExtrudeGeometry(fillShape, { depth: 0.05, bevelEnabled: false });
  return { scroll, fill, end: pts[pts.length - 1] };
}

function carving(cols: number, rows: number) {
  const { w, h } = cabinetSize(cols, rows);
  const y0 = PLINTH, yb = y0 + h, yt = yb + CORNICE;
  const P: Part[] = [];
  const front = DEPTH / 2;
  // carcass: back, sides, dividers, shelves
  P.push({ g: B(w, h, 0.04, 0, y0 + h / 2, -front + 0.02), c: WOOD_DARK });
  const xs = Array.from({ length: cols + 1 }, (_, c) => -w / 2 + c * (CELL_W + BAR) + BAR / 2);
  xs.forEach((x, i) => {
    const outer = i === 0 || i === cols;
    P.push({ g: B(outer ? BAR : BAR - 0.02, h, outer ? DEPTH : DEPTH - 0.06, x, y0 + h / 2, outer ? 0 : -0.03), c: WOOD, o: outer });
    // fluted pilaster with base and capital
    P.push({ g: B(0.12, h - 0.18, 0.04, x, y0 + h / 2, front + 0.02), c: WOOD_LIGHT, o: true });
    for (let k = -1; k <= 1; k++) P.push({ g: B(0.013, h - 0.42, 0.01, x + k * 0.032, y0 + h / 2, front + 0.043), c: WOOD_DARK });
    P.push({ g: B(0.17, 0.13, 0.085, x, y0 + 0.065, front + 0.022), c: WOOD, o: true });
    P.push({ g: B(0.18, 0.075, 0.09, x, yb - 0.04, front + 0.025), c: WOOD, o: true });
    P.push({ g: B(0.182, 0.024, 0.092, x, yb - 0.09, front + 0.025), c: GILT });
    for (const s of [-1, 1]) P.push({ g: new THREE.CylinderGeometry(0.024, 0.024, 0.02, 12).rotateX(Math.PI / 2).translate(x + s * 0.068, yb - 0.04, front + 0.075), c: GILT });
  });
  for (let r = 0; r <= rows; r++) P.push({ g: B(w - 0.02, SHELF, DEPTH - 0.04, 0, y0 + r * (CELL_H + SHELF) + SHELF / 2, -0.02), c: WOOD_LIGHT, o: r === 0 || r === rows });
  // per niche: a moulded lip with a gilt bead, and a segmental arch with keystone and rosettes
  const archH = 0.16;
  const arch = (() => {
    const W = CELL_W;
    const s = new THREE.Shape();
    s.moveTo(-W / 2, 0);
    s.quadraticCurveTo(0, 2 * (archH - 0.035), W / 2, 0);
    s.lineTo(W / 2, archH);
    s.lineTo(-W / 2, archH);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false, curveSegments: 16 });
  })();
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const cx = -w / 2 + BAR + c * (CELL_W + BAR) + CELL_W / 2;
      const floor = y0 + SHELF + r * (CELL_H + SHELF);
      const top = floor + CELL_H;
      P.push({ g: B(CELL_W, 0.06, 0.04, cx, floor - 0.03, front + 0.01), c: WOOD, o: true });
      P.push({ g: B(CELL_W, 0.012, 0.01, cx, floor - 0.03, front + 0.035), c: GILT });
      P.push({ g: arch.clone().translate(cx, top - archH, front - 0.045), c: WOOD, o: true });
      P.push({ g: B(0.07, 0.095, 0.05, cx, top - 0.048, front - 0.005), c: GILT });
      for (const s of [-1, 1]) P.push({ g: new THREE.CylinderGeometry(0.03, 0.03, 0.02, 14).rotateX(Math.PI / 2).translate(cx + s * CELL_W * 0.34, top - 0.065, front + 0.0), c: GILT });
    }
  arch.dispose();
  // cornice: architrave, frieze with dentils, two crowns with a gilt bead
  P.push({ g: B(w + 0.08, 0.07, DEPTH + 0.04, 0, yb + 0.035, 0), c: WOOD, o: true });
  P.push({ g: B(w + 0.04, 0.14, DEPTH, 0, yb + 0.14, 0), c: WOOD_LIGHT, o: true });
  const nd = Math.floor((w + 0.02) / 0.11);
  for (let i = 0; i < nd; i++) P.push({ g: B(0.05, 0.05, 0.04, -((nd - 1) * 0.11) / 2 + i * 0.11, yb + 0.18, front + 0.03), c: WOOD });
  P.push({ g: B(w + 0.26, 0.06, DEPTH + 0.2, 0, yb + 0.24, 0.01), c: WOOD, o: true });
  P.push({ g: B(w + 0.4, 0.08, DEPTH + 0.3, 0, yb + 0.31, 0.01), c: WOOD_DARK, o: true });
  P.push({ g: B(w + 0.41, 0.016, 0.012, 0, yb + 0.275, 0.01 + (DEPTH + 0.3) / 2 + 0.002), c: GILT });
  // pediment: swan-neck scrolls with volutes over a tympanum, urns at the corners
  for (const sgn of [1, -1]) {
    const { scroll, fill, end } = swanNeck(w / 2 - 0.12, 1.42, 0.62, 0.13);
    const m = new THREE.Matrix4().makeScale(sgn, 1, 1);
    const place = (g: THREE.BufferGeometry, z: number) => {
      g.applyMatrix4(m);
      if (sgn < 0) {
        if (g.index) g.index.array.reverse();
        else flipWinding(g);
      }
      return g.translate(0, yt, z);
    };
    P.push({ g: place(scroll, -0.06), c: WOOD, o: true });
    P.push({ g: place(fill, -0.12), c: WOOD_DARK });
    P.push({ g: new THREE.CylinderGeometry(0.1, 0.1, 0.14, 20).rotateX(Math.PI / 2).translate(sgn * end.x, yt + end.y - 0.02, 0.02), c: WOOD, o: true });
    P.push({ g: new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16).rotateX(Math.PI / 2).translate(sgn * end.x, yt + end.y - 0.02, 0.1), c: GILT });
    const ux = sgn * (w / 2 + 0.02);
    P.push({ g: lathe([[0, 0], [0.12, 0], [0.12, 0.04], [0.06, 0.07], [0.05, 0.1], [0.11, 0.17], [0.12, 0.24], [0.08, 0.3], [0.04, 0.32], [0.06, 0.35], [0.0, 0.42]], ux, yt, 0.12), c: GILT, o: true });
  }
  // the cartouche's carved back: a gilt rim round a walnut board
  const board = (r: number, half: number) => {
    const s = new THREE.Shape();
    s.moveTo(-half, -r);
    s.lineTo(half, -r);
    s.absarc(half, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-half, r);
    s.absarc(-half, 0, r, Math.PI / 2, (3 * Math.PI) / 2, false);
    return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 18 });
  };
  P.push({ g: board(0.27, 0.8).translate(0, yt + 0.36, -0.02), c: GILT, o: true });
  P.push({ g: board(0.235, 0.78).translate(0, yt + 0.36, 0.0), c: WOOD_DARK });
  // the armillary's pedestal
  P.push({ g: lathe([[0, 0], [0.1, 0], [0.1, 0.03], [0.04, 0.06], [0.03, 0.12], [0.07, 0.15], [0, 0.16]], 0, yt + 0.66, 0.0), c: GILT, o: true });
  // plinth: bun feet, base moulding, drawer carcass with a centre stile, top moulding
  for (const sx of [-1, 1]) P.push({ g: lathe([[0, 0], [0.09, 0.01], [0.11, 0.05], [0.09, 0.09], [0.07, 0.1], [0, 0.1]], sx * (w / 2 - 0.12), 0, front - 0.08), c: WOOD_DARK, o: true });
  P.push({ g: B(w + 0.16, 0.08, DEPTH + 0.12, 0, 0.14, 0.02), c: WOOD_DARK, o: true });
  P.push({ g: B(w, 0.4, DEPTH, 0, 0.38, 0), c: WOOD, o: true });
  P.push({ g: B(0.14, 0.4, 0.05, 0, 0.38, front + 0.01), c: WOOD_LIGHT, o: true });
  P.push({ g: B(w + 0.12, 0.06, DEPTH + 0.1, 0, 0.61, 0.02), c: WOOD_DARK, o: true });
  return merge(P);
}

function flipWinding(g: THREE.BufferGeometry) {
  // mirrored non-indexed geometry: swap two corners of every triangle so it faces outwards again
  for (const name of ["position", "normal", "uv"]) {
    const a = g.getAttribute(name) as THREE.BufferAttribute | undefined;
    if (!a) continue;
    const n = a.itemSize;
    for (let i = 0; i < a.count; i += 3)
      for (let k = 0; k < n; k++) {
        const t = a.array[(i + 1) * n + k];
        (a.array as Float32Array)[(i + 1) * n + k] = a.array[(i + 2) * n + k];
        (a.array as Float32Array)[(i + 2) * n + k] = t;
      }
  }
  // (normals were already mirrored correctly by applyMatrix4)
}

/* ------------------------------------------------------------------ the cabinet */

export function Cabinet({ cols, rows }: { cols: number; rows: number }) {
  const { w, h } = cabinetSize(cols, rows);
  const y0 = PLINTH, yt = y0 + h + CORNICE;
  const parts = useMemo(() => carving(cols, rows), [cols, rows]);
  useEffect(() => () => parts.forEach((p) => p.geom.dispose()), [parts]);
  const crest = useMemo(() => cartoucheTexture("ATLAS GEOLOGICUS", "Zijin Field Archive"), []);
  useEffect(() => () => crest.dispose(), [crest]);
  return (
    <group>
      {parts.map((p, i) => (
        <mesh key={i} geometry={p.geom} material={toon(p.color)} castShadow receiveShadow>
          {p.outline && <Outlines thickness={0.01} color={OUTLINE} angle={0.5} />}
        </mesh>
      ))}
      <mesh position={[0, yt + 0.36, 0.105]}>
        <planeGeometry args={[2.24, 0.56]} />
        <meshBasicMaterial map={crest} transparent alphaTest={0.4} toneMapped={false} />
      </mesh>
      <Armillary at={[0, yt + 0.98, 0.0]} />
      <Drawers w={w} />
    </group>
  );
}

/* ------------------------------------------------------------------ armillary sphere finial */

function Armillary({ at }: { at: [number, number, number] }) {
  const g = useRef<THREE.Group>(null);
  const boost = useRef(0);
  const rings = useMemo(() => {
    const r = 0.16;
    return [
      new THREE.TorusGeometry(r, 0.012, 8, 40),
      new THREE.TorusGeometry(r, 0.012, 8, 40).rotateY(Math.PI / 2),
      new THREE.TorusGeometry(r, 0.012, 8, 40).rotateX(Math.PI / 2),
      new THREE.TorusGeometry(r * 0.98, 0.02, 8, 40).rotateX(Math.PI / 2).rotateZ(0.41),
    ];
  }, []);
  useEffect(() => () => rings.forEach((ring) => ring.dispose()), [rings]);
  useFrame((_, dt) => {
    if (useRoom.getState().still) return;
    boost.current = Math.max(0, boost.current - dt * 0.8);
    if (g.current) g.current.rotation.y += dt * (0.25 + boost.current * 4);
  });
  return (
    <group position={at}>
      <group rotation={[0, 0, 0.41]}>
        <group ref={g}>
          {rings.map((geo, i) => (
            <mesh key={i} geometry={geo} material={toon(i === 3 ? "#b8863a" : GILT)}>
              <Outlines thickness={0.005} color={OUTLINE} />
            </mesh>
          ))}
          <mesh material={toon("#4f7a8a")}>
            <sphereGeometry args={[0.05, 16, 12]} />
          </mesh>
        </group>
        <mesh material={toon(GILT)}>
          <cylinderGeometry args={[0.008, 0.008, 0.44, 8]} />
        </mesh>
      </group>
      <mesh
        visible={false}
        {...tipHandlers({ title: "An armillary sphere", text: "Rings for the equator, the tropics and the path of the sun, round a small Earth: the old model of the heavens.", hint: "Click to set it turning" })}
        onClick={(e) => {
          e.stopPropagation();
          boost.current = 1;
        }}
      >
        <sphereGeometry args={[0.22, 8, 8]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ the drawers in the plinth */

function Drawers({ w }: { w: number }) {
  const fw = (w - 0.34) / 2;
  const cx = 0.07 + 0.03 + fw / 2;
  return (
    <>
      <Drawer kind="writing" x={-cx} fw={fw} label="笔墨与封印" seed={7} />
      <Drawer kind="instruments" x={cx} fw={fw} label="测绘仪器" seed={19} />
    </>
  );
}

function Drawer({ kind, x, fw, label, seed }: { kind: DrawerKind; x: number; fw: number; label: string; seed: number }) {
  const g = useRef<THREE.Group>(null);
  const open = useRoom((s) => s.drawer === kind);
  const [loaded, setLoaded] = useState(false);
  const contents = useRef<THREE.Group>(null);
  useEffect(() => { if (open) setLoaded(true); }, [open]);
  const inlay = useMemo(() => inlayTexture(seed), [seed]);
  const plate = useMemo(() => labelTexture(label, 512, 80, { bg: BRASS, fg: "#3d2a1c", size: 40, spacing: 6 }), [label]);
  useEffect(() => () => (inlay.dispose(), plate.dispose()), [inlay, plate]);
  const tray = useMemo(() => {
    const d = 0.62, ww = fw - 0.06;
    return merge([
      { g: B(ww, 0.02, d, 0, -0.13, -d / 2), c: WOOD_LIGHT },
      { g: B(0.02, 0.22, d, -ww / 2, -0.03, -d / 2), c: WOOD },
      { g: B(0.02, 0.22, d, ww / 2, -0.03, -d / 2), c: WOOD },
      { g: B(ww, 0.22, 0.02, 0, -0.03, -d), c: WOOD },
      { g: B(ww - 0.04, 0.005, d - 0.04, 0, -0.117, -d / 2), c: kind === "writing" ? "#5d2f2a" : "#2f4a3a" },
    ]);
  }, [fw, kind]);
  useEffect(() => () => tray.forEach((part) => part.geom.dispose()), [tray]);
  useFrame((_, dt) => {
    if (!g.current) return;
    const want = open ? 0.62 : 0;
    if (useRoom.getState().still) g.current.position.z = want;
    else g.current.position.z += (want - g.current.position.z) * (1 - Math.exp(-8 * Math.min(dt, 0.05)));
    if (contents.current) contents.current.visible = open || g.current.position.z > 0.015;
  });
  const tip =
    kind === "writing"
      ? { title: "The writing drawer", text: "A quill and ink, a seal and its wax, and a candle to melt it: how a finished chart was signed and sealed.", hint: open ? "Click to close" : "Click to pull it out" }
      : { title: "The map maker's instruments", text: "Dividers, a pocket compass and a reading glass, for measuring and reading the old charts.", hint: open ? "Click to close" : "Click to pull it out" };
  return (
    <group position={[x, 0.38, DEPTH / 2 + 0.02]}>
      <group ref={g}>
        <group
          {...tipHandlers(tip)}
          onClick={(e) => {
            e.stopPropagation();
            useRoom.getState().setDrawer(open ? null : kind);
          }}
        >
          <mesh material={toon(WOOD_LIGHT)} castShadow>
            <boxGeometry args={[fw, 0.32, 0.04]} />
            <Outlines thickness={0.008} color={OUTLINE} />
          </mesh>
          <mesh position={[0, -0.02, 0.022]}>
            <planeGeometry args={[fw - 0.08, 0.24]} />
            <meshToonMaterial map={inlay} gradientMap={toonGradient()} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
          <mesh position={[0, 0.125, 0.024]}>
            <planeGeometry args={[0.46, 0.072]} />
            <meshToonMaterial map={plate} gradientMap={toonGradient()} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * fw * 0.4, -0.02, 0.05]} material={toon(BRASS)}>
              <sphereGeometry args={[0.03, 14, 10]} />
              <Outlines thickness={0.005} color={OUTLINE} />
            </mesh>
          ))}
        </group>
        {tray.map((p, i) => (
          <mesh key={i} geometry={p.geom} material={toon(p.color)} receiveShadow />
        ))}
        {loaded && <group ref={contents} visible={open}>
          <Suspense fallback={null}><DrawerContents kind={kind} /></Suspense>
        </group>}
      </group>
    </group>
  );
}

export function sealHalves() {
  const half = (start: number) => {
    const disc = new THREE.CylinderGeometry(0.062, 0.066, 0.022, 10, 1, false, start, Math.PI);
    const pos = disc.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z);
      if (r > 0.05) {
        const k = 1 + Math.sin(Math.atan2(z, x) * 7 + 1.3) * 0.08;
        pos.setX(i, x * k);
        pos.setZ(i, z * k);
      }
    }
    disc.computeVertexNormals();
    const ring = new THREE.TorusGeometry(0.038, 0.006, 6, 14, Math.PI).rotateX(Math.PI / 2).rotateY(-start).translate(0, 0.012, 0);
    const boss = new THREE.CylinderGeometry(0.018, 0.018, 0.012, 10, 1, false, start, Math.PI).translate(0, 0.014, 0);
    const g = merge([
      { g: disc, c: "a" },
      { g: ring, c: "a" },
      { g: boss, c: "a" },
    ])[0].geom;
    return g.rotateX(Math.PI / 2);
  };
  return [half(0), half(Math.PI)];
}

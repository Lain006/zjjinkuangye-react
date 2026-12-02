/* Chronoscape, Copyright (c) 2026 Ijlal Ahmad. MIT. See /atlas/CHRONOSCAPE-LICENSE.txt.
 * Adapted from upstream at 488c861f9720a22b54f07192f7d936ce3759316b. */
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Outlines } from "@react-three/drei";
import * as THREE from "three";
import { mineralArt } from "../mineralArt";
import { BRASS, GILT, labelTexture, OUTLINE, toon, toonGradient, WOOD_DARK } from "./toon";
import { useRoom } from "./roomState";

/**
 * Historic views of the shelf's cities, framed and hung on the wall in a
 * salon hang: woodcuts, a bird's-eye view, an aquatint, a ukiyo-e print
 * (public domain, from Wikimedia Commons; credits in the manifest). Each hangs
 * from a nail on a cord: point at one and it swings a little and tells you
 * what it shows; click it to open its city's atlas, or unfold the map.
 */
type Portrait = { id: string; src?: string; mineral?: number; w: number; h: number; caption: string; topic?: number };
const list: Portrait[] = [
  { id: "usgs", src: "/atlas/wall-plate.webp", w: 820, h: 1000, caption: "南美洲地质图" },
  { id: "copper", mineral: 2, w: 960, h: 680, caption: "自然铜 · 矿物示意", topic: 2 },
  { id: "malachite", mineral: 3, w: 960, h: 680, caption: "孔雀石 · 矿物示意", topic: 3 },
  { id: "quartz", mineral: 4, w: 960, h: 680, caption: "石英 · 矿物示意", topic: 4 },
];

export function Portraits({ x0, x1, y0, y1, z, cols = 2, pick }: {
  x0: number; x1: number; y0: number; y1: number; z: number; cols?: number; pick: (topic?: number) => void
}) {
  const rows = Math.ceil(list.length / cols);
  const gap = 0.2;
  const slotW = (x1 - x0 - gap * (cols - 1)) / cols, slotH = (y1 - y0 - gap * (rows - 1)) / rows;
  return (
    <group>
      {list.map((p, i) => {
        const c = i % cols, r = Math.floor(i / cols);
        const cx = x0 + slotW / 2 + c * (slotW + gap);
        const cy = y1 - slotH / 2 - r * (slotH + gap);
        // fit the picture (plus its frame) inside the slot, keeping its proportions; vary sizes a little
        const aspect = p.w / p.h;
        const k = 1 - ((i * 37) % 3) * 0.06;
        let pw = slotW * 0.84 * k, ph = pw / aspect;
        if (ph > slotH * 0.66 * k) { ph = slotH * 0.66 * k; pw = ph * aspect; }
        return <Frame key={p.id} p={p} at={[cx, cy, z]} pw={pw} ph={ph} gilt={i % 2 === 0} pick={pick} />;
      })}
    </group>
  );
}

function ringShape(ow: number, oh: number, iw: number, ih: number) {
  const s = new THREE.Shape();
  s.moveTo(-ow / 2, -oh / 2);
  s.lineTo(ow / 2, -oh / 2);
  s.lineTo(ow / 2, oh / 2);
  s.lineTo(-ow / 2, oh / 2);
  s.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-iw / 2, -ih / 2);
  hole.lineTo(-iw / 2, ih / 2);
  hole.lineTo(iw / 2, ih / 2);
  hole.lineTo(iw / 2, -ih / 2);
  hole.closePath();
  s.holes.push(hole);
  return s;
}

function Frame({ p, at, pw, ph, gilt, pick }: { p: Portrait; at: [number, number, number]; pw: number; ph: number; gilt: boolean; pick: (topic?: number) => void }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let alive = true;
    const load = (t: THREE.Texture) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      if (alive) setTex(t);
      else t.dispose();
    };
    if (p.src) new THREE.TextureLoader().load(p.src, load);
    else {
      const canvas = document.createElement("canvas");
      canvas.width = p.w;
      canvas.height = p.h;
      const c = canvas.getContext("2d")!;
      c.fillStyle = "#ebd6ab";
      c.fillRect(0, 0, p.w, p.h);
      c.translate(p.w * .12, p.h * .055);
      mineralArt(c, p.w * .76, p.h * .90, p.mineral ?? 0);
      load(new THREE.CanvasTexture(canvas));
    }
    return () => {
      alive = false;
    };
  }, [p]);
  useEffect(() => () => tex?.dispose(), [tex]);
  const f = 0.09; // moulding width
  const geo = useMemo(() => {
    const outer = new THREE.ExtrudeGeometry(ringShape(pw + f * 2, ph + f * 2, pw + 0.01, ph + 0.01), { depth: 0.035, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.022, bevelSegments: 2 });
    const slip = new THREE.ExtrudeGeometry(ringShape(pw + 0.03, ph + 0.03, pw, ph), { depth: 0.02, bevelEnabled: false });
    return { outer, slip };
  }, [pw, ph]);
  useEffect(() => () => (geo.outer.dispose(), geo.slip.dispose()), [geo]);
  const short = p.caption.split(",")[0].toUpperCase();
  const plate = useMemo(() => labelTexture(short, 384, 72, { bg: BRASS, fg: "#3d2a1c", size: 32, spacing: 5 }), [short]);
  useEffect(() => () => plate.dispose(), [plate]);

  // a damped swing on its nail when touched
  const g = useRef<THREE.Group>(null);
  const swing = useRef({ a: 0, v: 0 });
  const [hot, setHot] = useState(false);
  useFrame((_, dtRaw) => {
    if (useRoom.getState().still) return;
    const dt = Math.min(dtRaw, 0.05);
    const s = swing.current;
    s.v += (-s.a * 28 - s.v * 2.6) * dt;
    s.a += s.v * dt;
    if (g.current) {
      g.current.rotation.z = s.a;
      const want = hot ? 1.035 : 1;
      g.current.scale.setScalar(g.current.scale.x + (want - g.current.scale.x) * (1 - Math.exp(-10 * dt)));
    }
  });
  const nailY = ph / 2 + f + 0.22;
  const cord = useMemo(() => {
    const half = pw / 2 + f - 0.08;
    const pts = [new THREE.Vector3(-half, ph / 2 + f - 0.02, 0.0), new THREE.Vector3(0, nailY, 0.01), new THREE.Vector3(half, ph / 2 + f - 0.02, 0.0)];
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [pw, ph, nailY]);
  const cordLine = useMemo(() => new THREE.Line(cord, new THREE.LineBasicMaterial({ color: "#5a3a24" })), [cord]);
  useEffect(() => () => (cord.dispose(), (cordLine.material as THREE.Material).dispose()), [cord, cordLine]);
  return (
    <group position={[at[0], at[1] + nailY, at[2]]}>
      <mesh material={toon(BRASS)} position={[0, 0, 0.02]}>
        <sphereGeometry args={[0.025, 10, 8]} />
      </mesh>
      {/* everything below hangs from the nail and swings about it */}
      <group ref={g}>
        <group position={[0, -nailY, 0]}>
          <primitive object={cordLine} />
          <group
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              setHot(true);
              swing.current.v += 0.9;
              useRoom.getState().setTip({ title: p.caption, hint: p.src ? "点击查阅原图与出处" : "点击打开对应分册" });
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              setHot(false);
              useRoom.getState().setTip(null);
              document.body.style.cursor = "";
            }}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              pick(p.topic);
            }}
          >
            <mesh geometry={geo.outer} material={toon(gilt ? GILT : WOOD_DARK)} position={[0, 0, -0.035]} castShadow>
              <Outlines thickness={0.008} color={OUTLINE} />
            </mesh>
            <mesh geometry={geo.slip} material={toon(gilt ? "#3e2314" : "#b8863a")} position={[0, 0, -0.02]} />
            <mesh position={[0, 0, -0.005]}>
              <planeGeometry args={[pw, ph]} />
              <meshToonMaterial key={tex ? "pic" : "blank"} map={tex} color={tex ? "#f4ead8" : "#e3cfa2"} gradientMap={toonGradient()} />
            </mesh>
          </group>
          <mesh position={[0, -ph / 2 - f - 0.09, 0.0]}>
            <planeGeometry args={[Math.min(0.62, pw * 0.7), 0.1]} />
            <meshToonMaterial map={plate} gradientMap={toonGradient()} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* Chronoscape, Copyright (c) 2026 Ijlal Ahmad. MIT. See /atlas/CHRONOSCAPE-LICENSE.txt.
 * Adapted from upstream at 488c861f9720a22b54f07192f7d936ce3759316b. */
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Outlines } from "@react-three/drei";
import * as THREE from "three";
import { drawMap } from "./world";
import { BRASS, GILT, globeCanvas, OUTLINE, toon, toonGradient, WOOD } from "./toon";
import { useRoom } from "./roomState";

/**
 * A desk globe: turned walnut pedestal, a brass meridian ring holding the
 * Earth on its axis tilted 23.4 degrees. It idles round; drag it to spin it.
 * When an atlas is hovered or open it turns to that part of the world and
 * washes the region in the atlas's colour. Point at a town on it to read its
 * name; click to open its atlas (or unfold the map, if it is ready).
 */
const R = 0.6;
const TILT = 0.41;
const RING_YAW = -0.55; // the meridian is seen a little from the side

// Approximate anchors for supported catalogue regions. Their selection uses the existing document filter.
const stations = [
  { label: "三亚·海南", at: [109.51, 18.25] },
  { label: "中国", at: [104, 35] },
  { label: "东南亚", at: [110, 8] },
  { label: "欧洲", at: [15, 50] },
  { label: "北美", at: [-102, 44] },
] satisfies { label: string; at: [number, number] }[];

export function Globe({ at, region, regions, onRegion, onSpin, spinRequest, still }: {
  at: [number, number, number]; region: string; regions: readonly string[]; onRegion: (region: string) => void;
  onSpin: (angle: number) => void; spinRequest: number; still: boolean;
}) {
  const pins = useMemo(() => stations.filter((station) => regions.includes(station.label)), [regions]);
  const [base, setBase] = useState<HTMLCanvasElement | null>(null);
  const skin = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 2048;
    c.height = 1024;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  useEffect(() => {
    let alive = true;
    void globeCanvas().then((c) => alive && setBase(c));
    return () => {
      alive = false;
      skin.dispose();
    };
  }, [skin]);
  // repaint the skin with the region of the atlas in hand, and every town on the shelf
  useEffect(() => {
    if (!base) return;
    const c = skin.image as HTMLCanvasElement;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(base, 0, 0);
    const v = { lon0: -180, lon1: 180, lat0: -90, lat1: 90, x: 0, y: 0, w: 2048, h: 1024 };
    drawMap(ctx, v, {
      land: [],
      sea: "rgba(0,0,0,0)",
      pins: pins.map((p) => ({ at: p.at, color: p.label === region ? "#a3452f" : "#456252", open: true })),
      weight: region ? 2 : 1.6,
    });
    skin.needsUpdate = true;
  }, [base, pins, region, skin]);

  const spin = useRef<THREE.Group>(null);
  const drag = useRef<{ x: number; t: number; id: number; total: number } | null>(null);
  const vel = useRef(0.18);
  const touched = useRef(-99);
  const { gl, camera, clock, invalidate } = useThree();
  useEffect(() => { invalidate(); }, [skin, base, region, invalidate]);
  const lastRequest = useRef(spinRequest);
  const moved = useRef(false);
  const target = pins.find((p) => p.label === region)?.at[0] ?? null;
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const s = spin.current;
    if (!s || drag.current) return;
    if (lastRequest.current !== spinRequest) {
      lastRequest.current = spinRequest;
      if (still) s.rotation.y += Math.PI / 5;
      else { vel.current = 1.35; touched.current = clock.elapsedTime; }
    }
    if (still && target === null) return;
    const recent = clock.elapsedTime - touched.current < 4;
    if (target !== null && !recent) {
      // turn the region's middle toward the camera (see the sphere's uv layout: u = (lon + 180) / 360)
      const gp = groupRef.current!.getWorldPosition(new THREE.Vector3());
      const toCam = Math.atan2(camera.position.x - gp.x, camera.position.z - gp.z);
      const phi = ((target + 180) / 360) * Math.PI * 2;
      const want = toCam + Math.PI / 2 - phi - RING_YAW;
      let d = want - s.rotation.y;
      d = ((((d + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
      s.rotation.y += d * (still ? 1 : 1 - Math.exp(-4 * dt));
      vel.current = 0;
    } else if (!still) {
      // free spin with friction, settling back to a slow idle turn
      vel.current += ((recent ? 0 : 0.18) - vel.current) * (1 - Math.exp(-1.2 * dt));
      s.rotation.y += vel.current * dt;
    }
  });
  useEffect(() => {
    const el = gl.domElement;
    const move = (e: PointerEvent) => {
      if (!drag.current || !spin.current || drag.current.id !== e.pointerId) return;
      const now = performance.now();
      const dx = e.clientX - drag.current.x;
      spin.current.rotation.y += dx * 0.012;
      vel.current = ((dx * 0.012) / Math.max(1, now - drag.current.t)) * 1000 * 0.6;
      drag.current = { ...drag.current, x: e.clientX, t: now, total: drag.current.total + Math.abs(dx) };
      moved.current ||= drag.current.total > 5;
      invalidate();
    };
    const up = (event: PointerEvent) => {
      if (!drag.current || drag.current.id !== event.pointerId) return;
      drag.current = null;
      touched.current = clock.elapsedTime;
      el.style.cursor = "";
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    return () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, [gl, clock, invalidate]);

  function stationAt(e: ThreeEvent<PointerEvent | MouseEvent>) {
    if (!e.uv) return null;
    const lon = e.uv.x * 360 - 180, lat = (e.uv.y - 0.5) * 180;
    return pins.map((p) => ({ ...p, d: Math.hypot((p.at[0] - lon) * Math.cos(lat * Math.PI / 180), p.at[1] - lat) }))
      .filter((p) => p.d < 5).sort((a,b) => a.d - b.d)[0] ?? null;
  }
  const skinMat = useMemo(() => new THREE.MeshToonMaterial({ map: skin, gradientMap: toonGradient() }), [skin]);
  useEffect(() => () => skinMat.dispose(), [skinMat]);
  const pedestal = useMemo(
    () =>
      new THREE.LatheGeometry(
        ([[0, 0], [0.36, 0], [0.37, 0.03], [0.33, 0.06], [0.2, 0.09], [0.12, 0.13], [0.1, 0.2], [0.13, 0.24], [0.06, 0.3], [0.05, 0.42], [0.08, 0.46], [0, 0.48]] as [number, number][]).map(([r, h]) => new THREE.Vector2(r, h)),
        28,
      ),
    [],
  );
  useEffect(() => () => pedestal.dispose(), [pedestal]);
  const centerY = 0.48 + R + 0.06;
  return (
    <group position={at} ref={groupRef}>
      <mesh geometry={pedestal} material={toon(WOOD)} castShadow receiveShadow>
        <Outlines thickness={0.01} color={OUTLINE} />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(GILT)}>
        <torusGeometry args={[0.35, 0.012, 6, 40]} />
      </mesh>
      {/* the stem meets the bottom of the meridian ring, straight below the centre */}
      <mesh position={[0, 0.48 + 0.04, 0]} material={toon(BRASS)}>
        <cylinderGeometry args={[0.035, 0.05, 0.08, 14]} />
        <Outlines thickness={0.006} color={OUTLINE} />
      </mesh>
      <group position={[0, centerY, 0]} rotation={[0, RING_YAW, 0]}>
        {/* the meridian: a full brass ring in the plane of the axis */}
        <mesh material={toon(BRASS)}>
          <torusGeometry args={[R + 0.06, 0.022, 10, 72]} />
          <Outlines thickness={0.006} color={OUTLINE} />
        </mesh>
        <group rotation={[0, 0, TILT]}>
          {[1, -1].map((s) => (
            <mesh key={s} position={[0, s * (R + 0.03), 0]} material={toon(BRASS)}>
              <cylinderGeometry args={[0.018, 0.018, 0.08, 10]} />
            </mesh>
          ))}
          <group ref={spin}>
            <mesh
              material={skinMat}
              castShadow
              onPointerDown={(e) => {
                e.stopPropagation();
                moved.current = false;
                drag.current = { x: e.nativeEvent.clientX, t: performance.now(), id: e.pointerId, total: 0 };
                touched.current = clock.elapsedTime;
                gl.domElement.style.cursor = "grabbing";
              }}
              onPointerMove={(e) => {
                e.stopPropagation();
                if (drag.current) return;
                const hit = stationAt(e);
                useRoom.getState().setTip(
                  hit
                    ? { title: hit.label, hint: "点击按地区筛选文献" }
                    : { title: "桌面地球仪", hint: "拖动旋转，点击标记检索文献" },
                );
                document.body.style.cursor = hit ? "pointer" : "grab";
              }}
              onPointerOut={() => {
                useRoom.getState().setTip(null);
                document.body.style.cursor = "";
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (moved.current) return;
                const hit = stationAt(e);
                if (hit) onRegion(hit.label);
                else onSpin(Math.PI / 5);
              }}
            >
              <sphereGeometry args={[R, 64, 40]} />
              <Outlines thickness={0.012} color={OUTLINE} />
            </mesh>
          </group>
        </group>
        {/* a little brass hour circle at the north pole of the meridian */}
        <group rotation={[0, 0, TILT]}>
          <mesh position={[0, R + 0.075, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(GILT)}>
            <torusGeometry args={[0.05, 0.008, 6, 20]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

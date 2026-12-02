/* Chronoscape, Copyright (c) 2026 Ijlal Ahmad. MIT. See /atlas/CHRONOSCAPE-LICENSE.txt.
 * Window light adapted from MapRoom.tsx at 488c861. */
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, ShaderMaterial } from 'three'

export function LightShaft({ night, still }: { night: boolean; still: boolean }) {
  const material = useMemo(() => new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);}',
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uOpacity;
      void main() {
        float edge = smoothstep(0.0,0.25,vUv.x) * (1.0 - smoothstep(0.75,1.0,vUv.x));
        float fall = smoothstep(0.0,0.9,vUv.y);
        float flick = 0.9 + 0.1*sin(uTime*0.7 + vUv.y*6.0);
        gl_FragColor = vec4(vec3(1.0,0.9,0.7)*0.16*edge*fall*flick*uOpacity,1.0);
      }`,
  }), [])
  useEffect(() => () => material.dispose(), [material])
  useFrame(({ clock }, delta) => {
    material.uniforms.uTime.value = still ? 0 : clock.elapsedTime
    const opacity = material.uniforms.uOpacity
    const target = night ? 0 : 1
    opacity.value = still ? target : opacity.value + (target - opacity.value) * (1 - Math.exp(-3 * Math.min(delta, .05)))
  })
  return <mesh position={[-3.55,3.40,-2.29]} rotation={[.1,.05,-.52]} material={material} raycast={() => undefined}>
    <planeGeometry args={[2.2,7.5]} />
  </mesh>
}

/* Chronoscape, Copyright (c) 2026 Ijlal Ahmad. MIT, see /atlas/CHRONOSCAPE-LICENSE.txt.
 * Adapted from engine/motion.ts, room/Cabinet.tsx and ui/Flight.tsx. */
import { Euler, PerspectiveCamera, Quaternion, Vector3 } from 'three'

export const bookWidth = .93
export const bookHeight = 1.34

export function makeHeldPose() {
  const direction = new Vector3()
  const forward = new Vector3()
  const right = new Vector3()
  const euler = new Euler(-.09, .12, -.024)
  const tilt = new Quaternion().setFromEuler(euler)
  const p = new Vector3()
  const q = new Quaternion()
  return (camera: PerspectiveCamera, size: { width: number; height: number }, coverOpen: number) => {
    const wide = size.width >= 740
    const bandW = wide ? .43 : .77
    const bandH = wide ? .69 : .74
    const scale = 1.33
    const tan = Math.tan(camera.fov * Math.PI / 360)
    const width = bookWidth * (1 + coverOpen * .9)
    const depth = Math.max(scale * bookHeight / (bandH * 2 * tan), scale * width / (bandW * 2 * tan * camera.aspect))
    direction.set(wide ? -.37 : .035, wide ? -.04 : -.12, .5).unproject(camera).sub(camera.position)
    forward.set(0, 0, -1).applyQuaternion(camera.quaternion)
    right.set(1, 0, 0).applyQuaternion(camera.quaternion)
    direction.multiplyScalar(depth / direction.dot(forward))
    p.copy(camera.position).add(direction).addScaledVector(right, coverOpen * bookWidth * scale * .44)
    q.copy(camera.quaternion).multiply(tilt)
    return { p, q, scale }
  }
}

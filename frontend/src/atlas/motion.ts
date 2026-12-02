/* Chronoscape, Copyright (c) 2026 Ijlal Ahmad. MIT, see /atlas/CHRONOSCAPE-LICENSE.txt.
 * Adapted from engine/motion.ts, room/Cabinet.tsx and ui/Flight.tsx. */
import { Euler, PerspectiveCamera, Quaternion, Vector2, Vector3 } from 'three'

export const bookWidth = .93
export const bookHeight = 1.34

export function makeHeldPose() {
  const direction = new Vector3()
  const forward = new Vector3()
  const right = new Vector3()
  const up = new Vector3()
  const euler = new Euler(-.09, .12, -.024)
  const tilt = new Quaternion().setFromEuler(euler)
  const face = new Quaternion()
  const rotation = new Quaternion()
  const p = new Vector3()
  const q = new Quaternion()
  return (camera: PerspectiveCamera, size: { width: number; height: number }, coverOpen: number, t = 0, pointer = new Vector2()) => {
    const wide = size.width >= 740
    const bandW = wide ? .77 : .83
    const bandH = wide ? .61 : .27
    const scale = 1.33
    const tan = Math.tan(camera.fov * Math.PI / 360)
    const width = bookWidth * (1 + coverOpen * .9)
    const depth = Math.max(scale * bookHeight / (bandH * 2 * tan), scale * width / (bandW * 2 * tan * camera.aspect))
    direction.set(wide ? -.26 + .25 * coverOpen : .015, wide ? .095 : .28, .5).unproject(camera).sub(camera.position)
    forward.set(0, 0, -1).applyQuaternion(camera.quaternion)
    right.set(1, 0, 0).applyQuaternion(camera.quaternion)
    direction.multiplyScalar(depth / direction.dot(forward))
    p.copy(camera.position).add(direction).addScaledVector(right, coverOpen * bookWidth * scale * .44)
    const hover = 1 - coverOpen
    up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    p.addScaledVector(up, Math.sin(t * 1.2) * .02 * hover)
    euler.set((-.04 + Math.sin(t * .9) * .02 - pointer.y * .12) * hover,
      (.16 + Math.sin(t * .7) * .03 + pointer.x * .16) * hover, .015 * hover)
    tilt.setFromEuler(euler)
    q.copy(camera.quaternion).multiply(rotation.copy(tilt).slerp(face, coverOpen))
    return { p, q, scale }
  }
}

export function setRoomCamera(camera: PerspectiveCamera, width: number, height: number, zone = 0) {
  const aspect = width / Math.max(1, height)
  const compact = width < 740
  camera.fov = compact ? 45 : aspect < 1.1 ? 43 : 40
  camera.aspect = aspect
  const distance = compact ? Math.max(9, 5.65 / (2 * Math.tan(Math.PI / 8) * aspect)) : 10.1
  const target = (compact ? -.64 : .02) + zone
  camera.position.set(target + (compact ? .16 : .75), compact ? 3.0 : 2.91, distance)
  camera.lookAt(target, compact ? 2.42 : 2.22, -.20)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld(true)
}

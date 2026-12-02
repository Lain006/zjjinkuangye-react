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
  const face = new Quaternion()
  const rotation = new Quaternion()
  const p = new Vector3()
  const q = new Quaternion()
  return (camera: PerspectiveCamera, size: { width: number; height: number }, coverOpen: number) => {
    const wide = size.width >= 740
    const bandW = wide ? .77 : .83
    const bandH = wide ? .59 : .255
    const scale = 1.33
    const tan = Math.tan(camera.fov * Math.PI / 360)
    const width = bookWidth * (1 + coverOpen * .9)
    const depth = Math.max(scale * bookHeight / (bandH * 2 * tan), scale * width / (bandW * 2 * tan * camera.aspect))
    direction.set(wide ? -.04 : .015, wide ? -.015 : .4, .5).unproject(camera).sub(camera.position)
    forward.set(0, 0, -1).applyQuaternion(camera.quaternion)
    right.set(1, 0, 0).applyQuaternion(camera.quaternion)
    direction.multiplyScalar(depth / direction.dot(forward))
    p.copy(camera.position).add(direction).addScaledVector(right, coverOpen * bookWidth * scale * .44)
    q.copy(camera.quaternion).multiply(rotation.copy(tilt).slerp(face, coverOpen))
    return { p, q, scale }
  }
}

export function setRoomCamera(camera: PerspectiveCamera, width: number, height: number) {
  const aspect = width / Math.max(1, height)
  const compact = width < 740
  camera.fov = compact ? 45 : aspect < 1.1 ? 43 : 40
  camera.aspect = aspect
  const distance = compact ? Math.max(9, 5.3 / (2 * Math.tan(Math.PI / 8) * aspect)) : 9.8
  const target = compact ? -.88 : -1.4
  camera.position.set(target + (compact ? .16 : .75), compact ? 3.2 : 3.35, distance)
  camera.lookAt(target, compact ? 2.42 : 2.45, -.20)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld(true)
}

import { animate, spring as motionSpring, type AnimationPlaybackControls } from 'motion'

const DEG = Math.PI / 180
const RADIUS = 600
const START = 30.6 * DEG
// Neighbor separation measured in the eight-entry reference gallery. Four study
// objects use the same interval instead of filling a smaller, tighter circle.
const STEP = (360 * 8 / 28 / 7) * DEG
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))
const smooth = (n: number) => { const t = clamp(n, 0, 1); return t * t * (3 - 2 * t) }
const finite = (n: number | undefined, fallback: number) => n !== undefined && Number.isFinite(n) ? n : fallback

interface Axis { value: number; speed: number }

// Motion 12.43 (MIT) supplies both trajectories and analytical velocities.
// This linear spring's response to arbitrary initial displacement/velocity is
// the weighted sum of two unit responses. Even a continuously moving target
// therefore reuses these generators and hands through the actual incoming speed.
const physical = { mass: .2, damping: 20, stiffness: 50, restDelta: 1e-10, restSpeed: 1e-10 }
const displacement = motionSpring({ ...physical, keyframes: [1, 0], velocity: 0 })
const momentum = motionSpring({ ...physical, keyframes: [0, 0], velocity: 1 })
function stepSpring(axis: Axis, target: number, dt: number) {
  const distance = axis.value - target, speed = axis.speed, ms = dt * 1000
  axis.value = target + distance * displacement.next(ms).value + speed * momentum.next(ms).value
  axis.speed = distance * displacement.velocity!(ms) + speed * momentum.velocity!(ms)
  if (Math.abs(axis.value - target) < .00025 && Math.abs(axis.speed) < .0012) {
    axis.value = target
    axis.speed = 0
  }
}

type Phase = 'track' | 'drag' | 'coast'
export interface OrbitSnapshot {
  position: number
  velocity: number
  gestureVelocity: number
  target: number
  active: number
  focused: number | null
  focusProgress: number
  focusVelocity: number
  paused: boolean
  reduced: boolean
  autoplay: boolean
  dragging: boolean
  settled: boolean
  phase: Phase
  floatTime: number
  autoDelay: number
  autoDirection: number
  continuation?: {
    appliedGoal: number; coastTime: number; idleWheel: number; snapTime: number; snapStop: number | null
    lensTarget: number; lensFrom: number; lensInitialSpeed: number; lensTime: number
  }
}

export class OrbitEngine {
  private readonly items: HTMLElement[]
  private readonly camera: Axis = { value: 0, speed: 0 }
  private readonly lens: Axis = { value: 0, speed: 0 }
  private readonly resize: ResizeObserver
  private goal = 0
  private appliedGoal = 0
  private focused: number | null = null
  private phase: Phase = 'track'
  private autoplay = true
  private paused = false
  private reduced = false
  private idleWheel = 0
  private snap: AnimationPlaybackControls | null = null
  private snapTime = 0
  private snapStop: number | null = null
  private lensTarget = 0
  private lensFrom = 0
  private lensInitialSpeed = 0
  private lensTime = 1
  private coastTime = 0
  private autoDelay = 5.5
  private autoDirection = 1
  private floatTime = 0
  private dragTime = 0
  private gestureSpeed = 0
  private previousFrame = 0
  private frame = 0
  private lastState?: OrbitSnapshot
  private disposed = false
  private focusDone: ((reached: boolean) => void) | null = null

  constructor(private readonly viewport: HTMLElement, private readonly world: HTMLElement,
    private readonly onChange: (state: OrbitSnapshot) => void = () => {},
    private readonly onPaint?: (position: number, focus: number, time: number) => void) {
    this.items = Array.from(world.querySelectorAll('[data-orbit-item]'))
    if (!this.items.length) throw new Error('轨道至少需要一件展品')
    viewport.style.perspective = '100px'
    world.style.transformStyle = 'preserve-3d'
    world.style.transformOrigin = '0 0'
    this.items.forEach(item => { item.style.transformOrigin = '0 0'; item.style.transformStyle = 'preserve-3d' })
    this.resize = new ResizeObserver(this.measure)
    this.resize.observe(viewport)
    document.addEventListener('visibilitychange', this.visibility)
    this.measure()
    this.publish(true)
    this.schedule()
  }

  private get last() { return this.items.length - 1 }
  get stepPixels() { return Math.max(1, this.viewport.clientHeight / 2) }
  private get active() { return clamp(Math.round(this.camera.value), 0, this.last) }
  private get settled() {
    return this.phase === 'track' && Math.abs(this.camera.value - this.goal) < .002 &&
      Math.abs(this.camera.speed) < .009 && Math.abs(this.lens.value - (this.focused === null ? 0 : 1)) < .008
  }

  snapshot(): OrbitSnapshot {
    return {
      position: this.camera.value, velocity: this.camera.speed, gestureVelocity: this.gestureSpeed, target: this.goal, active: this.active,
      focused: this.focused, focusProgress: this.lens.value, focusVelocity: this.lens.speed,
      paused: this.paused, reduced: this.reduced, autoplay: this.autoplay, dragging: this.phase === 'drag',
      settled: this.settled, phase: this.phase, floatTime: this.floatTime, autoDelay: this.autoDelay,
      autoDirection: this.autoDirection,
      continuation: {
        appliedGoal: this.appliedGoal, coastTime: this.coastTime, idleWheel: this.idleWheel,
        snapTime: this.snapTime, snapStop: this.snapStop, lensTarget: this.lensTarget,
        lensFrom: this.lensFrom, lensInitialSpeed: this.lensInitialSpeed, lensTime: this.lensTime,
      },
    }
  }

  restore(state: Partial<OrbitSnapshot>) {
    this.cancelFocus()
    this.camera.value = clamp(finite(state.position, 0), 0, this.last)
    this.camera.speed = finite(state.velocity, 0)
    this.gestureSpeed = finite(state.gestureVelocity, 0)
    this.appliedGoal = this.goal = clamp(finite(state.target, this.camera.value), 0, this.last)
    this.focused = typeof state.focused === 'number' && Number.isInteger(state.focused)
      && state.focused >= 0 && state.focused <= this.last ? state.focused : null
    this.lens.value = clamp(finite(state.focusProgress, 0), 0, 1)
    this.lens.speed = finite(state.focusVelocity, 0)
    // A pointer cannot remain captured across document navigation. Resume an
    // interrupted drag as its release while preserving the incoming camera speed.
    this.phase = state.phase === 'coast' || state.phase === 'drag' ? 'coast' : 'track'
    const continuation = state.continuation
    this.appliedGoal = clamp(finite(continuation?.appliedGoal, this.goal), 0, this.last)
    this.coastTime = clamp(finite(continuation?.coastTime, 0), 0, .2)
    this.idleWheel = clamp(finite(continuation?.idleWheel, 0), 0, .2)
    this.stopSnap()
    if (continuation?.snapStop != null && !this.reduced) {
      this.startSnap(clamp(Math.round(continuation.snapStop), 0, this.last))
      this.snapTime = Math.max(0, finite(continuation.snapTime, 0))
    }
    this.lensTarget = finite(continuation?.lensTarget, this.lens.value)
    this.lensFrom = finite(continuation?.lensFrom, this.lens.value)
    this.lensInitialSpeed = finite(continuation?.lensInitialSpeed, this.lens.speed)
    this.lensTime = clamp(finite(continuation?.lensTime, 1), 0, 1)
    this.floatTime = finite(state.floatTime, 0)
    this.autoDelay = finite(state.autoDelay, 5.5)
    this.autoDirection = state.autoDirection === -1 ? -1 : 1
    this.autoplay = !!state.autoplay && !this.reduced
    this.previousFrame = 0
    // Pause and reduced motion belong to the current global preference, not
    // to the history entry. Reduced motion has no future animation frame.
    if (this.reduced) this.finishReduced()
    this.paint()
    this.publish(true)
    this.schedule()
  }

  private measure = () => {
    // Convert the reference item's local perspective-origin to whole-viewport coordinates.
    const narrow = this.viewport.clientWidth < 700
    this.viewport.style.perspectiveOrigin = `86% ${narrow ? '-20.8%' : '-8.33%'}`
    this.paint()
  }

  private visibility = () => {
    this.previousFrame = 0
    if (document.hidden) {
      cancelAnimationFrame(this.frame)
      this.frame = 0
    } else this.schedule()
  }

  private schedule() {
    if (!this.frame && !this.disposed && !document.hidden && !this.paused && !this.reduced)
      this.frame = requestAnimationFrame(this.tick)
  }

  private tick = (now: number) => {
    this.frame = 0
    const dt = this.previousFrame ? Math.min(.08, (now - this.previousFrame) / 1000) : 0
    this.previousFrame = now
    this.floatTime += dt
    if (this.autoplay) {
      this.autoDelay = Math.max(0, this.autoDelay - dt)
      if (this.autoDelay === 0) this.goal = clamp(this.goal + dt * .23 * this.autoDirection, 0, this.last)
    }
    if (this.idleWheel > 0) {
      this.idleWheel -= dt
      const nearest = Math.round(this.goal)
      if (this.idleWheel <= 0 && this.goal !== nearest && Math.abs(this.goal - nearest) * this.stepPixels < 300) {
        this.startSnap(nearest)
      }
    }
    if (this.snap) {
      this.snapTime += dt
      this.snap.time = this.snapTime
      if (this.snapTime >= this.snap.duration) {
        this.goal = Math.round(this.goal)
        this.stopSnap()
      }
    }
    if (this.phase === 'coast') {
      // Independent release adaptation. The original smooths/snap-aligns after release.
      // Exponential friction integrates distance exactly across irregular frame intervals.
      const attenuation = Math.exp(-6.5 * dt)
      this.goal = clamp(this.goal + this.gestureSpeed * (1 - attenuation) / 6.5, 0, this.last)
      this.gestureSpeed *= attenuation
      this.coastTime += dt
      if (this.coastTime >= .20 || Math.abs(this.gestureSpeed) < .075) {
        this.phase = 'track'
        this.goal = clamp(Math.round(this.goal + this.gestureSpeed / 6.5), 0, this.last)
        this.gestureSpeed = 0
      }
    }
    // Every input moves the raw target. Motion follows it with the same state
    // and velocity even while a finger is down or its release is coasting.
    stepSpring(this.camera, this.appliedGoal, dt)
    this.appliedGoal = this.goal
    if (this.camera.value < 0 || this.camera.value > this.last) {
      this.camera.value = clamp(this.camera.value, 0, this.last)
      this.camera.speed = 0
    }
    this.stepLens(this.focused !== null && Math.abs(this.camera.value - this.focused) < .55 ? 1 : 0, dt)
    if (this.autoplay && this.autoDelay === 0 && this.goal === (this.autoDirection === 1 ? this.last : 0) && this.settled) {
      this.autoplay = false
      this.publish(true)
    }
    this.paint()
    this.publish()
    this.resolveFocus()
    this.schedule()
  }

  private paint() {
    const angle = this.camera.value * STEP
    const x0 = RADIUS * Math.sin(START), z0 = RADIUS * Math.cos(START)
    this.world.style.transform = `translate3d(${-x0}px,0,${-z0}px) rotateY(${-angle}rad)`
    this.items.forEach((item, index) => {
      const distance = index - this.camera.value
      const at = START + index * STEP
      const x = RADIUS * Math.sin(at), z = RADIUS * Math.cos(at)
      const float = this.floatTime * (Math.PI * 2 / 6.5) + index * 2.6
      const sway = this.reduced ? 0 : Math.sin(float)
      const driftX = 4 * sway, driftY = 8 * sway
      const proximity = smooth(1 - Math.abs(distance))
      const zoom = 1 + this.lens.value * proximity * .5
      const opacity = smooth(1 + distance) * (1 - .83 * this.lens.value * (1 - proximity))
      // Rotation order keeps each plane facing the viewer while its center travels on the arc.
      item.style.transform = `translate3d(${x}px,0,${z}px) rotateY(${angle}rad) translate(${driftX}px,${driftY}px) scale(${zoom})`
      item.style.opacity = opacity.toFixed(4)
      // Projected labels recede sooner than their specimens: 1, .5, 0 at
      // successive stops. Fractional values keep the lettering continuous in flight.
      item.style.setProperty('--orbit-caption-alpha', smooth(1 - Math.max(0, distance) / 2).toFixed(4))
      item.style.pointerEvents = opacity < .08 ? 'none' : ''
    })
    this.onPaint?.(this.camera.value, this.lens.value, this.floatTime)
  }

  private publish(force = false) {
    const old = this.lastState
    if (!old || force || this.active !== old.active || this.settled !== old.settled || this.focused !== old.focused ||
        this.paused !== old.paused || this.reduced !== old.reduced || this.autoplay !== old.autoplay || old.phase !== this.phase) {
      this.lastState = this.snapshot()
      this.onChange(this.lastState)
    }
  }

  private cancelFocus() {
    this.focusDone?.(false)
    this.focusDone = null
  }

  private stopSnap() {
    this.snap?.stop()
    this.snap = null
    this.snapStop = null
  }

  private startSnap(nearest: number) {
    this.snapTime = 0
    this.snapStop = nearest
    // Motion eases the raw scroll target toward a stop while the optical spring follows.
    this.snap = animate(0, 1, { autoplay: false, onUpdate: a => { this.goal += (nearest - this.goal) * a } })
  }

  private stepLens(target: number, dt: number) {
    if (target !== this.lensTarget) {
      this.lensTarget = target
      this.lensFrom = this.lens.value
      this.lensInitialSpeed = this.lens.speed
      this.lensTime = 0
    }
    if (this.lensTime >= 1) return
    // One second in, matching the reference handoff; on reversal the Hermite
    // tangent starts at the actual lens velocity instead of restarting at rest.
    const duration = target === 1 ? 1 : .7
    this.lensTime = Math.min(1, this.lensTime + dt / duration)
    const t = this.lensTime, remain = 1 - t, delta = target - this.lensFrom
    this.lens.value = this.lensFrom + delta * smooth(t) + this.lensInitialSpeed * duration * t * remain ** 2
    this.lens.speed = delta * 6 * t * remain / duration + this.lensInitialSpeed * remain * (1 - 3 * t)
  }

  private resolveFocus() {
    if (this.focusDone && this.settled) {
      this.focusDone(true)
      this.focusDone = null
    }
  }

  private manual() {
    this.stopSnap()
    this.cancelFocus()
    this.focused = null
    this.autoplay = false
    this.idleWheel = 0
  }

  private retarget(target: number) {
    this.phase = 'track'
    this.goal = clamp(target, 0, this.last)
    if (this.paused || this.reduced) {
      this.camera.value = this.appliedGoal = this.goal
      this.camera.speed = 0
      this.lens.value = this.focused === null ? 0 : 1
      this.lens.speed = 0
      this.lensTarget = this.lens.value
      this.lensTime = 1
    }
    this.paint()
    this.publish()
    this.resolveFocus()
    this.schedule()
  }

  select(index: number) {
    this.manual()
    this.retarget(clamp(Math.round(index), 0, this.last))
  }

  step(direction: number) { this.select(Math.round(this.goal) + Math.sign(direction)) }

  wheel(pixels: number) {
    if (!pixels) return
    this.manual()
    this.idleWheel = .2
    this.retarget(this.goal + pixels / this.stepPixels)
  }

  beginDrag(time: number) {
    this.manual()
    this.phase = 'drag'
    this.gestureSpeed = 0
    this.dragTime = time
    this.publish(true)
  }

  dragBy(pixels: number, time: number) {
    if (this.phase !== 'drag' || !pixels) return
    const next = clamp(this.goal + pixels / this.stepPixels, 0, this.last)
    const elapsed = clamp((time - this.dragTime) / 1000, .001, .15)
    const measured = (next - this.goal) / elapsed
    const weight = 1 - Math.exp(-elapsed / .035)
    this.gestureSpeed += (clamp(measured, -9, 9) - this.gestureSpeed) * weight
    this.goal = next
    this.dragTime = time
    if (this.paused || this.reduced) {
      this.camera.value = Math.round(next)
      this.camera.speed = 0
      this.paint()
    }
    this.publish()
  }

  endDrag(time: number, cancelled = false) {
    if (this.phase !== 'drag') return
    if (cancelled || this.paused || this.reduced) {
      this.gestureSpeed = 0
      this.retarget(Math.round(this.goal))
      return
    }
    // The input trajectory can stop or decay independently of the optical spring.
    const held = Math.max(0, (time - this.dragTime) / 1000 - .045)
    this.gestureSpeed *= Math.exp(-held / .055)
    this.phase = 'coast'
    this.coastTime = 0
    this.publish(true)
    this.schedule()
  }

  focus(index: number | null, returnPosition?: number): Promise<boolean> {
    this.manual()
    this.focused = index === null ? null : clamp(Math.round(index), 0, this.last)
    return new Promise(resolve => {
      this.focusDone = resolve
      this.retarget(this.focused ?? finite(returnPosition, Math.round(this.camera.value)))
    })
  }

  setAutoplay(value: boolean) {
    this.manual()
    this.phase = 'track'
    this.autoplay = value && !this.reduced
    if (this.autoplay) {
      this.autoDelay = .75
      this.autoDirection = this.goal > this.last - .01 ? -1 : 1
    } else this.goal = this.camera.value
    this.publish(true)
    this.schedule()
  }

  setPaused(value: boolean) {
    if (this.paused === value) return
    this.paused = value
    this.previousFrame = 0
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.publish(true)
    this.schedule()
  }

  private finishReduced() {
    this.stopSnap()
    this.autoplay = false
    this.phase = 'track'
    this.idleWheel = 0
    this.appliedGoal = this.goal = this.camera.value = this.focused ?? Math.round(this.goal)
    this.lensTarget = this.lens.value = this.focused === null ? 0 : 1
    this.lensTime = 1
    this.gestureSpeed = this.camera.speed = this.lens.speed = 0
  }

  setReduced(value: boolean) {
    if (this.reduced === value) return
    this.reduced = value
    if (value) this.finishReduced()
    this.previousFrame = 0
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.paint()
    this.publish(true)
    this.resolveFocus()
    this.schedule()
  }

  dispose() {
    this.disposed = true
    this.stopSnap()
    this.cancelFocus()
    cancelAnimationFrame(this.frame)
    document.removeEventListener('visibilitychange', this.visibility)
    this.resize.disconnect()
  }
}

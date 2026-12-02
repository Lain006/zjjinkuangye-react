import { damp } from '../../atlas/easing'

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

/** One ordered arc of facing exhibits. The document owns vertical scrolling and history. */
export class GalleryEngine {
  private readonly plates: HTMLElement[]
  private readonly resize: ResizeObserver
  private frame = 0
  private progress = 0
  private target = 0
  private active = -1
  private focus: number | null = null
  private moving = true
  private previousTime = 0
  private start = 0
  private travel = 1
  private width = 1
  private height = 1

  constructor(
    private readonly track: HTMLElement,
    private readonly stage: HTMLElement,
    private readonly onActive: (index: number) => void,
  ) {
    this.plates = Array.from(stage.querySelectorAll('[data-gallery-plate]'))
    this.resize = new ResizeObserver(this.measure)
    this.resize.observe(track)
    this.resize.observe(stage)
    this.resize.observe(document.body)
    window.addEventListener('scroll', this.readScroll, { passive: true })
    this.measure()
    this.progress = this.target
    this.paint()
  }

  private measure = () => {
    this.width = this.stage.clientWidth
    this.height = this.stage.clientHeight
    this.start = this.track.getBoundingClientRect().top + window.scrollY
    this.travel = Math.max(1, this.track.offsetHeight - this.stage.offsetHeight)
    this.readScroll()
  }

  private readScroll = () => {
    this.target = this.focus ?? clamp((window.scrollY - this.start) / this.travel, 0, 1) * (this.plates.length - 1)
    if (!this.moving) this.target = Math.round(this.target)
    this.wake()
  }

  private wake() {
    if (!this.frame) {
      this.previousTime = performance.now()
      this.frame = requestAnimationFrame(this.tick)
    }
  }

  private tick = (now: number) => {
    const elapsed = Math.min(.06, (now - this.previousTime) / 1000)
    this.previousTime = now
    this.progress = this.moving ? damp(this.progress, this.target, 11.5, elapsed) : this.target
    const settled = Math.abs(this.progress - this.target) < .001
    if (settled) this.progress = this.target
    this.paint()
    this.frame = settled ? 0 : requestAnimationFrame(this.tick)
  }

  private paint() {
    const front = Math.round(this.progress)
    if (front !== this.active) {
      this.active = front
      this.onActive(front)
    }

    // Sample an arc in camera coordinates. Subtracting the front anchor translates
    // the world oppositely to the camera. All plates keep facing the reading plane.
    const narrow = this.width < 700
    const perspective = this.width * (narrow ? .47 : .295)
    const radius = perspective * 5.2
    const startAngle = .55
    this.stage.style.perspective = `${perspective}px`
    this.plates.forEach((plate, index) => {
      const distance = index - this.progress
      const relativeAngle = startAngle + clamp(distance, -1.25, 5) * .25
      const z = radius * (Math.cos(relativeAngle) - Math.cos(startAngle))
      const receding = Math.max(0, distance) ** 2
      const x = radius * (Math.sin(relativeAngle) - Math.sin(startAngle)) * (narrow ? .69 : .78)
        - z * (narrow ? .42 : .57) + radius * (narrow ? .035 : .060) * receding
      const y = (z * (narrow ? .60 : .86) - radius * (narrow ? .004 : .010) * receding) * this.height / this.width
      const departing = clamp(1 + distance * 1.45, 0, 1)
      const recession = 1 / (1 + Math.max(0, distance) * .20)
      const visible = distance > -.69 && (this.focus === null || index === this.focus)
      plate.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) translate(-50%, -50%)`
      plate.style.opacity = visible ? (departing * recession).toFixed(3) : '0'
      plate.style.pointerEvents = visible && distance < 3.1 ? 'auto' : 'none'
    })
  }

  select(index: number) {
    const ratio = clamp(index, 0, this.plates.length - 1) / Math.max(1, this.plates.length - 1)
    window.scrollTo({ top: this.start + ratio * this.travel, behavior: 'instant' })
    this.readScroll()
  }

  get position() {
    return this.target
  }

  setFocus(index: number | null) {
    this.focus = index
    if (index !== null) this.select(index)
    this.readScroll()
  }

  setMotion(allow: boolean) {
    this.moving = allow
    this.readScroll()
  }

  dispose() {
    cancelAnimationFrame(this.frame)
    this.resize.disconnect()
    window.removeEventListener('scroll', this.readScroll)
  }
}

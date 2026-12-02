/* Chronoscape, Copyright (c) 2026 Ijlal Ahmad. MIT, see /atlas/CHRONOSCAPE-LICENSE.txt. */
export function damp(current: number, target: number, rate: number, dt: number) {
  return current + (target - current) * (1 - Math.exp(-rate * dt))
}

export function span(t: number, a: number, b: number) {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)))
  return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

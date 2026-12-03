export const topicPigments: Record<string, { color: string; short: string; angle: number }> = {
  '跨境资金与金融合规': { color: '#a65e40', short: '资金', angle: 28 },
  '贸易与海关合规': { color: '#b58c41', short: '贸易', angle: -34 },
  '矿产政策与供应链尽调': { color: '#4e7b64', short: '矿产', angle: 48 },
  '环境、气候与矿山安全': { color: '#a15862', short: '环境', angle: -18 },
  '数据跨境与隐私': { color: '#756789', short: '数据', angle: 60 },
  '企业运营与治理': { color: '#567b90', short: '运营', angle: -50 },
  '其他': { color: '#7c7062', short: '其他', angle: 20 },
}

type Point = readonly [x: number, y: number]
const steps = 48
const positions = Array.from({ length: steps + 1 }, (_, step) => step / steps)

function line(points: readonly Point[]) {
  return points.map(([x, y], index) => (index === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2)).join('')
}

function ribbon(top: Point[], bottom: Point[]) {
  return line(top) + line([...bottom].reverse()).replace('M', 'L') + 'Z'
}

// The Terrain Engine's pencil-tooth hash, evaluated once per vector sample.
function tooth(x: number, y: number) {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123
  return value - Math.floor(value) - .5
}

export function plateDimensions(compact: boolean) {
  return compact
    ? { width: 410, height: 388, start: 15, end: 312, bundle: 101, gap: 13, labelX: 336, labelY: 83, labelStep: 37 }
    : { width: 1050, height: 472, start: 32, end: 827, bundle: 147, gap: 21, labelX: 877, labelY: 80, labelStep: 47 }
}

type Dimensions = ReturnType<typeof plateDimensions>

export function printBed({ start, end, height }: Dimensions) {
  const relief = [.17, .13, .16, .119, .126, .163, .177, .172, .203, .184, .14, .113, .151, .168, .139, .172, .14]
  const top = (t: number) => {
    const position = t * (relief.length - 1)
    const left = relief[Math.floor(position)]
    const right = relief[Math.ceil(position)]
    return height * (left + (right - left) * (position % 1)) + 4 * Math.sin(t * 54) + 1.8 * tooth(t * 43, 5)
  }

  function stratum(depth: number) {
    return positions.map((t): Point => {
      const crest = top(t)
      const warp = Math.sin(t * 19 + depth * 7) * 14 + Math.sin(t * 36 - depth * 8) * 2
      return [start + t * (end - start), crest + (height - 28 - crest) * depth + Math.sin(depth * Math.PI) * warp]
    })
  }

  const boundaries = [0, .13, .3, .49, .69, .86, 1].map(stratum)
  return {
    shell: ribbon(boundaries[0], boundaries[boundaries.length - 1]),
    edge: line(boundaries[0]),
    strata: boundaries.slice(1).map((points, index) => ribbon(boundaries[index], points)),
    seams: positions.filter((_, index) => index > 0 && index % 2 === 0 && index < steps)
      .map((_, index, all) => line(stratum((index + .45) / all.length))),
  }
}

export function printVeins(shares: readonly number[], { start, end, height, bundle, gap }: Dimensions) {
  const span = (shares.length - 1) * gap
  let running = 0
  return shares.map((share, index) => {
    const width = bundle * share
    // V1's adjacent bands occupy their exact share of the common bundle.
    const packed = running + width / 2 - bundle / 2
    const slot = index * gap - span / 2
    running += width
    function strand(offset: number) {
      return positions.map((t, step): Point => {
        const split = Math.sin(Math.PI * t) ** 1.35
        const fold = height * (.52 - .101 * Math.sin(t * 6.6 - .4) - .044 * Math.sin(t * 12.4 + .3))
        const bedding = .94 + .09 * Math.sin(t * 9.3 + .7) + .035 * Math.sin(t * 25)
        const drift = split * (Math.sin(t * 15 + index * .7) * 4 + Math.sin(t * 32 - index) * 1.5)
        const grain = Math.sin(t * Math.PI) * tooth(step * .8, index + offset) * Math.min(1.9, width * .075)
        return [start + t * (end - start), fold + packed * bedding + slot * split + drift + width * offset * bedding + grain]
      })
    }
    const center = strand(0)
    return {
      width,
      center: line(center),
      shape: ribbon(strand(-.5), strand(.5)),
      laminae: [-.36, -.19, -.05, .14, .31, .4].map(offset => line(strand(offset))),
      exit: center[center.length - 1],
    }
  })
}
